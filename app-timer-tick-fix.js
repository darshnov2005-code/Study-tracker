/* Keep Pomodoro ticking (and completing) even when not on Timer tab */
(function(){
  var _start = window.startTimerTicks;
  window.startTimerTicks = function(){
    if(window._timerTick) return;
    window._timerTick = setInterval(function(){
      try{
        if(typeof pomo !== "undefined" && pomo.running && pomo.tickStart){
          var left = Math.max(0, Number(pomo.leftMs) - (Date.now() - Number(pomo.tickStart)));
          var pd = document.getElementById("pomoDisplay");
          if(pd && typeof fmtMS === "function") pd.textContent = fmtMS(left);
          if(left <= 0 && typeof pomoComplete === "function") pomoComplete();
        }
        if(typeof sw !== "undefined" && sw.running && sw.start){
          var sd = document.getElementById("swDisplay");
          if(sd && typeof fmtMS === "function"){
            sd.textContent = fmtMS(Number(sw.elapsed||0) + (Date.now() - Number(sw.start)));
          }
        }
      }catch(e){}
    }, 250);
  };
  try{
    if((typeof pomo !== "undefined" && pomo.running) || (typeof sw !== "undefined" && sw.running)){
      if(window._timerTick){ clearInterval(window._timerTick); window._timerTick = null; }
      window.startTimerTicks();
    }
  }catch(e){}
})();
