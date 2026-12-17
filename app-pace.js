/* Pace from subject-wise lecture finish dates */
(function(){

  function remainingForSubject(sid){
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

  function daysBetween(fromDate, toIso){
    if(!toIso) return null;
    var a = new Date(fromDate);
    a.setHours(0,0,0,0);
    var b = new Date(toIso + "T00:00:00");
    if(isNaN(b.getTime())) return null;
    return Math.ceil((b - a) / 86400000);
  }

  window.lecturePace = function(){
    var daily = Number(state.settings.dailyHours || 6);
    var stMap = state.settings.subjectTargets || {};
    var totalRem = 0;
    var worstNeed = 0;
    var anyTarget = false;
    var anyBehind = false;
    var reasons = [];
    var subjectsWithWork = 0;

    (state.subjects || []).forEach(function(sub){
      var rem = remainingForSubject(sub.id);
      totalRem += rem;
      if(rem < 0.05) return;
      subjectsWithWork++;
      var st = stMap[sub.id] || {};
      var target = st.lectureTarget || "";
      if(!target) return;
      anyTarget = true;
      var daysLeft = daysBetween(today(), target);
      var need = null;
      if(daysLeft != null && daysLeft > 0) need = rem / daysLeft;
      else if(daysLeft != null && daysLeft <= 0) need = Infinity;

      if(need != null && isFinite(need) && need > worstNeed) worstNeed = need;
      if(need === Infinity){
        anyBehind = true;
        reasons.push((sub.code || sub.id) + " past lecture date");
      } else if(need != null && need > daily + 0.05){
        anyBehind = true;
        reasons.push((sub.code || sub.id) + " needs " + need.toFixed(1) + "h/day");
        if(need > worstNeed) worstNeed = need;
      }
    });

    var hoursPerDay = null;
    if(anyTarget && worstNeed > 0) hoursPerDay = worstNeed;
    else if(anyTarget && anyBehind) hoursPerDay = Infinity;

    var sumNeed = 0;
    var nActive = 0;
    (state.subjects || []).forEach(function(sub){
      var rem = remainingForSubject(sub.id);
      if(rem < 0.05) return;
      var st = stMap[sub.id] || {};
      if(!st.lectureTarget) return;
      var daysLeft = daysBetween(today(), st.lectureTarget);
      if(daysLeft != null && daysLeft > 0){ sumNeed += rem / daysLeft; nActive++; }
    });
    if(nActive > 1 && sumNeed > daily + 0.05){
      anyBehind = true;
      if(sumNeed > (hoursPerDay || 0) && isFinite(sumNeed)) hoursPerDay = sumNeed;
      reasons.push("Combined subject pace " + sumNeed.toFixed(1) + "h/day > capacity");
    }

    var reason = "";
    var behind = anyBehind;
    if(subjectsWithWork === 0){
      reason = "Lectures complete (or no duration data)";
      behind = false;
    } else if(!anyTarget){
      reason = "Set lecture finish dates per subject in Targets";
      behind = false;
    } else if(behind){
      reason = reasons.slice(0, 2).join(" · ");
    } else {
      reason = "On track vs subject deadlines";
    }

    return {
      remainingHours: totalRem,
      daysLeft: null,
      hoursPerDay: hoursPerDay,
      dailyTarget: daily,
      lectureTarget: anyTarget ? "subject" : "",
      behind: behind,
      reason: reason
    };
  };

  function paceBannerHtml(pace){
    if(!pace.lectureTarget){
      return '<div class="pace-banner pace-warn">' +
        '<div><b>Set subject lecture finish dates</b><p class="muted" style="margin:4px 0 0">Targets → each paper’s “Lectures finish by”. Then you’ll see hours/day needed.</p></div>' +
        '<button class="ghost" onclick="setView(\'targets\')">Targets</button></div>';
    }
    var needLabel = pace.hoursPerDay == null ? "—" :
      (!isFinite(pace.hoursPerDay) ? "Overdue" : pace.hoursPerDay.toFixed(1) + "h/day");
    var cls = pace.behind ? "pace-behind" : "pace-ok";
    var html = '<div class="pace-banner ' + cls + '">';
    html += '<div class="pace-nums">';
    html += '<div><span>Left</span><b>' + pace.remainingHours.toFixed(1) + 'h</b></div>';
    html += '<div><span>Need</span><b>' + needLabel + '</b></div>';
    html += '<div><span>Capacity</span><b>' + (pace.dailyTarget || 6) + 'h/day</b></div>';
    html += '</div>';
    html += '<div class="pace-msg"><b>' + (pace.behind ? "Catch up" : "On track") + '</b>';
    html += '<p class="muted" style="margin:4px 0 0">' + esc(pace.reason) + '</p></div>';
    if(pace.behind){
      html += '<button class="primary" onclick="setView(\'timer\')">Start timer</button>';
    }
    html += '</div>';
    return html;
  }

  var _dash = window.dashboard;
  window.dashboard = function(){
    if(typeof _dash === "function") _dash();
    var content = document.getElementById("content");
    if(!content) return;
    if(document.querySelector(".pace-banner")) return;
    var pace = lecturePace();
    var wrap = document.createElement("div");
    wrap.innerHTML = paceBannerHtml(pace);
    var hero = content.querySelector(".simple-hero");
    if(hero && hero.nextSibling){
      hero.parentNode.insertBefore(wrap.firstChild, hero.nextSibling);
    } else {
      content.insertAdjacentHTML("afterbegin", paceBannerHtml(pace));
    }
  };

})();
