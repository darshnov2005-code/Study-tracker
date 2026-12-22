/* Reset clears Focus cycle counter + persisted timer snapshot */
(function(){
  var KEY = "ca-final-timer-persist-v1";

  var _reset = window.pomoReset;
  window.pomoReset = function(){
    if(typeof _reset === "function") _reset.apply(this, arguments);
    try{
      if(typeof pomo !== "undefined"){
        pomo.cycles = 0;
        pomo.mode = "work";
        pomo.running = false;
        pomo.tickStart = null;
        pomo.elapsedWorkMs = 0;
        pomo.leftMs = (pomo.workMin || 25) * 60 * 1000;
      }
      if(window.__pomoSession){
        window.__pomoSession.seatStart = null;
        window.__pomoSession.lastResume = null;
        window.__pomoSession.pauseStart = null;
        window.__pomoSession.pauses = [];
        window.__pomoSession.studiedMs = 0;
        window.__pomoSession.sr = 0;
      }
      try{
        var raw = localStorage.getItem(KEY);
        if(raw){
          var data = JSON.parse(raw);
          if(data && data.pomo){
            data.pomo.cycles = 0;
            data.pomo.mode = "work";
            data.pomo.running = false;
            data.pomo.tickStart = null;
            data.pomo.elapsedWorkMs = 0;
            data.pomo.leftMs = (typeof pomo !== "undefined" ? pomo.workMin : 25) * 60 * 1000;
            data.session = null;
            data.savedAt = Date.now();
            localStorage.setItem(KEY, JSON.stringify(data));
          }
        }
      }catch(e){}
      if(typeof timerUpdateChrome === "function") timerUpdateChrome();
      if(typeof view !== "undefined" && view === "timer" && typeof timerView === "function") timerView();
      if(typeof toast === "function") toast("Focus reset \u00b7 cycle back to 1");
    }catch(e){}
  };
})();
