/* Fix Pomodoro Log: always log studied time, fully reset display; stop applyToPomo wiping partial sessions */
(function(){

  function workElapsedMs(){
    if(typeof pomo === "undefined") return 0;
    var ms = Number(pomo.elapsedWorkMs || 0);
    if(pomo.running && pomo.mode === "work" && pomo.tickStart){
      ms += Math.max(0, Date.now() - pomo.tickStart);
    } else if(pomo.mode === "work" && !pomo.running){
      var fromLeft = Math.max(0, pomo.workMin * 60 * 1000 - Number(pomo.leftMs || 0));
      ms = Math.max(ms, fromLeft);
    }
    return Math.max(0, ms);
  }

  function hardResetPomoDisplay(){
    if(typeof pomo === "undefined") return;
    pomo.running = false;
    pomo.tickStart = null;
    pomo.elapsedWorkMs = 0;
    if(pomo.mode === "work"){
      pomo.leftMs = pomo.workMin * 60 * 1000;
    } else if(typeof pomoDurationMs === "function"){
      pomo.leftMs = pomoDurationMs();
    }
    if(typeof timerUpdateChrome === "function") timerUpdateChrome();
  }

  window.pomoLogPartial = function(){
    if(typeof saveTimerFormFromDOM === "function") saveTimerFormFromDOM();
    if(typeof pomo === "undefined"){ toast("Timer not ready"); return; }

    if(pomo.mode !== "work"){
      toast("Switch to focus mode to log study time");
      return;
    }

    var ms = workElapsedMs();

    if(pomo.running && pomo.tickStart){
      var spent = Date.now() - pomo.tickStart;
      pomo.elapsedWorkMs = Number(pomo.elapsedWorkMs || 0) + Math.max(0, spent);
      pomo.leftMs = Math.max(0, Number(pomo.leftMs || 0) - Math.max(0, spent));
      pomo.running = false;
      pomo.tickStart = null;
      ms = Number(pomo.elapsedWorkMs || 0);
    }

    if(ms < 60000){
      toast("Too short (< ~1 min) \u2014 keep going or use Reset");
      if(typeof timerUpdateChrome === "function") timerUpdateChrome();
      return;
    }

    var meta = typeof timerGatherMeta === "function" ? timerGatherMeta() : {};
    if(meta.type === "Lecture" && !meta.itemId){
      toast("Select a lecture");
      if(typeof timerUpdateChrome === "function") timerUpdateChrome();
      return;
    }

    var hours = Math.round((ms / 3600000) * 100) / 100;
    var ok = false;
    if(typeof logTimerHours === "function"){
      ok = !!logTimerHours({
        hours: hours,
        subject: meta.subject,
        title: meta.title,
        type: meta.type,
        itemId: meta.itemId,
        markDone: meta.markDone
      });
    }

    if(ok){
      hardResetPomoDisplay();
      try{
        if(window.__pomoSession){
          window.__pomoSession.seatStart = null;
          window.__pomoSession.lastResume = null;
          window.__pomoSession.pauseStart = null;
          window.__pomoSession.pauses = [];
          window.__pomoSession.studiedMs = 0;
          window.__pomoSession.sr = 0;
        }
        var pc = document.getElementById("pauseClock");
        if(pc) pc.style.display = "none";
      }catch(e){}
      if(typeof view !== "undefined" && view === "timer" && typeof timerView === "function"){
        timerView();
      }
    } else {
      if(typeof timerUpdateChrome === "function") timerUpdateChrome();
    }
  };

  var appliedOnce = false;
  function safeApplyDefaults(){
    if(typeof pomo === "undefined") return;
    var s = (typeof state !== "undefined" && state.settings) ? state.settings : {};
    var w = Number(s.pomoWork); if(!(w >= 1 && w <= 120)) w = pomo.workMin || 25;
    var sh = Number(s.pomoShort); if(!(sh >= 1 && sh <= 60)) sh = pomo.shortMin || 5;
    var l = Number(s.pomoLong); if(!(l >= 1 && l <= 60)) l = pomo.longMin || 15;
    pomo.workMin = w; pomo.shortMin = sh; pomo.longMin = l;
    var idle = !pomo.running && !pomo.tickStart && Number(pomo.elapsedWorkMs || 0) === 0;
    var fullWork = Math.abs(Number(pomo.leftMs || 0) - w * 60 * 1000) < 500;
    var fullShort = Math.abs(Number(pomo.leftMs || 0) - sh * 60 * 1000) < 500;
    var fullLong = Math.abs(Number(pomo.leftMs || 0) - l * 60 * 1000) < 500;
    var atFull = (pomo.mode === "work" && fullWork) || (pomo.mode === "short" && fullShort) || (pomo.mode === "long" && fullLong);
    if(idle && (atFull || !appliedOnce)){
      if(pomo.mode === "short") pomo.leftMs = sh * 60 * 1000;
      else if(pomo.mode === "long") pomo.leftMs = l * 60 * 1000;
      else pomo.leftMs = w * 60 * 1000;
      appliedOnce = true;
    }
  }

  var _timerView = window.timerView;
  window.timerView = function(){
    if(typeof _timerView === "function") _timerView.apply(this, arguments);
    try{ safeApplyDefaults(); }catch(e){}
  };

})();
