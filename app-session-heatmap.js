/* Pomodoro session seat-time + pause log + time-of-day heatmap */
(function(){
  if(!document.getElementById("sessionHeatCSS")){
    var st = document.createElement("style");
    st.id = "sessionHeatCSS";
    st.textContent = ".tod-heat{display:grid;grid-template-columns:repeat(12,1fr);gap:4px}.tod-cell{border-radius:8px;border:1px solid var(--line);min-height:44px;padding:4px;display:flex;flex-direction:column;justify-content:space-between;font-size:10px}.tod-h{color:var(--muted);font-weight:700}.tod-v{font-weight:800;align-self:flex-end}.session-panel .stat b{font-variant-numeric:tabular-nums}@media(max-width:720px){.tod-heat{grid-template-columns:repeat(6,1fr)}}body.dark .tod-cell{border-color:var(--line)}";
    document.head.appendChild(st);
  }
  // Session state
  if(!window.__pomoSession){
    window.__pomoSession = {
      seatStart: null,
      lastResume: null,
      pauseStart: null,
      pauses: [],
      studiedMs: 0,
      sr: 0
    };
  }
  var sess = window.__pomoSession;

  function fmtHMS(ms){
    ms = Math.max(0, Math.floor(ms||0));
    var s = Math.floor(ms/1000);
    var h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
    if(h>0) return h+":"+String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
    return String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
  }
  function fmtMin(ms){
    return (Math.max(0, ms)/60000).toFixed(1)+"m";
  }
  function timeLabel(ts){
    if(!ts) return "\u2014";
    try{
      return new Date(ts).toLocaleTimeString("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true});
    }catch(e){
      return new Date(ts).toLocaleTimeString();
    }
  }

  function seatTotalMs(){
    if(!sess.seatStart) return 0;
    return Date.now() - sess.seatStart;
  }
  function currentStudyMs(){
    var n = sess.studiedMs;
    if(typeof pomo!=="undefined" && pomo.running && sess.lastResume){
      n += Date.now() - sess.lastResume;
    }
    return n;
  }
  function openPauseMs(){
    var seat = seatTotalMs();
    var study = currentStudyMs();
    return Math.max(0, seat - study);
  }

  function resetSession(){
    sess.seatStart = null;
    sess.lastResume = null;
    sess.pauseStart = null;
    sess.pauses = [];
    sess.studiedMs = 0;
    sess.sr = 0;
  }

  function onPomoStart(){
    var now = Date.now();
    if(!sess.seatStart) sess.seatStart = now;
    if(sess.pauseStart){
      var last = sess.pauses[sess.pauses.length-1];
      if(last && !last.ended){
        last.pauseMs = now - sess.pauseStart;
        last.ended = true;
      }
      sess.pauseStart = null;
    }
    sess.lastResume = now;
  }

  function onPomoPause(){
    var now = Date.now();
    var studiedSeg = 0;
    if(sess.lastResume) studiedSeg = now - sess.lastResume;
    sess.studiedMs += studiedSeg;
    sess.lastResume = null;
    sess.sr += 1;
    sess.pauseStart = now;
    sess.pauses.push({
      sr: sess.sr,
      studiedBeforeMs: studiedSeg,
      pauseAt: now,
      pauseMs: 0,
      ended: false
    });
  }

  var _toggle = window.pomoToggle;
  window.pomoToggle = function(){
    var wasRunning = typeof pomo!=="undefined" && pomo.running;
    if(typeof _toggle === "function") _toggle();
    else return;
    if(wasRunning && !pomo.running){
      if(pomo.mode === "work") onPomoPause();
    } else if(!wasRunning && pomo.running){
      if(pomo.mode === "work") onPomoStart();
    }
    rebuildSessionPanel();
  };

  var _reset = window.pomoReset;
  window.pomoReset = function(){
    if(typeof _reset === "function") _reset();
    resetSession();
    rebuildSessionPanel();
  };

  var _complete = window.pomoComplete;
  window.pomoComplete = function(){
    if(typeof _complete === "function") _complete();
    if(sess.lastResume){
      sess.studiedMs += Date.now() - sess.lastResume;
      sess.lastResume = null;
    }
    if(sess.pauseStart){
      var last = sess.pauses[sess.pauses.length-1];
      if(last && !last.ended){
        last.pauseMs = Date.now() - sess.pauseStart;
        last.ended = true;
      }
      sess.pauseStart = null;
    }
    sess.seatStart = null;
    sess.studiedMs = 0;
    sess.pauses = [];
    sess.sr = 0;
    rebuildSessionPanel();
  };

  function sessionPanelHtml(){
    var seat = seatTotalMs();
    var study = currentStudyMs();
    var pause = openPauseMs();
    var html = '<div class="card pad session-panel" id="sessionPanel" style="margin-top:14px">';
    html += '<div class="section compact" style="margin:0 0 10px"><div><h3 style="margin:0">This sitting</h3>';
    html += '<p class="muted" style="margin:4px 0 0;font-size:12px">Total time from first Start \u2014 includes pauses</p></div></div>';
    html += '<div class="grid stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">';
    html += '<div class="stat"><small>Total seated</small><b id="seatTotal">'+fmtHMS(seat)+'</b></div>';
    html += '<div class="stat"><small>Studied</small><b id="seatStudy">'+fmtHMS(study)+'</b></div>';
    html += '<div class="stat"><small>Paused</small><b id="seatPause">'+fmtHMS(pause)+'</b></div>';
    html += '</div>';
    html += '<h3 class="simple-h" style="margin-top:4px">Pause log</h3>';
    if(!sess.pauses.length){
      html += '<div class="empty" style="padding:12px">No pauses yet this sitting. Pause Pomodoro to log one.</div>';
    } else {
      html += '<div class="tablewrap"><table class="table" style="min-width:0"><thead><tr>';
      html += '<th>Sr</th><th>Studied before pause</th><th>Pause started</th><th>Break time</th><th></th>';
      html += '</tr></thead><tbody>';
      sess.pauses.forEach(function(p){
        var br = p.ended ? p.pauseMs : (Date.now() - p.pauseAt);
        var status = p.ended ? "" : '<span class="tag due">open</span>';
        html += '<tr>';
        html += '<td><b>'+p.sr+'</b></td>';
        html += '<td>'+fmtMin(p.studiedBeforeMs)+'</td>';
        html += '<td>'+timeLabel(p.pauseAt)+'</td>';
        html += '<td id="pauseRow'+p.sr+'">'+fmtMin(br)+'</td>';
        html += '<td>'+status+'</td>';
        html += '</tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</div>';
    return html;
  }

  function rebuildSessionPanel(){
    var panel = document.getElementById("sessionPanel");
    if(!panel){ refreshSessionUI(); return; }
    var wrap = document.createElement("div");
    wrap.innerHTML = sessionPanelHtml();
    panel.replaceWith(wrap.firstChild);
  }

  function refreshSessionUI(){
    var totalEl = document.getElementById("seatTotal");
    var studyEl = document.getElementById("seatStudy");
    var pauseEl = document.getElementById("seatPause");
    if(totalEl) totalEl.textContent = fmtHMS(seatTotalMs());
    if(studyEl) studyEl.textContent = fmtHMS(currentStudyMs());
    if(pauseEl) pauseEl.textContent = fmtHMS(openPauseMs());
    sess.pauses.forEach(function(p){
      var cell = document.getElementById("pauseRow"+p.sr);
      if(!cell) return;
      var br = p.ended ? p.pauseMs : (Date.now() - p.pauseAt);
      cell.textContent = fmtMin(br);
    });
  }

  function hourBuckets(){
    var buckets = new Array(24).fill(0);
    (state.studyLog||[]).forEach(function(x){
      var h = 0;
      var t = String(x.time||"");
      if(/^\d{1,2}:\d{2}/.test(t)) h = Number(t.split(":")[0])||0;
      else return;
      if(h>=0 && h<24) buckets[h] += Number(x.hours||0);
    });
    return buckets;
  }

  function heatmapHtml(){
    var b = hourBuckets();
    var max = Math.max.apply(null, b.concat([0.01]));
    var html = '<div class="card pad" style="margin-top:14px">';
    html += '<div class="section compact" style="margin:0 0 10px"><div><h3 style="margin:0">Time-of-day heatmap</h3>';
    html += '<p class="muted" style="margin:4px 0 0;font-size:12px">Where your logged hours fall (by start time)</p></div></div>';
    html += '<div class="tod-heat">';
    for(var i=0;i<24;i++){
      var v = b[i];
      var intens = max>0 ? v/max : 0;
      var bg = intens===0 ? "var(--bg)" :
        intens < 0.25 ? "#c7d2fe" :
        intens < 0.5 ? "#a5b4fc" :
        intens < 0.75 ? "#818cf8" : "#4f46e5";
      var label = (i===0?"12a":i<12?i+"a":i===12?"12p":(i-12)+"p");
      html += '<div class="tod-cell" title="'+label+': '+v.toFixed(1)+'h" style="background:'+bg+'">';
      html += '<span class="tod-h">'+label+'</span>';
      if(v>0) html += '<span class="tod-v">'+v.toFixed(1)+'</span>';
      html += '</div>';
    }
    html += '</div>';
    html += '<p class="muted" style="font-size:11px;margin-top:8px">Darker = more hours logged in that hour of day (IST).</p>';
    html += '</div>';
    return html;
  }

  var _timerView = window.timerView;
  window.timerView = function(){
    if(typeof _timerView === "function") _timerView();
    var content = document.getElementById("content");
    if(!content) return;
    if(document.getElementById("sessionPanel")) return;
    var extra = "";
    if(typeof timerTab !== "undefined" && timerTab === "pomo"){
      extra += sessionPanelHtml();
    }
    extra += heatmapHtml();
    content.insertAdjacentHTML("beforeend", extra);
  };

  var _update = window.timerUpdateChrome;
  window.timerUpdateChrome = function(){
    if(typeof _update === "function") _update();
    refreshSessionUI();
  };

})();
