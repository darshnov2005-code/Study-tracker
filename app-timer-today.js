/* Timer page: replace time-of-day heatmap with today's hours / sessions / breaks / seated */
(function(){
  var BREAK_KEY = "ca-final-break-day-v1";

  function todayKey(){
    try{
      if(typeof today === "function" && typeof iso === "function") return iso(today());
      return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});
    }catch(e){
      return new Date().toISOString().slice(0,10);
    }
  }
  function fmtH(h){ return Number(h||0).toFixed(1); }
  function fmtHMS(ms){
    ms = Math.max(0, Math.floor(ms||0));
    var s = Math.floor(ms/1000);
    var h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60;
    if(h>0) return h+":"+String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
    return String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
  }
  function loadBreakDay(){
    try{
      var raw = localStorage.getItem(BREAK_KEY);
      if(!raw) return { date: todayKey(), ms: 0, count: 0 };
      var o = JSON.parse(raw);
      if(!o || o.date !== todayKey()) return { date: todayKey(), ms: 0, count: 0 };
      return { date: o.date, ms: Number(o.ms||0), count: Number(o.count||0) };
    }catch(e){
      return { date: todayKey(), ms: 0, count: 0 };
    }
  }
  function saveBreakDay(o){
    try{ localStorage.setItem(BREAK_KEY, JSON.stringify(o)); }catch(e){}
  }
  function addBreakMs(ms){
    if(!ms || ms < 1000) return;
    var o = loadBreakDay();
    o.ms += ms;
    o.count += 1;
    saveBreakDay(o);
  }

  var lastPauseAt = null;
  var _toggle = window.pomoToggle;
  window.pomoToggle = function(){
    var wasRunning = typeof pomo !== "undefined" && pomo.running;
    var mode = typeof pomo !== "undefined" ? pomo.mode : "work";
    if(typeof _toggle === "function") _toggle.apply(this, arguments);
    if(mode !== "work") return;
    if(wasRunning && !pomo.running){
      lastPauseAt = Date.now();
    } else if(!wasRunning && pomo.running && lastPauseAt){
      addBreakMs(Date.now() - lastPauseAt);
      lastPauseAt = null;
      paintToday();
    }
  };

  function todaySessions(){
    var tk = todayKey();
    return (state.studyLog || []).filter(function(x){ return (x.date || "") === tk; });
  }
  function subjectBreakdown(sessions){
    var map = {};
    sessions.forEach(function(x){
      var sid = x.subject || "?";
      map[sid] = (map[sid] || 0) + Number(x.hours || 0);
    });
    return Object.keys(map).map(function(k){
      var name = k;
      try{
        var s = (state.subjects || []).find(function(z){ return z.id === k; });
        if(s) name = s.code || s.name || k;
      }catch(e){}
      return { id: k, name: name, hours: map[k] };
    }).sort(function(a,b){ return b.hours - a.hours; });
  }

  function seatMs(){
    var sess = window.__pomoSession;
    if(!sess || !sess.seatStart) return 0;
    return Math.max(0, Date.now() - sess.seatStart);
  }
  function studyMsNow(){
    var sess = window.__pomoSession;
    if(!sess) return 0;
    var n = Number(sess.studiedMs || 0);
    if(typeof pomo !== "undefined" && pomo.running && sess.lastResume){
      n += Date.now() - sess.lastResume;
    }
    return n;
  }
  function pauseMsNow(){
    var sess = window.__pomoSession;
    if(!sess) return 0;
    if(sess.pauseStart) return Math.max(0, Date.now() - sess.pauseStart);
    return Math.max(0, seatMs() - studyMsNow());
  }

  function todayCardHtml(){
    var sessions = todaySessions();
    var hours = sessions.reduce(function(n,x){ return n + Number(x.hours||0); }, 0);
    var target = Math.max(0.5, Number(state.settings && state.settings.dailyHours) || 6);
    var left = Math.max(0, target - hours);
    var br = loadBreakDay();
    var breakMs = br.ms + (lastPauseAt ? (Date.now() - lastPauseAt) : 0);
    var seat = seatMs();
    var stud = studyMsNow();
    var bySub = subjectBreakdown(sessions);
    var pct = Math.min(100, Math.round((hours / target) * 100));
    var escFn = typeof esc === "function" ? esc : function(s){ return String(s||"").replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c];}); };

    var html = '<div class="card pad" id="timerTodayCard" style="margin-top:14px">';
    html += '<div class="section compact" style="margin:0 0 12px"><div><h3 style="margin:0">Today at a glance</h3>';
    html += '<p class="muted" style="margin:4px 0 0">Hours logged \u00b7 sessions \u00b7 breaks \u00b7 this sitting</p></div></div>';

    html += '<div class="grid stats" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));margin-bottom:12px">';
    html += '<div class="stat"><small>Hours logged</small><b id="ttHours">'+fmtH(hours)+'h</b><small class="muted">of '+fmtH(target)+'h target</small></div>';
    html += '<div class="stat"><small>Still needed</small><b id="ttLeft">'+fmtH(left)+'h</b></div>';
    html += '<div class="stat"><small>Sessions</small><b id="ttSess">'+sessions.length+'</b><small class="muted">logged today</small></div>';
    html += '<div class="stat"><small>Break time today</small><b id="ttBreak">'+fmtHMS(breakMs)+'</b><small class="muted">'+br.count+' pause'+(br.count===1?'':'s')+'</small></div>';
    html += '</div>';

    html += '<div style="height:10px;border-radius:999px;background:var(--line);overflow:hidden;margin-bottom:14px" title="'+pct+'% of daily target">';
    html += '<i style="display:block;height:100%;width:'+pct+'%;background:'+(hours>=target?'#22c55e':hours>=target*0.75?'#f59e0b':'#6366f1')+';border-radius:999px"></i></div>';

    html += '<h3 class="simple-h" style="margin:0 0 8px">This sitting</h3>';
    html += '<div class="grid stats" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px">';
    html += '<div class="stat"><small>Seated</small><b id="ttSeat">'+fmtHMS(seat)+'</b></div>';
    html += '<div class="stat"><small>Studying</small><b id="ttStudy">'+fmtHMS(stud)+'</b></div>';
    html += '<div class="stat"><small>Paused now</small><b id="ttPause">'+fmtHMS(pauseMsNow())+'</b></div>';
    html += '</div>';

    if(bySub.length){
      html += '<h3 class="simple-h" style="margin:0 0 8px">By subject today</h3>';
      html += '<div class="tablewrap"><table class="table" style="min-width:0"><thead><tr><th>Subject</th><th>Hours</th></tr></thead><tbody>';
      bySub.forEach(function(r){
        html += '<tr><td>'+escFn(r.name)+'</td><td><b>'+fmtH(r.hours)+'h</b></td></tr>';
      });
      html += '</tbody></table></div>';
    } else {
      html += '<div class="empty" style="padding:10px">No hours logged yet today \u2014 use Log on the timer or Hours page.</div>';
    }
    html += '</div>';
    return html;
  }

  function paintToday(){
    var el = document.getElementById("timerTodayCard");
    if(!el) return;
    var wrap = document.createElement("div");
    wrap.innerHTML = todayCardHtml();
    el.replaceWith(wrap.firstChild);
  }

  function refreshLive(){
    var seat = document.getElementById("ttSeat");
    var study = document.getElementById("ttStudy");
    var pause = document.getElementById("ttPause");
    var brk = document.getElementById("ttBreak");
    if(seat) seat.textContent = fmtHMS(seatMs());
    if(study) study.textContent = fmtHMS(studyMsNow());
    if(pause) pause.textContent = fmtHMS(pauseMsNow());
    if(brk){
      var br = loadBreakDay();
      var open = lastPauseAt ? (Date.now() - lastPauseAt) : 0;
      brk.textContent = fmtHMS(br.ms + open);
    }
  }

  var _timerView = window.timerView;
  window.timerView = function(){
    if(typeof _timerView === "function") _timerView.apply(this, arguments);
    var content = document.getElementById("content");
    if(!content) return;
    content.querySelectorAll(".card.pad").forEach(function(card){
      var h = card.querySelector("h3");
      if(h && /time-of-day heatmap/i.test(h.textContent || "")) card.remove();
      if(card.querySelector && card.querySelector(".tod-heat")) card.remove();
    });
    if(!document.getElementById("timerTodayCard")){
      content.insertAdjacentHTML("beforeend", todayCardHtml());
    } else {
      paintToday();
    }
  };

  var _update = window.timerUpdateChrome;
  window.timerUpdateChrome = function(){
    if(typeof _update === "function") _update.apply(this, arguments);
    refreshLive();
  };

  var _log = window.pomoLogPartial;
  if(typeof _log === "function"){
    window.pomoLogPartial = function(){
      var r = _log.apply(this, arguments);
      setTimeout(paintToday, 50);
      return r;
    };
  }
  var _swLog = window.swLog;
  if(typeof _swLog === "function"){
    window.swLog = function(){
      var r = _swLog.apply(this, arguments);
      setTimeout(paintToday, 50);
      return r;
    };
  }

  setInterval(refreshLive, 1000);
})();
