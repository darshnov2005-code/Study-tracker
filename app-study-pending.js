/** Study filters: Pending / Done + Hours column + live totals */
(function(){
  var statusFilter = "all";

  function fmtHours(sec){
    sec = Number(sec||0);
    if(sec <= 0) return "0h";
    var h = Math.floor(sec/3600);
    var m = Math.floor((sec%3600)/60);
    if(h && m) return h + "h " + m + "m";
    if(h) return h + "h";
    return m + "m";
  }

  function rowProgress(r){
    var cb = r.querySelector("input.donecheck");
    if(cb && cb.checked) return 100;
    if(r.dataset.progress != null && r.dataset.progress !== "") return Number(r.dataset.progress||0);
    var t = r.textContent||"";
    var m = t.match(/(\d{1,3})%/);
    return m ? Number(m[1]) : 0;
  }

  function rowDurationSec(r){
    if(r.dataset.duration != null && r.dataset.duration !== "") return Number(r.dataset.duration||0);
    return 0;
  }

  function enrichRows(){
    if(typeof state === "undefined") return;
    document.querySelectorAll("#studyRows tr").forEach(function(r){
      var cb = r.querySelector("input.donecheck");
      var id = (cb && (cb.dataset.id || (cb.getAttribute("onchange")||"").match(/toggleLecture\('([^']+)'/)?.[1])) || "";
      if(cb && id && !cb.dataset.id) cb.dataset.id = id;
      var item = id && (state.items||[]).find(function(i){ return i.id === id; });
      var prog = item ? Number(item.progress||0) : (cb && cb.checked ? 100 : 0);
      var dur = item ? Number(item.duration||0) : 0;
      r.dataset.progress = String(prog);
      r.dataset.duration = String(dur);
      r.dataset.id = id || "";

      var cells = r.querySelectorAll("td");
      if(cells.length >= 5){
        if(dur > 0){
          cells[4].textContent = fmtHours(dur);
          cells[4].title = (dur/3600).toFixed(2) + " hours";
        } else if(!cells[4].textContent || cells[4].textContent.trim() === "—" || cells[4].textContent.trim() === ""){
          cells[4].textContent = "—";
        }
        cells[4].classList.add("hours-cell");
      }
    });

    var ths = document.querySelectorAll(".table thead th");
    ths.forEach(function(th){
      if(/^duration$/i.test((th.textContent||"").trim())) th.textContent = "Hours";
    });
  }

  function visibleRows(){
    return Array.from(document.querySelectorAll("#studyRows tr")).filter(function(r){
      return r.style.display !== "none" && r.querySelector("input.donecheck");
    });
  }

  function updateTotals(){
    var rows = visibleRows();
    var totalSec = 0, pendingSec = 0, doneSec = 0, n = 0, nPend = 0, nDone = 0;
    rows.forEach(function(r){
      var dur = rowDurationSec(r);
      var prog = rowProgress(r);
      totalSec += dur;
      n++;
      if(prog >= 100){
        doneSec += dur;
        nDone++;
      } else {
        var left = dur * (1 - Math.min(100, Math.max(0, prog)) / 100);
        pendingSec += left;
        nPend++;
      }
    });

    var box = document.getElementById("studyHoursTotal");
    if(!box){
      var wrap = document.querySelector(".tablewrap") || document.querySelector("#content .card");
      if(!wrap) return;
      box = document.createElement("div");
      box.id = "studyHoursTotal";
      box.className = "card";
      box.style.cssText = "margin-top:10px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;font-size:14px";
      wrap.parentNode.insertBefore(box, wrap.nextSibling);
    }

    var subjectLabel = "";
    try{
      var sf = document.getElementById("sf");
      if(sf && sf.value && sf.value !== "ALL"){
        var sub = (state.subjects||[]).find(function(s){ return s.id === sf.value; });
        subjectLabel = (sub && (sub.code || sub.name)) || sf.value;
      } else {
        subjectLabel = "All subjects";
      }
    }catch(e){ subjectLabel = "All subjects"; }

    var main = "";
    if(statusFilter === "pending"){
      main = "<b>" + fmtHours(pendingSec) + "</b> left to watch · " + nPend + " pending";
    } else if(statusFilter === "done"){
      main = "<b>" + fmtHours(doneSec) + "</b> completed · " + nDone + " done";
    } else {
      main = "<b>" + fmtHours(totalSec) + "</b> total · " + n + " items";
      if(pendingSec > 0) main += " · <span style='opacity:.85'>" + fmtHours(pendingSec) + " pending</span>";
    }

    box.innerHTML =
      '<div style="flex:1;min-width:200px"><span class="muted" style="margin-right:8px">' + subjectLabel + "</span> " + main + "</div>" +
      '<div class="muted" style="font-size:12px">Hours = lecture duration from schedule</div>';
  }

  function applyRowFilters(){
    var qEl = document.getElementById("ss");
    var kEl = document.getElementById("sk");
    var q = (qEl && qEl.value || "").toLowerCase().replace(/[^a-z0-9]+/g,"");
    var k = kEl && kEl.value || "all";
    document.querySelectorAll("#studyRows tr").forEach(function(r){
      if(!r.querySelector("input.donecheck") && !(r.dataset.search||"")){
        return;
      }
      var search = (r.dataset.search||"");
      var okSearch = !q || search.indexOf(q) >= 0;
      var okKind = (k === "all" || r.dataset.kind === k);
      var prog = rowProgress(r);
      var okStatus = true;
      if(statusFilter === "pending") okStatus = prog < 100;
      if(statusFilter === "done") okStatus = prog >= 100;
      r.style.display = (okSearch && okKind && okStatus) ? "" : "none";
    });
    updateTotals();
  }

  window.setStudyStatusFilter = function(v){
    statusFilter = v || "all";
    document.querySelectorAll("[data-study-status]").forEach(function(b){
      b.classList.toggle("active", b.getAttribute("data-study-status") === statusFilter);
    });
    applyRowFilters();
  };

  window.filterStudyRows = function(){ applyRowFilters(); };

  var _study = window.study;
  window.study = function(){
    if(typeof _study === "function") _study();
    try{
      var filters = document.querySelector(".filters");
      if(!filters) return;
      if(!filters.querySelector("[data-study-status]")){
        var bar = document.createElement("div");
        bar.className = "chip-row";
        bar.style.cssText = "margin-top:8px;display:flex;gap:8px;flex-wrap:wrap";
        bar.innerHTML =
          '<button type="button" class="chip active" data-study-status="all" onclick="setStudyStatusFilter(\'all\')">All</button>'+
          '<button type="button" class="chip" data-study-status="pending" onclick="setStudyStatusFilter(\'pending\')">Pending</button>'+
          '<button type="button" class="chip" data-study-status="done" onclick="setStudyStatusFilter(\'done\')">Done</button>';
        filters.appendChild(bar);
      }
      enrichRows();
      var ss = document.getElementById("ss");
      var sk = document.getElementById("sk");
      if(ss) ss.oninput = applyRowFilters;
      if(sk) sk.onchange = applyRowFilters;
      statusFilter = "all";
      document.querySelectorAll("[data-study-status]").forEach(function(b){
        b.classList.toggle("active", b.getAttribute("data-study-status") === "all");
      });
      applyRowFilters();
    }catch(e){ console.warn("[study-pending]", e); }
  };

  var _toggle = window.toggleLecture;
  if(typeof _toggle === "function"){
    window.toggleLecture = function(id, done){
      _toggle.apply(this, arguments);
      try{
        setTimeout(function(){
          if(document.getElementById("studyRows")){
            enrichRows();
            applyRowFilters();
          }
        }, 50);
      }catch(e){}
    };
  }
})();
