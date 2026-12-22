/* Clear daily hours scorecard — today vs target + last 7 days good/bad */
(function(){

  function dayKey(d){
    if(typeof iso === "function") return iso(d instanceof Date ? d : new Date(d));
    if(typeof d === "string") return d.slice(0,10);
    var x = d instanceof Date ? d : new Date();
    return x.toISOString().slice(0,10);
  }
  function todayKey(){
    if(typeof today === "function" && typeof iso === "function") return iso(today());
    try{
      return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});
    }catch(e){
      return dayKey(new Date());
    }
  }
  function hoursOn(dateStr){
    return (state.studyLog || []).filter(function(x){ return (x.date || "") === dateStr; })
      .reduce(function(n,x){ return n + Number(x.hours || 0); }, 0);
  }
  function dailyTarget(){
    return Math.max(0.5, Number(state.settings && state.settings.dailyHours) || 6);
  }
  function lastNDays(n){
    var out = [];
    var base;
    try{
      if(typeof today === "function") base = new Date(today());
      else base = new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Kolkata"}));
    }catch(e){ base = new Date(); }
    for(var i = n-1; i >= 0; i--){
      var d = new Date(base);
      d.setDate(d.getDate() - i);
      var key = dayKey(d);
      var h = hoursOn(key);
      out.push({
        date: key,
        hours: h,
        label: d.toLocaleDateString("en-IN",{weekday:"short", day:"2-digit", month:"short"})
      });
    }
    return out;
  }
  function verdict(h, target){
    if(h <= 0) return { cls: "bad", text: "No study" };
    if(h >= target) return { cls: "good", text: "On target" };
    if(h >= target * 0.75) return { cls: "ok", text: "Close" };
    return { cls: "bad", text: "Behind" };
  }
  function fmt(h){ return Number(h || 0).toFixed(1); }

  function ensureCSS(){
    if(document.getElementById("dailyScoreCSS")) return;
    var st = document.createElement("style");
    st.id = "dailyScoreCSS";
    st.textContent = [
      ".daily-score{margin:0 0 16px}",
      ".daily-score .ds-hero{display:flex;flex-wrap:wrap;gap:16px;align-items:stretch}",
      ".daily-score .ds-main{flex:1 1 220px;padding:18px;border-radius:16px;border:1px solid var(--line);background:var(--card,var(--bg))}",
      ".daily-score .ds-main.good{border-color:#22c55e;background:rgba(34,197,94,.08)}",
      ".daily-score .ds-main.ok{border-color:#f59e0b;background:rgba(245,158,11,.08)}",
      ".daily-score .ds-main.bad{border-color:#ef4444;background:rgba(239,68,68,.08)}",
      ".daily-score .ds-label{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;opacity:.75}",
      ".daily-score .ds-hours{font-size:2.4rem;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}",
      ".daily-score .ds-sub{margin-top:6px;font-size:14px}",
      ".daily-score .ds-bar{height:10px;border-radius:999px;background:var(--line);margin-top:12px;overflow:hidden}",
      ".daily-score .ds-bar>i{display:block;height:100%;border-radius:999px;background:#6366f1}",
      ".daily-score .ds-main.good .ds-bar>i{background:#22c55e}",
      ".daily-score .ds-main.ok .ds-bar>i{background:#f59e0b}",
      ".daily-score .ds-main.bad .ds-bar>i{background:#ef4444}",
      ".daily-score .ds-side{flex:1 1 180px;display:grid;gap:8px}",
      ".daily-score .ds-chip{padding:12px 14px;border-radius:12px;border:1px solid var(--line)}",
      ".daily-score .ds-chip b{display:block;font-size:1.15rem}",
      ".daily-score .ds-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-top:14px}",
      ".daily-score .ds-day{text-align:center;padding:10px 4px;border-radius:12px;border:1px solid var(--line);font-size:12px}",
      ".daily-score .ds-day b{display:block;font-size:1rem;margin:4px 0}",
      ".daily-score .ds-day.good{border-color:#22c55e;background:rgba(34,197,94,.1)}",
      ".daily-score .ds-day.ok{border-color:#f59e0b;background:rgba(245,158,11,.1)}",
      ".daily-score .ds-day.bad{border-color:#ef4444;background:rgba(239,68,68,.08)}",
      ".daily-score .ds-day.today{box-shadow:0 0 0 2px #6366f1}",
      ".daily-score .ds-legend{font-size:12px;opacity:.75;margin-top:8px}",
      "@media(max-width:640px){.daily-score .ds-week{grid-template-columns:repeat(4,minmax(0,1fr))}}"
    ].join("");
    document.head.appendChild(st);
  }

  function scorecardHtml(opts){
    opts = opts || {};
    ensureCSS();
    var target = dailyTarget();
    var tk = todayKey();
    var todayH = hoursOn(tk);
    var v = verdict(todayH, target);
    var gap = todayH - target;
    var gapText = gap >= 0 ? (fmt(gap) + "h over target") : (fmt(-gap) + "h still needed");
    var pct = Math.min(100, Math.round((todayH / target) * 100));
    var week = lastNDays(7);
    var weekTotal = week.reduce(function(n,d){ return n + d.hours; }, 0);
    var daysHit = week.filter(function(d){ return d.hours >= target; }).length;
    var daysAny = week.filter(function(d){ return d.hours > 0; }).length;
    var avg = weekTotal / 7;

    var html = '<div class="card pad daily-score" id="dailyScorecard">';
    if(opts.title !== false){
      html += '<div class="section compact" style="margin:0 0 12px"><div><h2 style="margin:0">'+(opts.heading || "Hours today")+'</h2>';
      html += '<p class="muted" style="margin:4px 0 0">Target '+fmt(target)+'h / day (change in Settings)</p></div></div>';
    }
    html += '<div class="ds-hero">';
    html += '<div class="ds-main '+v.cls+'">';
    html += '<div class="ds-label">Today \u00b7 '+v.text+'</div>';
    html += '<div class="ds-hours">'+fmt(todayH)+'h</div>';
    html += '<div class="ds-sub">of '+fmt(target)+'h target \u00b7 <b>'+gapText+'</b></div>';
    html += '<div class="ds-bar" title="'+pct+'% of target"><i style="width:'+pct+'%"></i></div>';
    html += '</div>';
    html += '<div class="ds-side">';
    html += '<div class="ds-chip"><span class="muted">Last 7 days total</span><b>'+fmt(weekTotal)+'h</b></div>';
    html += '<div class="ds-chip"><span class="muted">Avg / day</span><b>'+fmt(avg)+'h</b></div>';
    html += '<div class="ds-chip"><span class="muted">Days hit target</span><b>'+daysHit+'/7</b><small class="muted"> \u00b7 '+daysAny+' days studied</small></div>';
    html += '</div></div>';

    html += '<div class="ds-week">';
    week.forEach(function(d){
      var vv = verdict(d.hours, target);
      var isToday = d.date === tk;
      html += '<div class="ds-day '+vv.cls+(isToday?" today":"")+'" title="'+d.date+'">';
      html += '<span>'+d.label+'</span>';
      html += '<b>'+fmt(d.hours)+'h</b>';
      html += '<span>'+(d.hours <= 0 ? "\u2014" : vv.text)+'</span>';
      html += '</div>';
    });
    html += '</div>';
    html += '<p class="ds-legend">Green = hit target \u00b7 Amber = \u226575% \u00b7 Red = behind or zero. Today outlined in purple.</p>';
    html += '</div>';
    return html;
  }

  var _dash = window.dashboard;
  window.dashboard = function(){
    if(typeof _dash === "function") _dash();
    var content = document.getElementById("content");
    if(!content) return;
    if(document.getElementById("dailyScorecard")) return;
    var card = scorecardHtml({heading: "Are you on track today?"});
    var first = content.firstElementChild;
    if(first) first.insertAdjacentHTML("afterend", card);
    else content.insertAdjacentHTML("afterbegin", card);
  };

  var _hours = window.hours;
  window.hours = function(){
    if(typeof _hours === "function") _hours();
    var content = document.getElementById("content");
    if(!content) return;
    if(document.getElementById("dailyScorecard")) return;
    var card = scorecardHtml({heading: "Day-wise check"});
    var section = content.querySelector(".section");
    if(section) section.insertAdjacentHTML("afterend", card);
    else content.insertAdjacentHTML("afterbegin", card);
  };

})();
