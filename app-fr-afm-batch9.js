/**
 * FR + AFM Batch 9 lectures.
 * - Runs full data load at most once (FLAG).
 * - Always preserves existing progress / completedAt when matching lectures.
 * - Hard refresh will NOT reset Done ticks.
 */
(function(){
  var FLAG = "ca-final-fr-afm-batch9-v3-stable";

  function parse(raw, subject){
    return String(raw||"").split("\n").filter(Boolean).map(function(line, idx){
      var p = line.split("|");
      var day = p[0] || "0";
      var title = p[1] || ("Lecture "+(idx+1));
      var dur = Number(p[2]||0);
      var cat = p[3] || title;
      return {
        subject: subject,
        day: "Day " + day,
        lectureNo: String(day),
        title: title,
        duration: dur,
        category: cat,
        kind: "lecture"
      };
    });
  }

  function normTitle(t){
    return String(t||"").toLowerCase()
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchKey(item){
    var sub = item.subject || "";
    var day = String(item.lectureNo || item.day || "").replace(/^day\s*/i, "");
    var title = normTitle(item.title);
    return {
      id: item.id || "",
      day: sub + "|d|" + day,
      title: sub + "|t|" + title,
      loose: (function(){
        var m = String(item.title||"").match(/(\d{1,3})[.\s_-]+(\d{1,2}[a-z]?)/i);
        return m ? (sub + "|L|" + m[1] + "." + m[2].toLowerCase()) : "";
      })()
    };
  }

  function buildProgressMap(items){
    var map = {};
    (items||[]).forEach(function(i){
      if(!(i.subject === "FR" || i.subject === "AFM")) return;
      if(i.kind && i.kind !== "lecture") return;
      var prog = Number(i.progress||0);
      var done = prog >= 100 || i.done === true;
      if(!done && prog <= 0 && !i.completedAt) return;
      var keys = matchKey(i);
      var rec = {
        progress: done ? 100 : prog,
        done: done,
        completedAt: i.completedAt || "",
        r1: !!i.r1, r2: !!i.r2, r3: !!i.r3,
        notes: i.notes || "",
        plannedDate: i.plannedDate || ""
      };
      [keys.id, keys.day, keys.title, keys.loose].filter(Boolean).forEach(function(k){
        map[k] = rec;
      });
    });
    return map;
  }

  function applyProgress(item, map){
    var keys = matchKey(item);
    var hit = map[keys.id] || map[keys.day] || map[keys.title] || map[keys.loose];
    if(!hit) return item;
    item.progress = hit.progress;
    item.done = hit.done || hit.progress >= 100;
    if(hit.completedAt) item.completedAt = hit.completedAt;
    item.r1 = hit.r1; item.r2 = hit.r2; item.r3 = hit.r3;
    if(hit.notes) item.notes = hit.notes;
    if(hit.plannedDate) item.plannedDate = hit.plannedDate;
    return item;
  }

  function upsertLectures(source, subject, progressMap){
    if(typeof state === "undefined" || !source.length) return 0;

    var other = (state.items||[]).filter(function(i){
      return !(i.subject === subject && (i.kind === "lecture" || !i.kind));
    });

    var existingForSubject = (state.items||[]).filter(function(i){
      return i.subject === subject && (i.kind === "lecture" || !i.kind);
    });
    var hasBatch9 = existingForSubject.some(function(i){ return i.source === "batch9-full"; });
    if(hasBatch9 && localStorage.getItem(FLAG) === "1"){
      existingForSubject.forEach(function(i){ applyProgress(i, progressMap); });
      return existingForSubject.length;
    }

    var merged = source.map(function(r, idx){
      var id = subject.toLowerCase() + "-b9-" + r.lectureNo + "-" + idx;
      var item = {
        id: id,
        subject: subject,
        kind: "lecture",
        title: r.title,
        day: r.day,
        lectureNo: r.lectureNo,
        duration: r.duration,
        category: r.category,
        progress: 0,
        done: false,
        r1: false,
        r2: false,
        r3: false,
        notes: "",
        plannedDate: "",
        source: "batch9-full"
      };
      applyProgress(item, progressMap);
      var byDay = existingForSubject.find(function(e){
        return String(e.lectureNo||"").replace(/^day\s*/i,"") === String(r.lectureNo);
      });
      if(byDay && Number(byDay.progress||0) > Number(item.progress||0)){
        applyProgress(item, buildProgressMap([byDay]));
      }
      return item;
    });

    state.items = other.concat(merged);
    var sub = (state.subjects||[]).find(function(s){ return s.id === subject || s.code === subject; });
    if(sub){
      sub.mode = "lecture";
      sub.desc = "Batch 9 · " + merged.length + " lectures";
    }
    return merged.length;
  }

  async function run(){
    if(typeof state === "undefined") return;
    try {
      var progressMap = buildProgressMap(state.items);

      var already = localStorage.getItem(FLAG) === "1";
      var hasFr = (state.items||[]).some(function(i){ return i.subject === "FR" && i.source === "batch9-full"; });
      var hasAfm = (state.items||[]).some(function(i){ return i.subject === "AFM" && i.source === "batch9-full"; });

      if(already && hasFr && hasAfm){
        var changed = false;
        (state.items||[]).forEach(function(i){
          if((i.subject === "FR" || i.subject === "AFM") && i.kind === "lecture"){
            var before = Number(i.progress||0);
            applyProgress(i, progressMap);
            if(Number(i.progress||0) !== before) changed = true;
          }
        });
        if(changed){
          if(typeof saveState === "function") saveState();
          else if(typeof save === "function") save();
        }
        return;
      }

      var frText = "";
      var afmText = "";
      try {
        frText = await fetch("data/fr-b9.txt?v=3").then(function(r){ return r.ok ? r.text() : ""; });
        afmText = await fetch("data/afm-b9.txt?v=3").then(function(r){ return r.ok ? r.text() : ""; });
      } catch(e) {}

      if(!frText || frText.trim().length < 100){
        console.warn("[batch9] FR data missing");
        return;
      }
      if(!afmText || afmText.trim().length < 100){
        console.warn("[batch9] AFM data missing");
        return;
      }

      progressMap = buildProgressMap(state.items);

      var fr = parse(frText, "FR");
      var afm = parse(afmText, "AFM");
      var n1 = upsertLectures(fr, "FR", progressMap);
      var n2 = upsertLectures(afm, "AFM", progressMap);

      if(typeof saveState === "function") saveState();
      else if(typeof save === "function") save();

      localStorage.setItem(FLAG, "1");
      try {
        localStorage.removeItem("ca-final-fr-afm-full-replace-v2");
        localStorage.removeItem("ca-final-fr-afm-b9-v2");
      } catch(e) {}

      console.log("[batch9] FR:", n1, "AFM:", n2, "(progress preserved)");
      if(typeof toast === "function") toast("FR + AFM Batch 9 ready (your Done ticks are kept)");
      if(typeof render === "function") try { render(); } catch(e) {}
      if(typeof study === "function") try { study(); } catch(e) {}
    } catch(e) {
      console.warn("[batch9]", e);
    }
  }

  if(document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function(){ setTimeout(run, 700); });
  } else {
    setTimeout(run, 700);
  }

  window.reloadBatch9Full = function(){
    localStorage.removeItem(FLAG);
    run();
  };
})();
