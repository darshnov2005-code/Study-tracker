/* Force subject-only milestone dates (no global lecture/R fallback) */
(function(){
  function wipeGlobalMilestoneDates(){
    if(!state || !state.settings) return;
    state.settings.lectureTarget = "";
    state.settings.r1Target = "";
    state.settings.r2Target = "";
    state.settings.r3Target = "";
  }
  wipeGlobalMilestoneDates();

  var _save = window.save;
  if(typeof _save === "function"){
    window.save = function(){
      wipeGlobalMilestoneDates();
      return _save.apply(this, arguments);
    };
    try{ save = window.save; }catch(e){}
  }
})();
