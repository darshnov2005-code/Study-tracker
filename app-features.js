/* Features: SM-2 revisions, subject-wise milestones, reset subject, color bars, study columns */
/* subjectTargets: per-subject only (no global lecture/R fallback) */
(function(){
  function subjectTargets(sid){
    const st = (state.settings.subjectTargets||{})[sid] || {};
    return {
      lectureTarget: st.lectureTarget || "",
      r1Target: st.r1Target || "",
      r2Target: st.r2Target || "",
      r3Target: st.r3Target || ""
    };
  }
  window.__subjectTargets = subjectTargets;
})();
