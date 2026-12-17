/* Dedicated Targets tab — milestones, exam, daily hours, pace (not buried in Settings) */
(function(){

  function daysLeft(isoDate){
    if(!isoDate) return null;
    var a = new Date(today());
    a.setHours(0,0,0,0);
    var b = new Date(isoDate + "T00:00:00");
    if(isNaN(b.getTime())) return null;
    return Math.ceil((b - a) / 86400000);
  }

  function milestoneRow(label, dateVal, progressPct){
    var d = daysLeft(dateVal);
    var daysTxt = !dateVal ? "Not set" : (d == null ? "—" : (d < 0 ? Math.abs(d) + "d overdue" : d + "d left"));
    var p = Math.max(0, Math.min(100, Number(progressPct) || 0));
    var barCls = p >= 80 ? "high" : (p >= 40 ? "mid" : "low");
    return '<div class="item milestone-row" style="flex-wrap:wrap">' +
      '<div style="flex:1;min-width:140px"><b>' + esc(label) + '</b>' +
      '<small>' + (dateVal ? esc(fmtDate(dateVal)) : "No date") + " · " + daysTxt + '</small></div>' +
      '<div style="min-width:120px;flex:1"><div class="progress"><i class="' + barCls + '" style="width:' + p + '%"></i></div>' +
      '<small style="font-size:11px">' + p + '%</small></div></div>';
  }

  function lectureProgressPct(){
    var ls = typeof lectureItems === "function" ? lectureItems() : [];
    return typeof pct === "function" ? pct(ls) : 0;
  }

  function revisionProgress(key){
    var ls = typeof lectureItems === "function" ? lectureItems() : [];
    if(!ls.length) return 0;
    var n = 0;
    ls.forEach(function(i){
      var r = i.rev || {};
      if(Number(r[key] || 0) > 0 || r[key] === true) n++;
    });
    return Math.round(n / ls.length * 100);
  }

  window.targetsView = function(){
    var s = state.settings || {};
    var pace = typeof lecturePace === "function" ? lecturePace() : null;

    var html = '<div class="section"><div><h2>Targets &amp; milestones</h2>';
    html += '<p>Exam, lecture finish, revisions — used by Home pace and catch-up.</p></div></div>';

    if(pace){
      html += '<div class="grid stats">';
      html += '<div class="stat"><small>Lecture hours left</small><b>' + pace.remainingHours.toFixed(1) + 'h</b><span class="muted">Incomplete lectures</span></div>';
      var need = pace.hoursPerDay == null ? "—" : (!isFinite(pace.hoursPerDay) ? "Overdue" : pace.hoursPerDay.toFixed(1) + "h");
      html += '<div class="stat"><small>Need / day</small><b>' + need + '</b><span class="muted">To hit lecture finish</span></div>';
      html += '<div class="stat"><small>Daily target</small><b>' + (pace.dailyTarget || 6) + 'h</b><span class="muted">Your plan</span></div>';
      html += '<div class="stat"><small>Status</small><b>' + (pace.behind ? "Catch up" : "On track") + '</b><span class="muted">' + esc(pace.reason) + '</span></div>';
      html += '</div>';
    }

    html += '<div class="section"><div><h2>Global dates</h2><p>One set of dates for the attempt.</p></div></div>';
    html += '<div class="card pad"><div class="mapping">';
    html += '<div class="field"><label>Exam date</label><input class="input" type="date" id="tg-examDate" value="' + esc(s.examDate || "") + '"></div>';
    html += '<div class="field"><label>Attempt label</label><input class="input" type="text" id="tg-attempt" value="' + esc(s.attempt || "") + '" placeholder="November 2027"></div>';
    html += '<div class="field"><label>Lectures finish by</label><input class="input" type="date" id="tg-lectureTarget" value="' + esc(s.lectureTarget || "") + '"></div>';
    html += '<div class="field"><label>Daily study hours</label><input class="input" type="number" min="1" max="16" step="0.5" id="tg-dailyHours" value="' + esc(String(s.dailyHours != null ? s.dailyHours : 6)) + '"></div>';
    html += '<div class="field"><label>R1 complete by</label><input class="input" type="date" id="tg-r1Target" value="' + esc(s.r1Target || "") + '"></div>';
    html += '<div class="field"><label>R2 complete by</label><input class="input" type="date" id="tg-r2Target" value="' + esc(s.r2Target || "") + '"></div>';
    html += '<div class="field"><label>R3 complete by</label><input class="input" type="date" id="tg-r3Target" value="' + esc(s.r3Target || "") + '"></div>';
    html += '<div class="field"><label>Min hours for streak day</label><input class="input" type="number" min="0.25" max="12" step="0.25" id="tg-streakMin" value="' + esc(String(s.streakMinHours != null ? s.streakMinHours : 1)) + '"></div>';
    html += '</div>';
    html += '<div class="actions"><button class="primary" onclick="saveTargetsPage()">Save targets</button></div></div>';

    html += '<div class="section"><div><h2>Progress vs milestones</h2><p>Based on current tracker data.</p></div></div>';
    html += '<div class="card pad list">';
    html += milestoneRow("Lectures", s.lectureTarget, lectureProgressPct());
    html += milestoneRow("R1", s.r1Target, revisionProgress("r1"));
    html += milestoneRow("R2", s.r2Target, revisionProgress("r2"));
    html += milestoneRow("R3", s.r3Target, revisionProgress("r3"));
    html += milestoneRow("Exam", s.examDate, 0);
    html += '</div>';

    html += '<div class="section"><div><h2>Per-subject dates</h2><p>Optional overrides. Blank = use global.</p></div></div>';
    html += '<div class="card pad">';
    (state.subjects || []).forEach(function(sub){
      var st = (s.subjectTargets || {})[sub.id] || {};
      html += '<div style="border-bottom:1px solid var(--line);padding:12px 0">';
      html += '<b>' + esc(sub.code) + ' — ' + esc(sub.name) + '</b>';
      html += '<div class="mapping" style="margin-top:8px">';
      html += '<div class="field"><label>Lectures</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="lectureTarget" value="' + esc(st.lectureTarget || "") + '"></div>';
      html += '<div class="field"><label>R1</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="r1Target" value="' + esc(st.r1Target || "") + '"></div>';
      html += '<div class="field"><label>R2</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="r2Target" value="' + esc(st.r2Target || "") + '"></div>';
      html += '<div class="field"><label>R3</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="r3Target" value="' + esc(st.r3Target || "") + '"></div>';
      html += '</div></div>';
    });
    html += '<div class="actions"><button class="primary" onclick="saveSubjectTargets();render()">Save per-subject dates</button></div></div>';

    document.getElementById("content").innerHTML = html;
  };

  window.saveTargetsPage = function(){
    var s = state.settings;
    var exam = document.getElementById("tg-examDate");
    var attempt = document.getElementById("tg-attempt");
    var lec = document.getElementById("tg-lectureTarget");
    var daily = document.getElementById("tg-dailyHours");
    var r1 = document.getElementById("tg-r1Target");
    var r2 = document.getElementById("tg-r2Target");
    var r3 = document.getElementById("tg-r3Target");
    var streak = document.getElementById("tg-streakMin");
    if(exam) s.examDate = exam.value || "";
    if(attempt) s.attempt = attempt.value.trim() || s.attempt;
    if(lec) s.lectureTarget = lec.value || "";
    if(daily) s.dailyHours = Number(daily.value) || 6;
    if(r1) s.r1Target = r1.value || "";
    if(r2) s.r2Target = r2.value || "";
    if(r3) s.r3Target = r3.value || "";
    if(streak) s.streakMinHours = Number(streak.value) || 1;
    save();
    toast("Targets saved");
    render();
  };

  var _render = window.render;
  window.render = function(){
    if(view === "targets"){
      var title = document.getElementById("title");
      if(title) title.textContent = "Targets";
      document.querySelectorAll(".nav").forEach(function(b){
        b.classList.toggle("active", b.dataset.view === "targets");
      });
      try { targetsView(); } catch(e){
        console.error(e);
        document.getElementById("content").innerHTML = '<div class="card pad"><h2>Targets error</h2><p class="muted">' + esc(e.message) + '</p></div>';
      }
      return;
    }
    if(typeof _render === "function") _render();
  };

})();
