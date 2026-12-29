/** Study filters: Pending / Done */
(function(){
  var statusFilter = "all";

  function rowProgress(r){
    var cb = r.querySelector("input.donecheck");
    if(cb) return cb.checked ? 100 : Number(r.dataset.progress||0);
    var t = r.textContent||"";
    var m = t.match(/(\d{1,3})%/);
    return m ? Number(m[1]) : Number(r.dataset.progress||0);
  }

  function applyRowFilters(){
    var qEl = document.getElementById("ss");
    var kEl = document.getElementById("sk");
    var q = (qEl && qEl.value || "").toLowerCase().replace(/[^a-z0-9]+/g,"");
    var k = kEl && kEl.value || "all";
    document.querySelectorAll("#studyRows tr").forEach(function(r){
      var search = (r.dataset.search||"");
      var okSearch = !q || search.indexOf(q)>=0;
      var okKind = (k==="all" || r.dataset.kind===k);
      var prog = rowProgress(r);
      var okStatus = true;
      if(statusFilter==="pending") okStatus = prog < 100;
      if(statusFilter==="done") okStatus = prog >= 100;
      r.style.display = (okSearch && okKind && okStatus) ? "" : "none";
    });
  }

  window.setStudyStatusFilter = function(v){
    statusFilter = v || "all";
    document.querySelectorAll("[data-study-status]").forEach(function(b){
      b.classList.toggle("active", b.getAttribute("data-study-status")===statusFilter);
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
      document.querySelectorAll("#studyRows tr").forEach(function(r){
        var cb = r.querySelector("input.donecheck");
        var id = cb && cb.dataset.id;
        var item = id && (state.items||[]).find(function(i){ return i.id===id; });
        r.dataset.progress = String(item ? Number(item.progress||0) : (cb && cb.checked ? 100 : 0));
      });
      var ss = document.getElementById("ss");
      var sk = document.getElementById("sk");
      if(ss) ss.oninput = applyRowFilters;
      if(sk) sk.onchange = applyRowFilters;
      statusFilter = "all";
      applyRowFilters();
    }catch(e){ console.warn(e); }
  };
})();
