/* Persist Pomodoro/Stopwatch + form across refresh; continue running timers with wall-clock */
(function(){
  var KEY = "ca-final-timer-persist-v1";
  var saving = false;
  var restored = false;

  function now(){ return Date.now(); }

  function snapshot(){
    if(typeof pomo === "undefined") return null;
    var sess = window.__pomoSession || null;
    return {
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
      session: sess ? {
        seatStart: sess.seatStart,
        lastResume: sess.lastResume,
        pauseStart: sess.pauseStart,
        pauses: (sess.pauses || []).map(function(p){
          return {
            sr: p.sr,
            studiedBeforeMs: p.studiedBeforeMs,
            pauseAt: p.pauseAt,
            pauseMs: p.pauseMs,
            ended: !!p.ended
          };
        }),
        studiedMs: Number(sess.studiedMs || 0),
        sr: Number(sess.sr || 0)
      } : null
    };
  }

  function persist(){
    if(saving) return;
    try{
      var snap = snapshot();
      if(!snap) return;
      saving = true;
      localStorage.setItem(KEY, JSON.stringify(snap));
    }catch(e){}
    finally{ saving = false; }
  }

  function advanceRunning(data){
    if(!data || !data.pomo) return data;
    var t = now();

    if(data.pomo.running && data.pomo.tickStart){
      var newLeft = Math.max(0, Number(data.pomo.leftMs || 0) - Math.max(0, t - Number(data.pomo.tickStart)));
      if(newLeft <= 0){
        var segment = Math.max(0, Number(data.pomo.leftMs || 0));
        data.pomo.running = false;
        data.pomo.tickStart = null;
        data.pomo.leftMs = 0;
        if(data.pomo.mode === "work"){
          data.pomo.elapsedWorkMs = Number(data.pomo.elapsedWorkMs || 0) + segment;
        }
      } else {
        data.pomo.leftMs = newLeft;
        data.pomo.tickStart = t;
      }
    }

    if(data.sw && data.sw.running && data.sw.start){
      var add = Math.max(0, t - Number(data.sw.start));
      data.sw.elapsed = Number(data.sw.elapsed || 0) + add;
      data.sw.start = t;
    }

    data.savedAt = t;
    return data;
  }

  function restore(){
    if(restored) return;
    restored = true;
    var raw;
    try{ raw = localStorage.getItem(KEY); }catch(e){ return; }
    if(!raw) return;
    var data;
    try{ data = JSON.parse(raw); }catch(e){ return; }
    if(!data || !data.pomo) return;

    data = advanceRunning(data);

    try{
      if(typeof timerTab !== "undefined" && data.timerTab) timerTab = data.timerTab;
      if(typeof timerForm !== "undefined" && data.timerForm){
        timerForm.subject = data.timerForm.subject || timerForm.subject;
        timerForm.type = data.timerForm.type || timerForm.type;
        timerForm.lectureId = data.timerForm.lectureId || "";
        timerForm.topic = data.timerForm.topic || "";
        timerForm.markDone = data.timerForm.markDone !== false;
      }
      if(typeof pomo !== "undefined"){
        pomo.mode = data.pomo.mode || "work";
        pomo.running = !!data.pomo.running;
        pomo.leftMs = Number(data.pomo.leftMs || 0);
        pomo.workMin = Number(data.pomo.workMin || 25);
        pomo.shortMin = Number(data.pomo.shortMin || 5);
        pomo.longMin = Number(data.pomo.longMin || 15);
        pomo.cycles = Number(data.pomo.cycles || 0);
        pomo.tickStart = data.pomo.running ? (data.pomo.tickStart || now()) : null;
        pomo.elapsedWorkMs = Number(data.pomo.elapsedWorkMs || 0);
        if(!pomo.running && pomo.leftMs <= 0 && pomo.mode === "work" && pomo.elapsedWorkMs <= 0){
          pomo.leftMs = pomo.workMin * 60 * 1000;
        }
      }
      if(typeof sw !== "undefined" && data.sw){
        sw.running = !!data.sw.running;
        sw.elapsed = Number(data.sw.elapsed || 0);
        sw.start = data.sw.running ? (data.sw.start || now()) : null;
      }
      if(data.session){
        window.__pomoSession = {
          seatStart: data.session.seatStart || null,
          lastResume: data.session.lastResume || null,
          pauseStart: data.session.pauseStart || null,
          pauses: Array.isArray(data.session.pauses) ? data.session.pauses : [],
          studiedMs: Number(data.session.studiedMs || 0),
          sr: Number(data.session.sr || 0)
        };
      }
    }catch(e){}

    try{
      if((pomo && pomo.running) || (typeof sw !== "undefined" && sw.running)){
        if(typeof startTimerTicks === "function") startTimerTicks();
      }
    }catch(e){}

    persist();
  }

  function wrap(name){
    var orig = window[name];
    if(typeof orig !== "function") return;
    window[name] = function(){
      var r = orig.apply(this, arguments);
      try{ persist(); }catch(e){}
      return r;
    };
  }
  ["pomoToggle","pomoReset","pomoSetMode","pomoLogPartial","pomoComplete","swToggle","swReset","swLog","setTimerTab","onTimerFormChange"].forEach(wrap);

  setInterval(function(){
    try{
      if((typeof pomo !== "undefined" && (pomo.running || Number(pomo.elapsedWorkMs||0)>0 || (pomo.leftMs < pomo.workMin*60*1000))) ||
         (typeof sw !== "undefined" && (sw.running || Number(sw.elapsed||0)>0))){
        persist();
      }
    }catch(e){}
  }, 1000);

  document.addEventListener("visibilitychange", function(){
    if(document.visibilityState === "hidden") persist();
    else {
      try{
        if(typeof pomo !== "undefined" && pomo.running && pomo.tickStart){
          var left = Math.max(0, Number(pomo.leftMs) - Math.max(0, now() - Number(pomo.tickStart)));
          if(left <= 0){
            var spent = Math.max(0, Number(pomo.leftMs));
            if(pomo.mode === "work") pomo.elapsedWorkMs = Number(pomo.elapsedWorkMs||0) + spent;
            pomo.leftMs = 0;
            pomo.running = false;
            pomo.tickStart = null;
          }
        }
        persist();
        if(typeof timerUpdateChrome === "function") timerUpdateChrome();
      }catch(e){}
    }
  });
  window.addEventListener("beforeunload", persist);
  window.addEventListener("pagehide", persist);

  function boot(){
    restore();
    if(typeof timerUpdateChrome === "function") timerUpdateChrome();
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);
  setTimeout(boot, 50);
  setTimeout(boot, 200);
})();
