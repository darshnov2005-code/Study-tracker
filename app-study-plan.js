/**
 * Live study plan: IDT live batch + GMCS/ITT blocks.
 * Priority: finish lectures first, then revision.
 */
(function(){
  var KEY = "ca-final-live-plan-v1";

  var DEFAULT = {
    idtStart: "2027-01-07",
    idtEnd: "2027-03-31",
    idtFrom: "07:00",
    idtTo: "10:00",
    gmcs1Start: "2027-01-04",
    gmcs1End: "2027-01-22",
    gmcs1From: "14:30",
    gmcs1To: "20:30",
    gmcs2Start: "2027-01-28",
    gmcs2End: "2027-02-12",
    gmcs2From: "15:00",
    gmcs2To: "21:00",
    travelHours: 1,
    lecturePriority: true
  };

  function loadPlan(){
    try{
      var raw = localStorage.getItem(KEY);
      if(raw) return Object.assign({}, DEFAULT, JSON.parse(raw));
    }catch(e){}
    return Object.assign({}, DEFAULT);
  }
  function savePlan(p){
    try{ localStorage.setItem(KEY, JSON.stringify(p)); }catch(e){}
  }

  function todayKey(){
    if(typeof iso === "function" && typeof today === "function") return iso(today());
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  }
  function parseYMD(s){
    var p = String(s||"").slice(0,10).split("-").map(Number);
    return { y:p[0], m:p[1], d:p[2] };
  }
  function inRange(day, start, end){
    if(!day || !start || !end) return false;
    return day >= start && day <= end;
  }
  function weekdayName(dayStr){
    var d = new Date(dayStr + "T12:00:00+05:30");
    return d.toLocaleDateString("en-IN",{ timeZone:"Asia/Kolkata", weekday:"short", day:"2-digit", month:"short" });
  }

  function isIdtDay(plan, day){
    if(!inRange(day, plan.idtStart, plan.idtEnd)) return false;
    var d = new Date(day + "T12:00:00+05:30");
    var dow = d.getDay();
    var map = plan.idtWeekdays || [1,2,3,4,5,6];
    return map.indexOf(dow) >= 0;
  }

  function gmcsBlock(plan, day){
    if(inRange(day, plan.gmcs1Start, plan.gmcs1End)){
      return { name: "GMCS / ITT", from: plan.gmcs1From, to: plan.gmcs1To, travel: Number(plan.travelHours||1) };
    }
    if(inRange(day, plan.gmcs2Start, plan.gmcs2End)){
      return { name: "GMCS / ITT", from: plan.gmcs2From, to: plan.gmcs2To, travel: Number(plan.travelHours||1) };
    }
    return null;
  }

  function phaseFor(plan, day){
    if(day < plan.idtStart) return { id: "prep", label: "Pre-IDT", tip: "Clear backlog on FR/AFM/Audit/DT. Keep evenings light before GMCS starts." };
    if(day <= plan.idtEnd) return { id: "lectures", label: "Lecture phase", tip: "Priority: attend IDT live + finish pending recorded lectures (FR/AFM/Audit/DT). Revision only light/weekend if ahead." };
    return { id: "revision", label: "Revision phase", tip: "IDT batch done. Full focus on R1 \u2192 R2 \u2192 R3 + questions. No new lectures unless gap." };
  }

  function freeWindows(plan, day){
    var idt = isIdtDay(plan, day);
    var gmcs = gmcsBlock(plan, day);
    var windows = [];
    if(idt){
      windows.push({ slot: "07:00\u201310:00", use: "IDT LIVE class (must attend)", kind: "live" });
    } else {
      windows.push({ slot: "07:00\u201310:00", use: "Recorded lectures (DT / FR / AFM / Audit)", kind: "lecture" });
    }
    if(gmcs){
      var leave = gmcs.from;
      windows.push({ slot: "10:00\u2013" + leave, use: "Short break + 1 focused block (notes / pending lecture). Leave by ~" + leave + " (\u2212" + gmcs.travel + "h travel)", kind: "study" });
      windows.push({ slot: leave + "\u2013" + gmcs.to, use: gmcs.name + " (locked)", kind: "locked" });
      windows.push({ slot: "After " + gmcs.to, use: "Travel home (~" + gmcs.travel + "h). Only light review if energy left \u2014 sleep priority.", kind: "light" });
    } else {
      windows.push({ slot: "10:30\u201313:30", use: "Main lecture block \u2014 highest priority pending subject", kind: "lecture" });
      windows.push({ slot: "15:00\u201318:00", use: "Second lecture / questions on same day topic", kind: "lecture" });
      windows.push({ slot: "20:00\u201322:00", use: "Light revision of today's class OR weak topic", kind: "revision" });
    }
    return windows;
  }

  function estimateIdtHours(plan){
    var day = todayKey();
    var start = day > plan.idtStart ? day : plan.idtStart;
    var end = plan.idtEnd;
    if(start > end) return { daysLeft: 0, hoursLeft: 0 };
    var daysLeft = 0;
    var cur = start;
    for(var i=0;i<120;i++){
      if(cur > end) break;
      if(isIdtDay(plan, cur)) daysLeft++;
      var p = parseYMD(cur);
      var t = Date.UTC(p.y, p.m-1, p.d + 1);
      var n = new Date(t);
      cur = n.getUTCFullYear() + "-" + String(n.getUTCMonth()+1).padStart(2,"0") + "-" + String(n.getUTCDate()).padStart(2,"0");
    }
    return { daysLeft: daysLeft, hoursLeft: daysLeft * 3 };
  }

  function subjectBacklogSummary(){
    if(typeof state === "undefined") return [];
    var map = {};
    (state.items || []).filter(function(i){
      return i.kind === "lecture" && Number(i.progress||0) < 100;
    }).forEach(function(i){
      if(!map[i.subject]) map[i.subject] = { id: i.subject, n: 0, hours: 0 };
      map[i.subject].n++;
      map[i.subject].hours += Number(i.duration||0) / 3600;
    });
    return Object.values(map).map(function(x){
      var s = (state.subjects||[]).find(function(ss){ return ss.id === x.id; });
      x.code = s ? s.code : x.id;
      x.hours = Math.round(x.hours * 10) / 10;
      return x;
    }).sort(function(a,b){ return b.hours - a.hours; });
  }

  function esc(s){
    return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function planHtml(compact){
    var plan = loadPlan();
    var day = todayKey();
    var phase = phaseFor(plan, day);
    var windows = freeWindows(plan, day);
    var gmcs = gmcsBlock(plan, day);
    var idtToday = isIdtDay(plan, day);
    var est = estimateIdtHours(plan);
    var backlog = subjectBacklogSummary();

    try{
      var idt = (state.subjects||[]).find(function(s){ return s.id==="IDT"; });
      if(idt){
        idt.mode = "live";
        idt.desc = "Live batch \u00b7 "+plan.idtStart+" \u2192 "+plan.idtEnd+" \u00b7 7\u201310 AM";
      }
    }catch(e){}

    var html = "";
    html += '<div class="card pad study-plan">';
    html += '<div class="section compact"><div><h2>Live study plan</h2><p>Lecture completion first \u00b7 revision after IDT ends ('+esc(plan.idtEnd)+').</p></div>';
    if(!compact) html += '<button class="ghost" onclick="editLivePlan()">Edit dates</button>';
    html += '</div>';

    html += '<div class="plan-phase plan-phase-'+phase.id+'"><b>'+esc(phase.label)+'</b><span>'+esc(phase.tip)+'</span></div>';

    html += '<div class="plan-today"><div class="plan-today-h">Today \u00b7 '+esc(weekdayName(day))+'</div>';
    if(idtToday) html += '<span class="tag ok">IDT live 7\u201310 AM</span>';
    if(gmcs) html += '<span class="tag due">'+esc(gmcs.name)+' '+esc(gmcs.from)+'\u2013'+esc(gmcs.to)+' + travel</span>';
    if(!idtToday && !gmcs) html += '<span class="tag">Open day \u2014 push lectures</span>';
    html += '</div>';

    html += '<div class="plan-slots">';
    windows.forEach(function(w){
      html += '<div class="plan-slot kind-'+w.kind+'"><b>'+esc(w.slot)+'</b><span>'+esc(w.use)+'</span></div>';
    });
    html += '</div>';

    html += '<div class="plan-stats">';
    html += '<div class="stat"><small>IDT class days left</small><b>'+est.daysLeft+'</b><span class="muted">~'+est.hoursLeft+'h live</span></div>';
    html += '<div class="stat"><small>IDT window</small><b>7\u201310 AM</b><span class="muted">'+esc(plan.idtStart)+' \u2192 '+esc(plan.idtEnd)+'</span></div>';
    html += '<div class="stat"><small>GMCS / ITT</small><b>'+(gmcs?"Active":"Clear")+'</b><span class="muted">4\u201322 Jan \u00b7 28 Jan\u201312 Feb</span></div>';
    html += '</div>';

    html += '<div class="plan-priority"><h3 class="simple-h">Priority order (until lectures done)</h3><ol>';
    html += '<li><b>IDT live</b> \u2014 never skip 7\u201310 AM when class runs</li>';
    html += '<li><b>Same-day IDT notes</b> \u2014 20\u201330 min after class if no GMCS rush</li>';
    html += '<li><b>Pending recorded lectures</b> \u2014 DT / FR / AFM / Audit backlog</li>';
    html += '<li><b>Light revision</b> \u2014 only if lecture backlog is under control</li>';
    html += '<li><b>Full R1/R2/R3</b> \u2014 starts after '+esc(plan.idtEnd)+' (IDT ends)</li>';
    html += '</ol></div>';

    if(backlog.length){
      html += '<div class="plan-backlog"><h3 class="simple-h">Recorded lecture backlog</h3><table class="table"><thead><tr><th>Subject</th><th>Pending</th><th>~Hours</th></tr></thead><tbody>';
      backlog.forEach(function(b){
        html += '<tr><td>'+esc(b.code)+'</td><td>'+b.n+'</td><td>'+b.hours+'h</td></tr>';
      });
      html += '</tbody></table></div>';
    }

    if(!compact){
      html += '<div class="plan-rules muted" style="margin-top:12px;font-size:13px">';
      html += '<p><b>GMCS weeks (4\u201322 Jan & 28 Jan\u201312 Feb):</b> Mornings = IDT only. After class a short window, then travel + GMCS till late. Do not plan 4h evening study \u2014 protect sleep. Weekends without GMCS = long lecture catch-up days.</p>';
      html += '<p><b>No class details for IDT yet:</b> Log each live day as <b>3.0h \u00b7 IDT \u00b7 Lecture</b> in Hours/Timer. When faculty shares a topic list, upload it or add chapters manually.</p>';
      html += '</div>';
    }

    html += '</div>';
    return html;
  }

  window.editLivePlan = function(){
    var plan = loadPlan();
    var m = document.createElement("div");
    m.className = "modalbg";
    m.innerHTML = '<div class="modalbox"><div class="modalhead"><h2>Live plan dates</h2><button class="close">\u00d7</button></div>'+
      '<div class="mapping">'+
      '<div class="field"><label>IDT start</label><input class="input" id="pIdtS" type="date" value="'+esc(plan.idtStart)+'"></div>'+
      '<div class="field"><label>IDT end</label><input class="input" id="pIdtE" type="date" value="'+esc(plan.idtEnd)+'"></div>'+
      '<div class="field"><label>GMCS-1 start</label><input class="input" id="pG1S" type="date" value="'+esc(plan.gmcs1Start)+'"></div>'+
      '<div class="field"><label>GMCS-1 end</label><input class="input" id="pG1E" type="date" value="'+esc(plan.gmcs1End)+'"></div>'+
      '<div class="field"><label>GMCS-2 start</label><input class="input" id="pG2S" type="date" value="'+esc(plan.gmcs2Start)+'"></div>'+
      '<div class="field"><label>GMCS-2 end</label><input class="input" id="pG2E" type="date" value="'+esc(plan.gmcs2End)+'"></div>'+
      '<div class="field"><label>Travel (hrs each side)</label><input class="input" id="pTravel" type="number" step="0.5" min="0" value="'+esc(plan.travelHours)+'"></div>'+
      '</div><div class="actions"><button class="ghost" id="c">Cancel</button><button class="primary" id="s">Save</button></div></div>';
    document.getElementById("modal").appendChild(m);
    m.querySelector(".close").onclick = m.querySelector("#c").onclick = function(){ m.remove(); };
    m.querySelector("#s").onclick = function(){
      plan.idtStart = m.querySelector("#pIdtS").value || plan.idtStart;
      plan.idtEnd = m.querySelector("#pIdtE").value || plan.idtEnd;
      plan.gmcs1Start = m.querySelector("#pG1S").value || plan.gmcs1Start;
      plan.gmcs1End = m.querySelector("#pG1E").value || plan.gmcs1End;
      plan.gmcs2Start = m.querySelector("#pG2S").value || plan.gmcs2Start;
      plan.gmcs2End = m.querySelector("#pG2E").value || plan.gmcs2End;
      plan.travelHours = Number(m.querySelector("#pTravel").value || 1);
      savePlan(plan);
      m.remove();
      if(typeof render === "function") render();
      if(typeof toast === "function") toast("Live plan updated");
    };
  };

  function injectStyles(){
    if(document.getElementById("study-plan-css")) return;
    var s = document.createElement("style");
    s.id = "study-plan-css";
    s.textContent = [
      ".study-plan{margin:12px 0}",
      ".plan-phase{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border-radius:12px;margin:10px 0;background:#eef2ff}",
      ".plan-phase b{font-size:15px}",
      ".plan-phase span{font-size:13px;opacity:.85}",
      ".plan-phase-lectures{background:#ecfdf5}",
      ".plan-phase-revision{background:#fef3c7}",
      ".plan-phase-prep{background:#e0f2fe}",
      ".plan-today{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}",
      ".plan-today-h{font-weight:700;margin-right:6px}",
      ".plan-slots{display:flex;flex-direction:column;gap:6px;margin:10px 0}",
      ".plan-slot{display:flex;gap:12px;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.04);font-size:13px}",
      ".plan-slot b{min-width:110px;flex-shrink:0}",
      ".plan-slot.kind-live{background:#dcfce7;font-weight:600}",
      ".plan-slot.kind-locked{background:#fee2e2;opacity:.9}",
      ".plan-slot.kind-lecture{background:#e0e7ff}",
      ".plan-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:12px 0}",
      ".plan-priority ol{margin:6px 0 0 18px;padding:0;font-size:13px;line-height:1.5}",
      "body.dark .plan-phase,.dark .plan-phase{background:#1e293b}",
      "body.dark .plan-slot,.dark .plan-slot{background:rgba(255,255,255,.06)}",
      "body.dark .plan-slot.kind-live,.dark .plan-slot.kind-live{background:#14532d}",
      "body.dark .plan-slot.kind-locked,.dark .plan-slot.kind-locked{background:#7f1d1d}",
      "body.dark .plan-slot.kind-lecture,.dark .plan-slot.kind-lecture{background:#312e81}"
    ].join("");
    document.head.appendChild(s);
  }

  var _dash = window.dashboard;
  window.dashboard = function(){
    if(typeof _dash === "function") _dash();
    injectStyles();
    try{
      var content = document.getElementById("content");
      if(!content) return;
      content.insertAdjacentHTML("beforeend", planHtml(true));
    }catch(e){ console.warn(e); }
  };

  var _planner = window.planner;
  window.planner = function(){
    injectStyles();
    var content = document.getElementById("content");
    if(!content) return;
    var html = '<div class="section"><div><h2>Today\'s plan</h2><p>Built from IDT live batch + GMCS/ITT + lecture-first priority.</p></div>';
    html += '<button class="ghost" onclick="editLivePlan()">Edit dates</button></div>';
    html += planHtml(false);
    content.innerHTML = html;
  };

  setTimeout(injectStyles, 0);
})();
