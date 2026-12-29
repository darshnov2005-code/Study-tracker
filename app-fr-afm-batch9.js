/**
 * FULL REPLACE of FR + AFM lectures from Batch 9 TOC PDFs.
 * No merge of old progress — user will re-tick Done.
 * FLAG v2 forces re-run after data file fixes.
 */
(function(){
  var FLAG = "ca-final-fr-afm-full-replace-v2";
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
  function fullReplace(source, subject){
    if(typeof state === "undefined" || !source.length) return 0;
    var other = (state.items||[]).filter(function(i){
      return !(i.subject === subject && i.kind === "lecture");
    });
    var merged = source.map(function(r, idx){
      return {
        id: subject.toLowerCase() + "-b9-" + r.lectureNo + "-" + idx,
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
      var already = localStorage.getItem(FLAG) === "1";
      var hasNew = (state.items||[]).some(function(i){ return i.source === "batch9-full"; });
      if(already && hasNew) return;

      var frText = "";
      var afmText = "";
      try {
        frText = await fetch("data/fr-b9.txt?v=2").then(function(r){ return r.ok ? r.text() : ""; });
        afmText = await fetch("data/afm-b9.txt?v=2").then(function(r){ return r.ok ? r.text() : ""; });
      } catch(e) {}

      if(!frText || frText.trim().length < 100){
        console.warn("[batch9-full] FR data missing");
        return;
      }
      if(!afmText || afmText.trim().length < 100){
        console.warn("[batch9-full] AFM data missing");
        return;
      }

      var fr = parse(frText, "FR");
      var afm = parse(afmText, "AFM");
      var n1 = fullReplace(fr, "FR");
      var n2 = fullReplace(afm, "AFM");

      if(typeof saveState === "function") saveState();
      else if(typeof save === "function") save();

      localStorage.setItem(FLAG, "1");
      console.log("[batch9-full] FR:", n1, "AFM:", n2);
      if(typeof toast === "function") toast("FR " + n1 + " + AFM " + n2 + " lectures fully replaced (Batch 9). Re-tick Done as needed.");
      if(typeof render === "function") try { render(); } catch(e) {}
      if(typeof study === "function") try { study(); } catch(e) {}
    } catch(e) {
      console.warn("[batch9-full]", e);
    }
  }

  if(document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function(){ setTimeout(run, 600); });
  } else {
    setTimeout(run, 600);
  }

  window.reloadBatch9Full = function(){
    localStorage.removeItem(FLAG);
    run();
  };
})();
