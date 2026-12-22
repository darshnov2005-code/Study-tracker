/**
 * Auto-log focus hours so refresh / sleep / leaving Timer cannot lose them.
 */
(function(){
  var PENDING_KEY = "ca-final-pending-hours-v1";
  var flushing = false;

  function now(){ return Date.now(); }

  function workMs(){
    if(typeof pomo === "undefined") return 0;
    if(pomo.mode !== "work") return 0;
    var ms = Number(pomo.elapsedWorkMs || 0);
    if(pomo.running && pomo.tickStart){
      ms += Math.max(0, now() - Number(pomo.tickStart));
    } else if(!pomo.running){
      var fromLeft = Math.max(0, Number(pomo.workMin || 25) * 60000 - Number(pomo.leftMs || 0));
      ms = Math.max(ms, fromLeft);
    }
    return Math.max(0, ms);
  }

  function meta(){
    var m = { type: "Study", subject: "", title: "Focus session", itemId: "", markDone: false };
    try{
      if(typeof timerGatherMeta === "function"){
        var g = timerGatherMeta();
        m.type = g.type || m.type;
        m.subject = g.subject || m.subject;
        m.title = g.title || m.title;
        m.itemId = g.itemId || "";
        m.markDone = !!g.markDone;
      } else if(typeof timerForm !== "undefined"){
        m.subject = timerForm.subject || "";
        m.type = timerForm.type || "Study";
        m.itemId = timerForm.type === "Lecture" ? (timerForm.lectureId || "") : "";
        m.title = timerForm.topic || "Focus session";
      }
    }catch(e){}
    if(m.type === "Lecture" && !m.itemId){
      m.type = "Study";
      m.title = m.title && m.title !== "Lecture" ? m.title : "Focus session";
      m.itemId = "";
      m.markDone = false;
    }
    if(!m.subject && typeof state !== "undefined" && state.subjects && state.subjects[0]){
      m.subject = state.subjects[0].id;
    }
    return m;
  }

  function readPending(){
    try{
      var raw = localStorage.getItem(PENDING_KEY);
      if(!raw) return [];
      var a = JSON.parse(raw);
      return Array.isArray(a) ? a : [];
    }catch(e){ return []; }
  }
  function writePending(list){
    try{ localStorage.setItem(PENDING_KEY, JSON.stringify(list || [])); }catch(e){}
  }

  function queuePending(hours, m, note){
    if(hours < 0.02) return;
    var list = readPending();
    list.push({
      id: "pend-"+now()+"-"+Math.random().toString(36).slice(2,6),
      hours: Math.round(hours * 100) / 100,
      subject: m.subject,
      title: (m.title || "Focus session") + (note ? " ("+note+")" : ""),
      type: m.type || "Study",
      itemId: m.itemId || "",
      date: (typeof iso === "function" && typeof today === "function") ? iso(today()) : new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"}),
      time: (typeof timeNowIST === "function") ? timeNowIST() : new Date().toTimeString().slice(0,5),
      source: "auto-pending"
    });
    writePending(list);
  }

  function commitEntry(entry){
    if(typeof state === "undefined") return false;
    if(!Array.isArray(state.studyLog)) state.studyLog = [];
    if(typeof logTimerHours === "function"){
      try{
        var ok = logTimerHours({
          hours: entry.hours,
          subject: entry.subject,
          title: entry.title,
          type: entry.type === "Lecture" && !entry.itemId ? "Study" : entry.type,
          itemId: entry.itemId || "",
          markDone: false
        });
        if(ok) return true;
      }catch(e){}
    }
    state.studyLog.push({
      id: entry.id || ("log-"+now()),
      date: entry.date,
      time: entry.time,
      subject: entry.subject,
      title: entry.title,
      type: entry.type || "Study",
      hours: entry.hours,
      source: entry.source || "auto"
    });
    try{
      if(typeof save === "function") save();
      else localStorage.setItem("ca-final-study-tracker-v4", JSON.stringify(state));
    }catch(e){
      try{
        localStorage.setItem("ca-final-study-log-backup-v1", JSON.stringify({
          savedAt: now(), studyLog: state.studyLog
        }));
      }catch(e2){}
    }
    return true;
  }

  function flushPendingQueue(){
    var list = readPending();
    if(!list.length) return 0;
    var kept = [];
    var n = 0;
    list.forEach(function(entry){
      try{
        if(commitEntry(entry)) n++;
        else kept.push(entry);
      }catch(e){ kept.push(entry); }
    });
    writePending(kept);
    return n;
  }

  function flushOpenWork(reason){
    if(flushing) return false;
    if(typeof pomo === "undefined") return false;
    flushing = true;
    try{
      var ms = workMs();
      if(ms < 60000) return false;
      var hours = Math.round((ms / 3600000) * 100) / 100;
      var m = meta();

      if(pomo.running && pomo.tickStart){
        var spent = now() - Number(pomo.tickStart);
        pomo.elapsedWorkMs = Number(pomo.elapsedWorkMs || 0) + Math.max(0, spent);
        pomo.leftMs = Math.max(0, Number(pomo.leftMs || 0) - Math.max(0, spent));
        pomo.running = false;
        pomo.tickStart = null;
      }

      var ok = false;
      try{
        ok = commitEntry({
          hours: hours,
          subject: m.subject,
          title: m.title,
          type: m.type,
          itemId: m.itemId,
          date: (typeof iso === "function" && typeof today === "function") ? iso(today()) : undefined,
          time: (typeof timeNowIST === "function") ? timeNowIST() : undefined,
          source: "auto-"+reason
        });
      }catch(e){ ok = false; }

      if(!ok) queuePending(hours, m, reason);

      pomo.elapsedWorkMs = 0;
      if(pomo.mode === "work" && Number(pomo.leftMs || 0) <= 0){
        pomo.leftMs = Number(pomo.workMin || 25) * 60000;
      }

      try{
        var KEY = "ca-final-timer-persist-v1";
        var raw = localStorage.getItem(KEY);
        if(raw){
          var data = JSON.parse(raw);
          if(data && data.pomo){
            data.pomo.elapsedWorkMs = 0;
            data.pomo.running = false;
            data.pomo.tickStart = null;
            data.pomo.leftMs = pomo.leftMs;
            data.savedAt = now();
            localStorage.setItem(KEY, JSON.stringify(data));
          }
        }
      }catch(e){}

      if(typeof toast === "function"){
        toast(ok ? ("Auto-logged "+hours+"h") : "Hours queued — will retry");
      }
      return true;
    } finally {
      flushing = false;
    }
  }

  var _complete = window.pomoComplete;
  window.pomoComplete = function(){
    var wasWork = typeof pomo !== "undefined" && pomo.mode === "work";
    var ms = wasWork ? Math.max(workMs(), Number(pomo.workMin || 25) * 60000) : 0;
    if(typeof _complete === "function") _complete.apply(this, arguments);
    if(wasWork && ms >= 60000){
      try{
        var hours = Math.round((ms / 3600000) * 100) / 100;
        var logs2 = (state && state.studyLog) || [];
        var day = typeof iso === "function" ? iso(today()) : "";
        var recent = logs2.filter(function(x){
          return Math.abs(Number(x.hours) - hours) < 0.05 && String(x.date) === day;
        });
        if(!recent.length){
          var m = meta();
          commitEntry({
            hours: hours,
            subject: m.subject,
            title: m.title || "Pomodoro",
            type: m.type,
            itemId: "",
            source: "auto-complete",
            date: day || undefined,
            time: typeof timeNowIST === "function" ? timeNowIST() : undefined
          });
          if(typeof toast === "function") toast("Logged "+hours+"h from completed focus");
        }
      }catch(e){}
    }
    flushPendingQueue();
  };

  setInterval(function(){
    try{
      if(typeof pomo === "undefined") return;
      if(pomo.running && pomo.tickStart){
        var left = Number(pomo.leftMs || 0) - (now() - Number(pomo.tickStart));
        if(left <= 0){
          if(typeof pomoComplete === "function") pomoComplete();
          else flushOpenWork("timer-end");
        }
      }
      flushPendingQueue();
    }catch(e){}
  }, 1000);

  function onHide(){
    try{
      flushOpenWork("page-hide");
      flushPendingQueue();
    }catch(e){}
  }

  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden") onHide();
    else {
      flushPendingQueue();
      try{
        if(typeof pomo !== "undefined" && pomo.running && pomo.tickStart){
          var left = Number(pomo.leftMs||0) - (now() - Number(pomo.tickStart));
          if(left <= 0 && typeof pomoComplete === "function") pomoComplete();
        }
      }catch(e){}
    }
  });
  window.addEventListener("pagehide", onHide);
  window.addEventListener("beforeunload", onHide);

  function afterRestoreFlush(){
    try{
      flushPendingQueue();
      if(typeof pomo === "undefined") return;
      var ms = workMs();
      if(!pomo.running && Number(pomo.leftMs||0) <= 0 && ms >= 60000){
        flushOpenWork("after-restore");
        pomo.leftMs = Number(pomo.workMin||25)*60000;
      }
    }catch(e){}
  }
  setTimeout(afterRestoreFlush, 300);
  setTimeout(afterRestoreFlush, 1200);

  window.flushStudyHoursNow = function(){
    var a = flushOpenWork("manual");
    var b = flushPendingQueue();
    if(typeof render === "function") render();
    if(typeof toast === "function") toast(a || b ? "Hours flushed" : "Nothing to log (<1 min)");
  };
})();
