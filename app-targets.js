/* Settings: point to Targets tab for milestones (subject-wise only) */
(function(){
  const _settings = window.settings;
  window.settings = function(){
    if(typeof _settings === "function") _settings();
    const content = document.getElementById("content");
    if(!content || document.getElementById("targetsTabHint")) return;
    let block = '<div id="targetsTabHint" class="section"><div><h2>Milestones</h2><p>Lecture / R1 / R2 / R3 dates are set <b>per subject</b>.</p></div></div>';
    block += '<div class="card pad"><p class="muted" style="margin:0 0 12px">Open Targets to set deadlines for each paper. Global lecture/R dates are no longer used.</p>';
    block += '<button class="primary" onclick="setView(\'targets\')">Open Targets &amp; milestones</button></div>';
    content.insertAdjacentHTML("beforeend", block);
  };

  window.saveMilestoneTargets = function(){
    if(typeof toast === "function") toast("Use Targets tab for subject dates");
  };

  window.saveSubjectTargets = function(){
    if(!state.settings.subjectTargets) state.settings.subjectTargets = {};
    document.querySelectorAll("[data-sub][data-k]").forEach(el=>{
      const sid = el.dataset.sub, k = el.dataset.k;
      if(!state.settings.subjectTargets[sid]) state.settings.subjectTargets[sid] = {};
      state.settings.subjectTargets[sid][k] = el.value || "";
    });
    state.settings.lectureTarget = "";
    state.settings.r1Target = "";
    state.settings.r2Target = "";
    state.settings.r3Target = "";
    save();
    toast("Subject targets saved");
    render();
  };
})();
