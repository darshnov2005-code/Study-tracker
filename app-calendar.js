/* Monthly calendar — hours studied each day */
(function(){
  let calYear = null;
  let calMonth = null;

  function ensureCalMonth(){
    if(calYear == null){
      const t = today();
      calYear = t.getFullYear();
      calMonth = t.getMonth();
    }
  }

  function hoursMap(){
    const map = {};
    (state.studyLog||[]).forEach(x=>{
      const d = x.date || "";
      if(!d) return;
      map[d] = (map[d] || 0) + Number(x.hours || 0);
    });
    return map;
  }

  function monthLabel(y, m){
    return new Date(y, m, 1).toLocaleDateString("en-IN", {
      month: "long", year: "numeric", timeZone: "Asia/Kolkata"
    });
  }

  function intensityClass(h, target){
    if(!h || h <= 0) return "cal-empty";
    if(h >= target) return "cal-full";
    if(h >= target * 0.6) return "cal-mid";
    if(h >= 1) return "cal-low";
    return "cal-tiny";
  }

  window.calendarView = function(){
    ensureCalMonth();
    const y = calYear, m = calMonth;
    const target = Number(state.settings.dailyHours || 6);
    const map = hoursMap();
    const todayStr = iso(today());

    const first = new Date(y, m, 1);
    let startDow = first.getDay();
    startDow = startDow === 0 ? 6 : startDow - 1;
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    let monthHours = 0, daysWithStudy = 0;
    for(let day = 1; day <= daysInMonth; day++){
      const key = y + "-" + String(m + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const h = map[key] || 0;
      if(h > 0){ monthHours += h; daysWithStudy++; }
    }

    let html = '<div class="section"><div><h2>Study calendar</h2><p>Hours logged each day — click a day for sessions.</p></div>';
    html += '<button class="primary" onclick="openLog()">+ Log hours</button></div>';
    html += '<div class="grid stats">';
    html += '<div class="stat"><small>This month</small><b>'+monthHours.toFixed(1)+'h</b><span class="muted">'+esc(monthLabel(y,m))+'</span></div>';
    html += '<div class="stat"><small>Days studied</small><b>'+daysWithStudy+'</b><span class="muted">of '+daysInMonth+' days</span></div>';
    html += '<div class="stat"><small>Daily target</small><b>'+target+'h</b><span class="muted">Green = met</span></div>';
    html += '<div class="stat"><small>Avg / study day</small><b>'+(daysWithStudy? (monthHours/daysWithStudy).toFixed(1):"0")+'h</b><span class="muted">When you studied</span></div>';
    html += '</div>';

    html += '<div class="card pad">';
    html += '<div class="cal-nav">';
    html += '<button class="ghost" onclick="calShift(-1)">‹ Prev</button>';
    html += '<b class="cal-title">'+esc(monthLabel(y, m))+'</b>';
    html += '<button class="ghost" onclick="calShift(1)">Next ›</button>';
    html += '<button class="ghost" onclick="calGoToday()">Today</button>';
    html += '</div>';

    html += '<div class="cal-grid">';
    ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].forEach(w=>{
      html += '<div class="cal-dow">'+w+'</div>';
    });

    for(let i = 0; i < startDow; i++){
      html += '<div class="cal-cell cal-pad"></div>';
    }

    for(let day = 1; day <= daysInMonth; day++){
      const key = y + "-" + String(m + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const h = map[key] || 0;
      const cls = intensityClass(h, target);
      const isToday = key === todayStr;
      const label = h > 0 ? h.toFixed(h >= 10 ? 0 : 1) + "h" : "·";
      html += '<button type="button" class="cal-cell '+cls+(isToday?" cal-today":"")+(h>0?" cal-click":"")+'"';
      if(h > 0 && typeof showDayDetail === "function"){
        html += ' onclick="showDayDetail(\''+key+'\')"';
      } else {
        html += ' onclick="calQuickLog(\''+key+'\')"';
      }
      html += ' title="'+key+(h?(' · '+h.toFixed(2)+'h'):' · no hours')+'">';
      html += '<span class="cal-num">'+day+'</span>';
      html += '<span class="cal-hrs">'+label+'</span>';
      html += '</button>';
    }
    html += '</div>';

    html += '<div class="cal-legend">';
    html += '<span><i class="cal-dot cal-empty"></i> None</span>';
    html += '<span><i class="cal-dot cal-tiny"></i> &lt;1h</span>';
    html += '<span><i class="cal-dot cal-low"></i> Some</span>';
    html += '<span><i class="cal-dot cal-mid"></i> Most of target</span>';
    html += '<span><i class="cal-dot cal-full"></i> Target met</span>';
    html += '</div></div>';

    const sorted = Object.keys(map).filter(k=>{
      return k.startsWith(y + "-" + String(m + 1).padStart(2, "0"));
    }).sort((a,b)=>b.localeCompare(a));
    if(sorted.length){
      html += '<div class="section"><div><h2>Days this month</h2><p>Tap for session details.</p></div></div>';
      html += '<div class="list">';
      sorted.forEach(k=>{
        const h = map[k];
        const tag = h >= target ? '<span class="tag ok">target</span>' : '<span class="tag">'+h.toFixed(1)+'h</span>';
        html += '<div class="item"><div><b>'+fmtDate(k)+'</b><small>'+h.toFixed(2)+'h logged</small></div>';
        html += '<div style="display:flex;gap:8px;align-items:center">'+tag;
        html += '<button class="ghost" onclick="showDayDetail(\''+k+'\')">Details</button></div></div>';
      });
      html += '</div>';
    }

    document.getElementById("content").innerHTML = html;
  };

  window.calShift = function(delta){
    ensureCalMonth();
    calMonth += delta;
    if(calMonth > 11){ calMonth = 0; calYear++; }
    if(calMonth < 0){ calMonth = 11; calYear--; }
    calendarView();
  };
  window.calGoToday = function(){
    const t = today();
    calYear = t.getFullYear();
    calMonth = t.getMonth();
    calendarView();
  };
  window.calQuickLog = function(dateStr){
    if(typeof openLog === "function"){
      openLog();
      setTimeout(()=>{
        const el = document.getElementById("ld") || document.getElementById("hDate");
        if(el) el.value = dateStr;
      }, 50);
    } else {
      toast("Open Hours to log");
      setView("hours");
    }
  };

  const _render = window.render;
  window.render = function(){
    if(view === "calendar"){
      const title = document.getElementById("title");
      if(title) title.textContent = "Calendar";
      document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active", b.dataset.view === "calendar"));
      try{ calendarView(); }catch(e){
        console.error(e);
        document.getElementById("content").innerHTML = '<div class="card pad"><h2>Calendar error</h2><p class="muted">'+esc(e.message)+'</p></div>';
      }
      return;
    }
    if(typeof _render === "function") _render();
  };
})();
