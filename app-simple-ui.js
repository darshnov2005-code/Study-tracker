/* Simplified Home + remember last tab across refresh */
(function(){
  var VIEW_KEY = "ca-final-last-view";
  var ALLOWED = {
    dashboard:1, study:1, subjects:1, revisions:1, hours:1, week:1,
    calendar:1, timer:1, resources:1, planner:1, settings:1, targets:1
  };

  function saveView(v){
    try{ if(ALLOWED[v]) localStorage.setItem(VIEW_KEY, v); }catch(e){}
  }
  function loadView(){
    try{
      var v = localStorage.getItem(VIEW_KEY);
      if(v && ALLOWED[v]) return v;
    }catch(e){}
    return "dashboard";
  }

  var _setView = window.setView;
  window.setView = function(v){
    saveView(v);
    if(typeof _setView === "function") return _setView(v);
    view = v;
    document.querySelectorAll(".nav").forEach(function(b){
      b.classList.toggle("active", b.dataset.view === v);
    });
    if(typeof render === "function") render();
  };
  try{ setView = window.setView; }catch(e){}

  function restoreTab(){
    var last = loadView();
    if(last && last !== view){
      view = last;
      document.querySelectorAll(".nav").forEach(function(b){
        b.classList.toggle("active", b.dataset.view === last);
      });
      if(typeof render === "function") render();
    } else {
      saveView(view || "dashboard");
    }
  }
  setTimeout(restoreTab, 0);

  function hoursToday(){
    var t = iso(today());
    return (state.studyLog || []).filter(function(x){ return (x.date || "") === t; })
      .reduce(function(n, x){ return n + Number(x.hours || 0); }, 0);
  }
  function streakSafe(){
    return typeof studyStreak === "function" ? studyStreak() : 0;
  }
  function nextLecture(){
    var order = ["FR","AFM","AUD","AUDIT","DT","IDT","IBS"];
    var list = (typeof lectureItems === "function" ? lectureItems() : [])
      .filter(function(i){ return Number(i.progress || 0) < 100; })
      .sort(function(a, b){
        var ia = order.indexOf(a.subject), ib = order.indexOf(b.subject);
        if(ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        return (Number(a.no) || 999) - (Number(b.no) || 999);
      });
    return list[0] || null;
  }
  function nextRevision(){
    var due = typeof dueRevisionItems === "function" ? dueRevisionItems() : [];
    return due[0] || null;
  }

  window.dashboard = function(){
    var exam = state.settings.examDate || "2027-11-01";
    var days = typeof daysUntil === "function" ? daysUntil(exam) : null;
    var ls = typeof lectureItems === "function" ? lectureItems() : [];
    var lecPct = typeof pct === "function" ? pct(ls) : 0;
    var done = ls.filter(function(i){ return Number(i.progress) >= 100; }).length;
    var hToday = hoursToday();
    var target = Number(state.settings.dailyHours || 6);
    var streak = streakSafe();
    var lec = nextLecture();
    var rev = nextRevision();
    var dueN = typeof dueRevisionItems === "function" ? dueRevisionItems().length : 0;

    var html = "";
    html += '<div class="simple-hero">';
    html += '<div><p class="simple-eyebrow">'+esc(state.settings.attempt || "CA Final")+'</p>';
    html += '<h2 class="simple-title">What matters today</h2>';
    html += '<p class="muted">'+esc(fmtDate(iso(today())))+(streak ? (" · 🔥 "+streak+" day streak") : "")+'</p></div>';
    html += '<div class="simple-countdown"><b>'+(days != null ? Math.max(0, days) : "—")+'</b><span>days to exam</span></div>';
    html += '</div>';

    html += '<div class="simple-stats">';
    html += '<div class="simple-stat"><span>Lectures</span><b>'+lecPct+'%</b><small>'+done+"/"+ls.length+'</small></div>';
    html += '<div class="simple-stat"><span>Today</span><b>'+hToday.toFixed(1)+'h</b><small>of '+target+'h</small></div>';
    html += '<div class="simple-stat"><span>Streak</span><b>'+streak+'</b><small>days</small></div>';
    html += '<div class="simple-stat"><span>Due revs</span><b>'+dueN+'</b><small>R1–R3</small></div>';
    html += '</div>';

    html += '<h3 class="simple-h">Do this next</h3>';
    html += '<div class="simple-next">';
    if(lec){
      html += '<div class="simple-card"><span class="simple-label">Lecture</span>';
      html += '<b>'+esc((subject(lec.subject) && subject(lec.subject).code) || lec.subject)+'</b>';
      html += '<p>'+esc(lec.title)+'</p>';
      html += '<button class="primary" onclick="editItem(\''+lec.id+'\')">Open</button></div>';
    } else {
      html += '<div class="simple-card"><span class="simple-label">Lecture</span><p class="muted">All lectures done</p></div>';
    }
    if(rev){
      html += '<div class="simple-card"><span class="simple-label">Revision</span>';
      html += '<b>'+esc((subject(rev.item.subject) && subject(rev.item.subject).code) || "")+' · '+esc((rev.revision || "").toUpperCase())+'</b>';
      html += '<p>'+esc(rev.item.title)+'</p>';
      html += '<button class="primary" onclick="setView(\'revisions\')">Revise</button></div>';
    } else {
      html += '<div class="simple-card"><span class="simple-label">Revision</span><p class="muted">Nothing overdue</p>';
      html += '<button class="ghost" onclick="setView(\'revisions\')">All revisions</button></div>';
    }
    html += '</div>';

    html += '<div class="simple-links">';
    html += '<button type="button" class="simple-link" onclick="setView(\'timer\')">Timer</button>';
    html += '<button type="button" class="simple-link" onclick="setView(\'hours\')">Log hours</button>';
    html += '<button type="button" class="simple-link" onclick="setView(\'calendar\')">Calendar</button>';
    html += '<button type="button" class="simple-link" onclick="setView(\'study\')">All study</button>';
    html += '<button type="button" class="simple-link" onclick="setView(\'planner\')">Today plan</button>';
    html += '<button type="button" class="simple-link" onclick="setView(\'subjects\')">Subjects</button>';
    html += '<button type="button" class="simple-link" onclick="setView(\'targets\')">Targets</button>';
    html += '</div>';

    document.getElementById("content").innerHTML = html;
  };

  function ensureMobileToggle(){
    if(document.getElementById("navToggle")) return;
    var header = document.querySelector("header");
    if(!header) return;
    var btn = document.createElement("button");
    btn.id = "navToggle";
    btn.className = "ghost nav-toggle";
    btn.type = "button";
    btn.setAttribute("aria-label", "Menu");
    btn.textContent = "☰";
    btn.onclick = function(){ var s = document.querySelector(".sidebar"); if(s) s.classList.toggle("open"); };
    header.insertBefore(btn, header.firstChild);
    document.querySelectorAll(".nav").forEach(function(b){
      b.addEventListener("click", function(){
        var s = document.querySelector(".sidebar");
        if(s) s.classList.remove("open");
      });
    });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensureMobileToggle);
  else ensureMobileToggle();
  setTimeout(ensureMobileToggle, 80);

})();
