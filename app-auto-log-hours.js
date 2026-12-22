/**
 * Auto-log completed focus hours; do NOT pause timer when switching tabs.
 */
(function(){
  var PENDING_KEY = "ca-final-pending-hours-v1";
  var TIMER_KEY = "ca-final-timer-persist-v1";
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

  function persistTimerKeepRunning(){
    try{
      if(typeof pomo === "undefined") return;
      var snap = {
        savedAt: now(),
        timerTab: typeof timerTab !== "undefined" ? timerTab : "pomo",
        timerForm: typeof timerForm !== "undefined" ? {
          subject: timerForm.subject || "",
          type: timerForm.type || "Study",
          lectureId: timerForm.lectureId || "",
          topic: timerForm.topic || "",
          markDone: !!timerForm.markDone
        } : null,
        pomo: {
          mode: pomo.mode,
          running: !!pomo.running,
          leftMs: Number(pomo.leftMs || 0),
          workMin: Number(pomo.workMin || 25),
          shortMin: Number(pomo.shortMin || 5),
          longMin: Number(pomo.longMin || 15),
          cycles: Number(pomo.cycles || 0),
          tickStart: pomo.tickStart || null,
          elapsedWorkMs: Number(pomo.elapsedWorkMs || 0)
        },
        sw: typeof sw !== "undefined" ? {
          running: !!sw.running,
          elapsed: Number(sw.elapsed || 0),
          start: sw.start || null
        } : null,
        session: window.__pomoSession || null
      };
      localStorage.setItem(TIMER_KEY, JSON.stringify(snap));
    }catch(e){}
  }

  function logFinishedWork(reason){
    if(flushing) return false;
    if(typeof pomo === "undefined") return false;
    if(pomo.mode !== "work") return false;
    flushing = true;
    try{
      var full = Number(pomo.workMin || 25) * 60000;
      var ms = workMs();
      if(Number(pomo.leftMs || 0) <= 0 || reason === "complete"){
        ms = Math.max(ms, full);
      }
      if(ms < 60000) return false;
      var hours = Math.round((ms / 3600000) * 100) / 100;
      var m = meta();
      var day = (typeof iso === "function" && typeof today === "function") ? iso(today()) : "";
      var logs = (state && state.studyLog) || [];
      var already = logs.some(function(x){
        return Math.abs(Number(x.hours) - hours) < 0.05 && String(x.date) === day &&
          (x.source || "").indexOf("auto") === 0;
      });
      if(already) return false;

      var ok = commitEntry({
        hours: hours,
        subject: m.subject,
        title: m.title || "Pomodoro",
        type: m.type,
        itemId: m.itemId || "",
        date: day || undefined,
        time: typeof timeNowIST === "function" ? timeNowIST() : undefined,
        source: "auto-"+reason
      });
      if(!ok){
        var list = readPending();
        list.push({
          id: "pend-"+now(), hours: hours, subject: m.subject, title: m.title || "Pomodoro",
          type: m.type, itemId: "", date: day, time: typeof timeNowIST === "function" ? timeNowIST() : "",
          source: "auto-pending"
        });
        writePending(list);
      }
      pomo.elapsedWorkMs = 0;
      return true;
    } finally {
      flushing = false;
    }
  }

  var _complete = window.pomoComplete;
  window.pomoComplete = function(){
    var wasWork = typeof pomo !== "undefined" && pomo.mode === "work";
    if(typeof _complete === "function") _complete.apply(this, arguments);
    if(wasWork){
      setTimeout(function(){ logFinishedWork("complete"); flushPendingQueue(); }, 0);
    }
  };

  setInterval(function(){
    try{
      if(typeof pomo === "undefined") return;
      if(pomo.running && pomo.tickStart){
        var left = Number(pomo.leftMs || 0) - (now() - Number(pomo.tickStart));
        if(left <= 0){
          if(typeof pomoComplete === "function") pomoComplete();
        }
      }
      flushPendingQueue();
    }catch(e){}
  }, 1000);

  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden"){
      persistTimerKeepRunning();
    } else {
      try{
        if(typeof pomo !== "undefined" && pomo.running && pomo.tickStart){
          var left = Number(pomo.leftMs||0) - (now() - Number(pomo.tickStart));
          if(left <= 0 && typeof pomoComplete === "function") pomoComplete();
          else if(typeof timerUpdateChrome === "function") timerUpdateChrome();
        }
      }catch(e){}
      flushPendingQueue();
    }
  });

  function onUnload(){
    persistTimerKeepRunning();
    try{
      if(typeof pomo !== "undefined" && pomo.mode === "work"){
        var left = pomo.running && pomo.tickStart
          ? Number(pomo.leftMs||0) - (now() - Number(pomo.tickStart))
          : Number(pomo.leftMs||0);
        if(left <= 0) logFinishedWork("unload-complete");
      }
    }catch(e){}
  }
  window.addEventListener("pagehide", onUnload);
  window.addEventListener("beforeunload", onUnload);

  setTimeout(flushPendingQueue, 400);
  setTimeout(flushPendingQueue, 1500);

  window.flushStudyHoursNow = function(){
    logFinishedWork("manual");
    flushPendingQueue();
    if(typeof render === "function") render();
    if(typeof toast === "function") toast("Hours check done");
  };
})();
