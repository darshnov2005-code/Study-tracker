/* Home: subject lecture ETA + week hours / avg pace */
(function(){

  function hoursOn(dateStr){
    return (state.studyLog || []).filter(function(x){ return (x.date || "") === dateStr; })
      .reduce(function(n, x){ return n + Number(x.hours || 0); }, 0);
  }

  function lastNDaysHours(n){
    var total = 0, days = [];
    for(var i = 0; i < n; i++){
      var d = new Date(today());
      d.setDate(d.getDate() - i);
      var key = iso(d);
      var h = hoursOn(key);
      total += h;
      days.push({ date: key, hours: h });
    }
    return { total: total, days: days };
  }

  function avgHoursPerDay(){
    var w = lastNDaysHours(7);
    var active = w.days.filter(function(d){ return d.hours > 0; });
    if(active.length >= 3){
      return active.reduce(function(n, d){ return n + d.hours; }, 0) / active.length;
    }
    if(w.total > 0){
      return w.total / 7;
    }
    return Number(state.settings.dailyHours || 6);
  }

  function remainingHoursFor(sid){
    var list = (typeof lectureItems === "function" ? lectureItems() : []).filter(function(i){ return i.subject === sid; });
    var sec = 0, left = 0;
    list.forEach(function(i){
      var p = Math.max(0, Math.min(100, Number(i.progress || 0)));
      if(p >= 100) return;
      left++;
      var d = Number(i.duration || 0);
      if(d > 0) sec += d * (1 - p / 100);
      else sec += 45 * 60;
    });
    return { hours: sec / 3600, lecturesLeft: left, total: list.length };
  }

  function daysUntilDate(isoDate){
    if(!isoDate) return null;
    var a = new Date(today());
    a.setHours(0,0,0,0);
    var b = new Date(isoDate + "T00:00:00");
    if(isNaN(b.getTime())) return null;
    return Math.ceil((b - a) / 86400000);
  }

  function subjectFinishRows(avgH){
    var stMap = (state.settings && state.settings.subjectTargets) || {};
    var rows = [];
    (state.subjects || []).forEach(function(sub){
      var rem = remainingHoursFor(sub.id);
      if(rem.total === 0) return;
      var st = stMap[sub.id] || {};
      var targetDays = daysUntilDate(st.lectureTarget);
      var etaDays = null;
      if(avgH > 0.05 && rem.hours > 0.05) etaDays = rem.hours / avgH;
      else if(rem.hours <= 0.05) etaDays = 0;

      rows.push({
        id: sub.id,
        code: sub.code || sub.id,
        name: sub.name || "",
        remainingH: rem.hours,
        lecturesLeft: rem.lecturesLeft,
        totalLec: rem.total,
        targetDate: st.lectureTarget || "",
        targetDays: targetDays,
        etaDays: etaDays,
        done: rem.hours <= 0.05
      });
    });
    return rows;
  }

  function subjectBlockHtml(){
    var week = lastNDaysHours(7);
    var avg = avgHoursPerDay();
    var planned = Number(state.settings.dailyHours || 6);
    var rows = subjectFinishRows(avg);

    var html = "";
    html += '<div class="home-week-strip" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:8px">';
    html += '<div class="simple-stat"><span>This week</span><b>' + week.total.toFixed(1) + 'h</b><small>last 7 days</small></div>';
    html += '<div class="simple-stat"><span>Avg / day</span><b>' + avg.toFixed(1) + 'h</b><small>your recent pace</small></div>';
    html += '<div class="simple-stat"><span>Capacity</span><b>' + planned + 'h</b><small>daily target</small></div>';
    html += '</div>';
    html += '<p class="muted" style="font-size:12px;margin:0 0 14px">ETA uses your recent avg (' + avg.toFixed(1) + 'h/day). It updates as you log more hours.</p>';

    html += '<h3 class="simple-h">Subject lecture finish</h3>';
    if(!rows.length){
      html += '<div class="empty">No lecture subjects loaded yet.</div>';
      return html;
    }

    html += '<div class="list home-subject-eta">';
    rows.forEach(function(r){
      var targetTxt = "no deadline";
      if(r.targetDate){
        if(r.targetDays == null) targetTxt = fmtDate(r.targetDate);
        else if(r.targetDays < 0) targetTxt = Math.abs(r.targetDays) + "d overdue";
        else targetTxt = r.targetDays + "d left to deadline";
      }
      var etaTxt = "—";
      if(r.done) etaTxt = "Done";
      else if(r.etaDays != null){
        if(r.etaDays < 1) etaTxt = "~" + Math.max(1, Math.ceil(r.etaDays * 8)) + "h at your pace";
        else etaTxt = "~" + (r.etaDays < 10 ? r.etaDays.toFixed(1) : Math.ceil(r.etaDays)) + " days at your pace";
      }

      var statusCls = "tag";
      if(r.done) statusCls = "tag ok";
      else if(r.targetDays != null && r.etaDays != null && r.etaDays > r.targetDays + 0.2) statusCls = "tag due";
      else if(r.targetDays != null && r.targetDays < 0) statusCls = "tag due";

      html += '<div class="item" style="flex-wrap:wrap;gap:8px">';
      html += '<div style="flex:1;min-width:160px"><b>' + esc(r.code) + '</b> <span class="muted">' + esc(r.name) + '</span>';
      html += '<small>' + r.lecturesLeft + '/' + r.totalLec + ' lectures left · ' + r.remainingH.toFixed(1) + 'h remaining</small></div>';
      html += '<div style="text-align:right;min-width:140px">';
      html += '<div><span class="' + statusCls + '">' + esc(etaTxt) + '</span></div>';
      html += '<small class="muted">' + esc(targetTxt) + '</small>';
      html += '</div></div>';
    });
    html += '</div>';
    return html;
  }

  var _dash = window.dashboard;
  window.dashboard = function(){
    if(typeof _dash === "function") _dash();
    var content = document.getElementById("content");
    if(!content) return;
    if(document.getElementById("homeSubjectEta")) return;
    var box = document.createElement("div");
    box.id = "homeSubjectEta";
    box.style.marginTop = "28px";
    box.innerHTML = subjectBlockHtml();
    var links = content.querySelector(".simple-links");
    if(links) links.insertAdjacentElement("afterend", box);
    else content.appendChild(box);
  };

  window.__avgHoursPerDay = avgHoursPerDay;
  window.__lastNDaysHours = lastNDaysHours;

})();
