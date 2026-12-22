/**
 * Fix day-wise totals + last 7 days range dropdown
 */
(function(){
  var RANGE_KEY = "ca-final-hours-range-v1";

  function normDate(v){
    if(v == null || v === ""){
      return (typeof iso === "function" && typeof today === "function")
        ? iso(today())
        : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    }
    var s = String(v).trim();
    if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var m = s.match(/^(\d{4}-\d{2}-\d{2})/);
    if(m) return m[1];
    try{
      if(typeof iso === "function") return iso(new Date(s));
    }catch(e){}
    try{
      return new Date(s).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    }catch(e2){}
    return s.slice(0, 10);
  }

  function shiftDays(baseIso, delta){
    var parts = String(baseIso).split("-").map(Number);
    var utc = Date.UTC(parts[0], parts[1] - 1, parts[2] + delta);
    var d = new Date(utc);
    var y = d.getUTCFullYear();
    var mo = String(d.getUTCMonth() + 1).padStart(2, "0");
    var da = String(d.getUTCDate()).padStart(2, "0");
    return y + "-" + mo + "-" + da;
  }

  function todayKey(){
    return (typeof iso === "function" && typeof today === "function")
      ? iso(today())
      : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  }

  function normalizeAllLogDates(){
    if(typeof state === "undefined" || !Array.isArray(state.studyLog)) return 0;
    var n = 0;
    state.studyLog.forEach(function(x){
      if(!x) return;
      var nd = normDate(x.date);
      if(x.date !== nd){ x.date = nd; n++; }
      var h = Number(x.hours);
      if(!isFinite(h) || h < 0){ x.hours = 0; n++; }
      else {
        var rh = Math.round(h * 100) / 100;
        if(x.hours !== rh){ x.hours = rh; }
      }
    });
    if(n && typeof save === "function"){
      try{ save(); }catch(e){}
    }
    return n;
  }

  function hoursByDayAll(){
    normalizeAllLogDates();
    var map = {};
    (state.studyLog || []).forEach(function(x){
      if(!x) return;
      var d = normDate(x.date);
      if(!map[d]) map[d] = { date: d, hours: 0, sessions: [] };
      map[d].hours += Number(x.hours || 0);
      map[d].sessions.push(x);
    });
    Object.keys(map).forEach(function(k){
      map[k].hours = Math.round(map[k].hours * 100) / 100;
    });
    return Object.values(map).sort(function(a, b){ return b.date.localeCompare(a.date); });
  }

  function weekTotalsFixed(){
    var days = [];
    var t = todayKey();
    for(var i = 6; i >= 0; i--){
      var key = shiftDays(t, -i);
      var h = (state.studyLog || []).filter(function(x){ return normDate(x.date) === key; })
        .reduce(function(n, x){ return n + Number(x.hours || 0); }, 0);
      var labelDate = new Date(key + "T12:00:00+05:30");
      days.push({
        date: key,
        label: labelDate.toLocaleDateString("en-IN", {
          timeZone: "Asia/Kolkata", weekday: "short", day: "2-digit", month: "short"
        }),
        hours: Math.round(h * 100) / 100
      });
    }
    return days;
  }

  window.hoursByDay = hoursByDayAll;
  window.weekTotals = weekTotalsFixed;

  function getRange(){
    try{ return localStorage.getItem(RANGE_KEY) || "7"; }catch(e){ return "7"; }
  }
  function setRange(v){
    try{ localStorage.setItem(RANGE_KEY, String(v)); }catch(e){}
  }

  window.setHoursRange = function(v){
    setRange(v);
    if(typeof render === "function") render();
  };

  window.hours = function hoursFixed(){
    normalizeAllLogDates();
    var byDay = hoursByDayAll();
    var week = weekTotalsFixed();
    var target = Number((state.settings && state.settings.dailyHours) || 6);
    var totalAll = (state.studyLog || []).reduce(function(n, x){ return n + Number(x.hours || 0); }, 0);
    var tk = todayKey();
    var todayH = (state.studyLog || []).filter(function(x){ return normDate(x.date) === tk; })
      .reduce(function(n, x){ return n + Number(x.hours || 0); }, 0);

    var range = getRange();
    var filtered = byDay;
    if(range === "7"){
      var min7 = shiftDays(tk, -6);
      filtered = byDay.filter(function(d){ return d.date >= min7 && d.date <= tk; });
    } else if(range === "30"){
      var min30 = shiftDays(tk, -29);
      filtered = byDay.filter(function(d){ return d.date >= min30 && d.date <= tk; });
    }

    var maxWeek = Math.max(target, 0.1);
    week.forEach(function(d){ if(d.hours > maxWeek) maxWeek = d.hours; });

    function esc(s){
      return String(s == null ? "" : s)
        .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
        .replace(/"/g,"&quot;");
    }
    function subjectCode(id){
      try{
        var s = (state.subjects || []).find(function(x){ return x.id === id; });
        return s ? (s.code || s.id) : id;
      }catch(e){ return id; }
    }
    function fd(d){
      if(typeof fmtDate === "function") return fmtDate(d);
      return d;
    }
    function stat(a, b, c){
      return '<div class="stat"><small>'+a+'</small><b>'+b+'</b><small class="muted">'+c+'</small></div>';
    }

    var html = '';
    html += '<div class="section"><div><h2>Study hours</h2><p>Sessions always add to the day total. Edit if a log is wrong.</p></div>';
    html += '<button class="primary" onclick="openLog()">+ Log hours</button></div>';

    html += '<div class="grid stats">';
    html += stat("Today", todayH.toFixed(1)+"h", "Target "+target+"h");
    html += stat("This week", week.reduce(function(n,d){ return n+d.hours; },0).toFixed(1)+"h", "Last 7 days");
    html += stat("All time", totalAll.toFixed(1)+"h", (state.studyLog||[]).length+" sessions");
    html += stat("Days logged", String(byDay.length), "With sessions");
    html += '</div>';

    html += '<div class="section"><div><h2>This week</h2><p>Daily hours vs '+target+'h target.</p></div></div>';
    html += '<div class="card pad"><div class="week-bars">';
    week.forEach(function(d){
      var pct = Math.min(100, (d.hours / maxWeek) * 100);
      var over = d.hours >= target;
      html += '<div class="week-day"><div class="week-bar-wrap"><div class="week-bar'+(over?" over":"")+'" style="height:'+Math.max(4,pct)+'%"></div></div>';
      html += '<b>'+d.hours.toFixed(1)+'</b><span>'+esc(d.label)+'</span></div>';
    });
    html += '</div></div>';

    html += '<div class="section"><div><h2>Day-wise totals</h2><p>Defaults to last 7 days.</p></div>';
    html += '<select class="select" id="hoursRange" onchange="setHoursRange(this.value)" style="max-width:180px">';
    html += '<option value="7"'+(range==="7"?" selected":"")+'>Last 7 days</option>';
    html += '<option value="30"'+(range==="30"?" selected":"")+'>Last 30 days</option>';
    html += '<option value="all"'+(range==="all"?" selected":"")+'>All time</option>';
    html += '</select></div>';

    if(!filtered.length){
      html += '<div class="card pad"><div class="empty">No sessions in this range</div></div>';
    } else {
      html += '<div class="card"><div class="tablewrap"><table class="table"><thead><tr>';
      html += '<th>Date</th><th>Hours</th><th>vs target</th><th>Sessions</th><th></th>';
      html += '</tr></thead><tbody>';
      filtered.forEach(function(d){
        var diff = d.hours - target;
        var tag = diff >= 0
          ? '<span class="tag ok">+'+diff.toFixed(1)+'h</span>'
          : '<span class="tag due">'+diff.toFixed(1)+'h</span>';
        html += '<tr><td><b>'+fd(d.date)+'</b></td><td><b>'+d.hours.toFixed(2)+'h</b></td><td>'+tag+'</td>';
        html += '<td>'+d.sessions.length+'</td>';
        html += '<td><button class="ghost" data-day="'+esc(d.date)+'" onclick="showDayDetail(this.dataset.day)">Details</button></td></tr>';
      });
      html += '</tbody></table></div></div>';
      if(range !== "all" && byDay.length > filtered.length){
        html += '<p class="muted" style="margin-top:8px">Showing '+filtered.length+' of '+byDay.length+' days \u00b7 switch to All time for full history.</p>';
      }
    }

    var recent = (state.studyLog || []).slice().sort(function(a,b){
      return (normDate(b.date)+(b.time||"")).localeCompare(normDate(a.date)+(a.time||""));
    }).slice(0, 20);

    html += '<div class="section"><div><h2>Recent sessions</h2><p>These feed the day totals above.</p></div></div><div class="list">';
    if(!recent.length){
      html += '<div class="card pad"><div class="empty">No sessions yet</div></div>';
    }
    recent.forEach(function(x){
      var d = normDate(x.date);
      html += '<div class="item"><div><b>'+esc(subjectCode(x.subject))+" \u00b7 "+esc(x.title||"Session")+'</b>';
      html += '<small>'+fd(d)+" "+(x.time||"")+" \u00b7 "+esc(x.type||"Study")+'</small></div>';
      html += '<div style="display:flex;gap:8px;align-items:center"><b>'+Number(x.hours||0).toFixed(2)+'h</b>';
      html += '<button class="ghost" data-id="'+esc(x.id)+'" onclick="editLog(this.dataset.id)">Edit</button>';
      html += '<button class="ghost" data-id="'+esc(x.id)+'" onclick="deleteLog(this.dataset.id)">Delete</button></div></div>';
    });
    html += '</div>';

    html += '<div class="section"><div><h2>Record study time</h2><p>Add a session for any date.</p></div></div>';
    html += '<div class="card pad"><div class="mapping">';
    html += '<div class="field"><label>Date</label><input class="input" id="hDate" type="date" value="'+tk+'"></div>';
    html += '<div class="field"><label>Subject</label><select class="select" id="hSub">';
    (state.subjects || []).forEach(function(s){
      html += '<option value="'+esc(s.id)+'">'+esc(s.code||s.id)+'</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label>Type</label><select class="select" id="hType">';
    ["Study","Lecture","Questions","Revision","Notes"].forEach(function(t){
      html += '<option>'+t+'</option>';
    });
    html += '</select></div>';
    html += '<div class="field"><label>Hours</label><input class="input" id="hHrs" type="number" step="0.25" min="0.25" value="1"></div>';
    html += '<div class="field fullfield"><label>Topic</label><input class="input" id="hTitle" placeholder="What did you study?"></div>';
    html += '</div><div class="actions"><button class="primary" onclick="saveHoursForm()">Save session</button></div></div>';

    var content = document.getElementById("content");
    if(content) content.innerHTML = html;
  };

  window.showDayDetail = function(date){
    date = normDate(date);
    var sessions = (state.studyLog || []).filter(function(x){ return normDate(x.date) === date; });
    var total = sessions.reduce(function(n,x){ return n + Number(x.hours||0); }, 0);
    var m = document.createElement("div");
    m.className = "modalbg";
    var rows = sessions.map(function(x){
      return '<tr><td>'+(x.time||"\u2014")+'</td><td>'+(x.type||"")+'</td><td>'+(x.title||"")+'</td><td><b>'+Number(x.hours||0).toFixed(2)+'h</b></td></tr>';
    }).join("") || '<tr><td colspan="4">No sessions</td></tr>';
    m.innerHTML = '<div class="modalbox"><div class="modalhead"><h2>'+date+' \u00b7 '+total.toFixed(2)+'h</h2><button class="close">\u00d7</button></div>'+
      '<div class="tablewrap"><table class="table"><thead><tr><th>Time</th><th>Type</th><th>Title</th><th>Hours</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
    document.getElementById("modal").appendChild(m);
    m.querySelector(".close").onclick = function(){ m.remove(); };
    m.onclick = function(e){ if(e.target === m) m.remove(); };
  };

  setTimeout(function(){
    var n = normalizeAllLogDates();
    if(n && typeof toast === "function") toast("Fixed "+n+" session date(s) for day totals");
  }, 500);
})();
