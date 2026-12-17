/* Clean lecture titles + normalize durations once per load */
(function(){

  function cleanTitle(t){
    t = String(t || "").trim();
    if(!t) return t;
    t = t.replace(/_/g, " ");
    t = t.replace(/^(\d{1,3})\s+(\d{1,2}[a-z]?)\s+/i, "$1.$2 ");
    t = t.replace(/\s+/g, " ").trim();
    t = t.replace(/Posrtfolio/gi, "Portfolio");
    t = t.replace(/\bAdv Capital\b/gi, "Advanced Capital");
    t = t.replace(/\s*-\s*Copy$/i, "");
    return t;
  }

  function normalizeDuration(d){
    d = Number(d || 0);
    if(!d || d < 0) return 0;
    if(d >= 300) return Math.round(d);
    if(d >= 1 && d <= 180) return Math.round(d * 60);
    return Math.round(d);
  }

  function runClean(){
    if(!state || !Array.isArray(state.items)) return;
    var changed = 0;
    state.items.forEach(function(i){
      if(i.kind !== "lecture") return;
      var nt = cleanTitle(i.title);
      if(nt && nt !== i.title){ i.title = nt; changed++; }
      var nd = normalizeDuration(i.duration);
      if(nd !== Number(i.duration || 0)){ i.duration = nd; changed++; }
      if(!i.chapter && i.title){
        var m = i.title.match(/^\d+(?:\.\d+[a-z]?)?\s+(.+)$/i);
        if(m) i.chapter = m[1].slice(0, 80);
      }
    });
    if(changed){
      try{ save(); }catch(e){}
      console.log("[clean-lectures] updated", changed, "fields");
    }
  }

  function boot(){
    try{
      runClean();
      window.cleanLectureTitles = runClean;
    }catch(e){ console.error(e); }
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", function(){ setTimeout(boot, 0); });
  else setTimeout(boot, 0);

})();
