/* Targets tab — subject-wise milestones only (no global lecture/R dates) */
(function(){

  function daysLeft(isoDate){
    if(!isoDate) return null;
    var a = new Date(today());
    a.setHours(0,0,0,0);
    var b = new Date(isoDate + "T00:00:00");
    if(isNaN(b.getTime())) return null;
    return Math.ceil((b - a) / 86400000);
  }

  function subjectLecPct(sid){
    var ls = (typeof lectureItems === "function" ? lectureItems() : []).filter(function(i){ return i.subject === sid; });
    return typeof pct === "function" ? pct(ls) : 0;
  }

  function subjectRevPct(sid, key){
    var ls = (typeof lectureItems === "function" ? lectureItems() : []).filter(function(i){ return i.subject === sid; });
    if(!ls.length) return 0;
    var n = 0;
    ls.forEach(function(i){
      var r = i.rev || {};
      if(Number(r[key] || 0) > 0 || r[key] === true) n++;
    });
    return Math.round(n / ls.length * 100);
  }

  function subjectRemainingHours(sid){
    var list = (typeof lectureItems === "function" ? lectureItems() : []).filter(function(i){ return i.subject === sid; });
    var sec = 0;
    list.forEach(function(i){
      var p = Math.max(0, Math.min(100, Number(i.progress || 0)));
      var d = Number(i.duration || 0);
      if(d > 0) sec += d * (1 - p / 100);
      else if(p < 100) sec += 45 * 60;
    });
    return sec / 3600;
  }

  window.targetsView = function(){
    var s = state.settings || {};
    if(!s.subjectTargets) s.subjectTargets = {};

    var html = "";
    html += '<div class="section"><div><h2>Targets &amp; milestones</h2>';
    html += '<p>Set dates <b>per subject</b> — each paper has its own lecture / R1 / R2 / R3 plan.</p></div></div>';

    html += '<div class="card pad" style="margin-bottom:16px"><div class="mapping">';
    html += '<div class="field"><label>Exam date</label><input class="input" type="date" id="tg-examDate" value="' + esc(s.examDate || "") + '"></div>';
    html += '<div class="field"><label>Attempt</label><input class="input" type="text" id="tg-attempt" value="' + esc(s.attempt || "") + '" placeholder="November 2027"></div>';
    html += '<div class="field"><label>Daily study hours (capacity)</label><input class="input" type="number" min="1" max="16" step="0.5" id="tg-dailyHours" value="' + esc(String(s.dailyHours != null ? s.dailyHours : 6)) + '"></div>';
    html += '<div class="field"><label>Min hours for streak day</label><input class="input" type="number" min="0.25" max="12" step="0.25" id="tg-streakMin" value="' + esc(String(s.streakMinHours != null ? s.streakMinHours : 1)) + '"></div>';
    html += '</div><div class="actions"><button class="primary" onclick="saveTargetsBasics()">Save plan basics</button></div>';
    html += '<p class="muted" style="margin-top:8px;font-size:12px">Exam is one date for the attempt. Daily hours is your capacity for catch-up math. Deadlines are per subject below.</p></div>';

    if(typeof lecturePace === "function"){
      var pace = lecturePace();
      html += '<div class="grid stats" style="margin-bottom:8px">';
      html += '<div class="stat"><small>Lecture hours left</small><b>' + pace.remainingHours.toFixed(1) + 'h</b><span class="muted">All subjects</span></div>';
      var need = pace.hoursPerDay == null ? "—" : (!isFinite(pace.hoursPerDay) ? "Overdue" : pace.hoursPerDay.toFixed(1) + "h");
      html += '<div class="stat"><small>Need / day</small><b>' + need + '</b><span class="muted">From subject deadlines</span></div>';
      html += '<div class="stat"><small>Your capacity</small><b>' + (pace.dailyTarget || 6) + 'h</b><span class="muted">Daily hours</span></div>';
      html += '<div class="stat"><small>Status</small><b>' + (pace.behind ? "Catch up" : "On track") + '</b><span class="muted">' + esc(pace.reason) + '</span></div>';
      html += '</div>';
    }

    html += '<div class="section"><div><h2>Per subject</h2><p>Lectures finish + R1 / R2 / R3 for each paper.</p></div>';
    html += '<button class="primary" onclick="saveAllSubjectTargets()">Save all subject dates</button></div>';

    (state.subjects || []).forEach(function(sub){
      var st = s.subjectTargets[sub.id] || {};
      var rem = subjectRemainingHours(sub.id);
      var lecP = subjectLecPct(sub.id);
      var dl = daysLeft(st.lectureTarget);
      var needSub = null;
      if(st.lectureTarget && dl != null && dl > 0 && rem > 0.05) needSub = rem / dl;
      else if(st.lectureTarget && dl != null && dl <= 0 && rem > 0.05) needSub = Infinity;

      html += '<div class="card pad" style="margin-bottom:12px">';
      html += '<div class="row" style="margin-bottom:10px"><div><span class="code">' + esc(sub.code) + '</span> <b>' + esc(sub.name) + '</b>';
      html += '<div class="muted" style="font-size:12px;margin-top:4px">Lectures ' + lecP + '% · ' + rem.toFixed(1) + 'h left';
      if(needSub != null){
        html += needSub === Infinity ? " · <span class=\"tag due\">overdue</span>" : " · need " + needSub.toFixed(1) + "h/day";
      } else if(!st.lectureTarget){
        html += " · set lecture finish date";
      }
      html += '</div></div></div>';

      html += '<div class="mapping">';
      html += '<div class="field"><label>Lectures finish by</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="lectureTarget" value="' + esc(st.lectureTarget || "") + '"></div>';
      html += '<div class="field"><label>R1 by</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="r1Target" value="' + esc(st.r1Target || "") + '"></div>';
      html += '<div class="field"><label>R2 by</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="r2Target" value="' + esc(st.r2Target || "") + '"></div>';
      html += '<div class="field"><label>R3 by</label><input class="input" type="date" data-sub="' + sub.id + '" data-k="r3Target" value="' + esc(st.r3Target || "") + '"></div>';
      html += '</div>';

      html += '<div class="list" style="margin-top:12px">';
      [["Lectures", st.lectureTarget, lecP], ["R1", st.r1Target, subjectRevPct(sub.id,"r1")], ["R2", st.r2Target, subjectRevPct(sub.id,"r2")], ["R3", st.r3Target, subjectRevPct(sub.id,"r3")]].forEach(function(row){
        var d = daysLeft(row[1]);
        var daysTxt = !row[1] ? "not set" : (d < 0 ? Math.abs(d) + "d overdue" : d + "d left");
        var p = row[2];
        var barCls = p >= 80 ? "high" : (p >= 40 ? "mid" : "low");
        html += '<div class="item" style="padding:8px 10px"><div style="flex:1"><b style="font-size:12px">' + row[0] + '</b><small>' + daysTxt + '</small></div>';
        html += '<div style="width:100px"><div class="progress"><i class="' + barCls + '" style="width:' + p + '%"></i></div></div><b style="font-size:12px">' + p + '%</b></div>';
      });
      html += '</div></div>';
    });

    document.getElementById("content").innerHTML = html;
  };

  window.saveTargetsBasics = function(){
    var s = state.settings;
    var exam = document.getElementById("tg-examDate");
    var attempt = document.getElementById("tg-attempt");
    var daily = document.getElementById("tg-dailyHours");
    var streak = document.getElementById("tg-streakMin");
    if(exam) s.examDate = exam.value || "";
    if(attempt) s.attempt = attempt.value.trim() || s.attempt;
    if(daily) s.dailyHours = Number(daily.value) || 6;
    if(streak) s.streakMinHours = Number(streak.value) || 1;
    s.lectureTarget = "";
    s.r1Target = "";
    s.r2Target = "";
    s.r3Target = "";
    save();
    toast("Plan basics saved");
    render();
  };

  window.saveAllSubjectTargets = function(){
    if(!state.settings.subjectTargets) state.settings.subjectTargets = {};
    document.querySelectorAll("[data-sub][data-k]").forEach(function(el){
      var sid = el.dataset.sub, k = el.dataset.k;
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

  window.saveTargetsPage = window.saveTargetsBasics;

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
