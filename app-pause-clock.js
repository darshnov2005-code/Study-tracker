/* Big break clock under Pomodoro — starts on Pause, stops on Resume */
(function(){
  var pauseAt = null;
  var totalPaused = 0;

  function fmtMS(ms){
    if(typeof window.fmtMS === "function") return window.fmtMS(ms);
    ms = Math.max(0, Math.floor(ms||0));
    var s = Math.floor(ms/1000);
    var h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
    if(h>0) return h+":"+String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
    return String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
  }

  function currentBreakMs(){
    if(pauseAt == null) return 0;
    return Math.max(0, Date.now() - pauseAt);
  }

  function ensureCSS(){
    if(document.getElementById("pauseClockCSS")) return;
    var st = document.createElement("style");
    st.id = "pauseClockCSS";
    st.textContent = [
      ".pause-clock{margin:12px auto 0;max-width:420px;padding:14px 16px;border-radius:14px;border:1px solid #e5a14c;background:rgba(245,158,11,.1);text-align:center}",
      ".pause-clock.live{border-color:#e66a52;background:rgba(230,106,82,.12);box-shadow:0 0 0 1px rgba(230,106,82,.25)}",
      ".pause-clock .pc-label{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;opacity:.85}",
      ".pause-clock .pc-time{font-size:2.2rem;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.15;margin:6px 0}",
      ".pause-clock .pc-hint{font-size:12px;opacity:.75}",
      "body.dark .pause-clock{background:rgba(245,158,11,.12)}"
    ].join("");
    document.head.appendChild(st);
  }

  function ensurePanel(){
    ensureCSS();
    var display = document.getElementById("pomoDisplay");
    if(!display) return null;
    var panel = document.getElementById("pauseClock");
    if(!panel){
      panel = document.createElement("div");
      panel.id = "pauseClock";
      panel.className = "pause-clock";
      panel.setAttribute("aria-live", "polite");
      display.insertAdjacentElement("afterend", panel);
    }
    return panel;
  }

  function paint(){
    var panel = ensurePanel();
    if(!panel) return;
    var live = pauseAt != null;
    var ms = live ? currentBreakMs() : 0;
    if(!live && totalPaused === 0 && ms === 0){
      panel.style.display = "none";
      return;
    }
    panel.style.display = "";
    panel.classList.toggle("live", live);
    if(live){
      panel.innerHTML =
        '<div class="pc-label">Break in progress</div>'+
        '<div class="pc-time">'+fmtMS(ms)+'</div>'+
        '<div class="pc-hint">Timer started when you paused · Resume to stop</div>';
    } else {
      panel.innerHTML =
        '<div class="pc-label">Last break</div>'+
        '<div class="pc-time">'+fmtMS(totalPaused)+'</div>'+
        '<div class="pc-hint">Paused again will start a new break timer</div>';
    }
  }

  function onPause(){
    if(typeof pomo !== "undefined" && pomo.mode !== "work") return;
    pauseAt = Date.now();
    totalPaused = 0;
    paint();
  }
  function onResume(){
    if(pauseAt != null){
      totalPaused = currentBreakMs();
      pauseAt = null;
    }
    paint();
  }
  function onClear(){
    pauseAt = null;
    totalPaused = 0;
    var panel = document.getElementById("pauseClock");
    if(panel) panel.style.display = "none";
  }

  var _toggle = window.pomoToggle;
  window.pomoToggle = function(){
    var wasRunning = typeof pomo !== "undefined" && pomo.running;
    var mode = typeof pomo !== "undefined" ? pomo.mode : "work";
    if(typeof _toggle === "function") _toggle.apply(this, arguments);
    if(mode === "work"){
      if(wasRunning && !pomo.running) onPause();
      else if(!wasRunning && pomo.running) onResume();
    }
    paint();
  };

  var _reset = window.pomoReset;
  window.pomoReset = function(){
    if(typeof _reset === "function") _reset.apply(this, arguments);
    onClear();
  };

  var _complete = window.pomoComplete;
  window.pomoComplete = function(){
    if(typeof _complete === "function") _complete.apply(this, arguments);
    onClear();
  };

  var _setMode = window.pomoSetMode;
  window.pomoSetMode = function(){
    if(typeof _setMode === "function") _setMode.apply(this, arguments);
    onClear();
  };

  setInterval(function(){
    if(pauseAt != null) paint();
  }, 250);

  var _timerView = window.timerView;
  window.timerView = function(){
    if(typeof _timerView === "function") _timerView.apply(this, arguments);
    paint();
  };
})();
