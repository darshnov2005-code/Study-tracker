/* Pomodoro lengths live in Settings as defaults; Timer uses them */
(function(){
  function clamp(n, min, max, fallback){
    n = Number(n);
    if(!isFinite(n) || n < min) return fallback;
    return Math.min(max, n);
  }
  function readDefaults(){
    var s = (typeof state !== "undefined" && state.settings) ? state.settings : {};
    return {
      work: clamp(s.pomoWork, 1, 120, 25),
      short: clamp(s.pomoShort, 1, 60, 5),
      long: clamp(s.pomoLong, 1, 60, 15)
    };
  }
  function applyToPomo(opts){
    if(typeof pomo === "undefined") return;
    var d = opts || readDefaults();
    pomo.workMin = d.work;
    pomo.shortMin = d.short;
    pomo.longMin = d.long;
    // Only reset countdown when fully idle (no partial focus progress)
    var idle = !pomo.running && !pomo.tickStart && Number(pomo.elapsedWorkMs || 0) === 0;
    if(idle){
      if(typeof pomoDurationMs === "function") pomo.leftMs = pomoDurationMs();
      else {
        var ms = d.work * 60 * 1000;
        if(pomo.mode === "short") ms = d.short * 60 * 1000;
        if(pomo.mode === "long") ms = d.long * 60 * 1000;
        pomo.leftMs = ms;
      }
    }
  }
  function boot(){
    try{ applyToPomo(); }catch(e){}
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setTimeout(boot, 0);

  window.applyPomoDefaults = function(){
    applyToPomo();
    toast("Pomodoro lengths applied");
    if(typeof view !== "undefined" && view === "timer" && typeof timerView === "function") timerView();
  };

  window.savePomoDefaults = function(){
    if(typeof state === "undefined") return;
    var w = clamp(document.getElementById("setPomoWork")?.value, 1, 120, 25);
    var s = clamp(document.getElementById("setPomoShort")?.value, 1, 60, 5);
    var l = clamp(document.getElementById("setPomoLong")?.value, 1, 60, 15);
    state.settings.pomoWork = w;
    state.settings.pomoShort = s;
    state.settings.pomoLong = l;
    if(typeof save === "function") save();
    applyToPomo({work:w, short:s, long:l});
    toast("Saved as default \u00b7 Work "+w+"m / Short "+s+"m / Long "+l+"m");
  };

  var _settings = window.settings;
  window.settings = function(){
    if(typeof _settings === "function") _settings();
    var content = document.getElementById("content");
    if(!content) return;
    if(document.getElementById("pomoDefaultsCard")) return;
    var d = readDefaults();
    var html = '<div class="card pad" id="pomoDefaultsCard" style="margin-top:14px">';
    html += '<div class="section compact" style="margin:0 0 12px"><div><h2 style="margin:0">Pomodoro lengths</h2>';
    html += '<p class="muted" style="margin:4px 0 0">Saved as default for every Timer session</p></div></div>';
    html += '<div class="mapping">';
    html += '<div class="field"><label>Work (focus)</label><input class="input" type="number" id="setPomoWork" min="1" max="120" value="'+d.work+'"></div>';
    html += '<div class="field"><label>Short break</label><input class="input" type="number" id="setPomoShort" min="1" max="60" value="'+d.short+'"></div>';
    html += '<div class="field"><label>Long break</label><input class="input" type="number" id="setPomoLong" min="1" max="60" value="'+d.long+'"></div>';
    html += '</div>';
    html += '<div class="actions" style="margin-top:12px">';
    html += '<button class="primary" type="button" onclick="savePomoDefaults()">Save as default</button>';
    html += '<button class="ghost" type="button" onclick="applyPomoDefaults()">Apply now</button>';
    html += '</div>';
    html += '<p class="muted" style="font-size:12px;margin-top:10px">Save as default stores values for next visits. Apply now updates the running Timer without waiting for a reload.</p>';
    html += '</div>';
    content.insertAdjacentHTML("beforeend", html);
  };

  var _timerView = window.timerView;
  window.timerView = function(){
    if(typeof _timerView === "function") _timerView();
    applyToPomo();
    document.querySelectorAll("details.timer-settings").forEach(function(el){ el.remove(); });
  };

  window.pomoApplySettings = function(){
    applyToPomo();
    toast("Using Settings defaults");
    if(typeof view !== "undefined" && view === "timer" && typeof timerView === "function") timerView();
  };
})();
