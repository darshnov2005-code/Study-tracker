/* Hours/day needed + catch-up banner for lecture-finish target */
(function(){

  function remainingLectureSeconds(){
    var list = typeof lectureItems === "function" ? lectureItems() : [];
    var sec = 0;
    list.forEach(function(i){
      var p = Math.max(0, Math.min(100, Number(i.progress || 0)));
      var d = Number(i.duration || 0);
      if(d > 0) sec += d * (1 - p / 100);
      else if(p < 100) sec += 45 * 60;
    });
    return sec;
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
    var target = (state.settings && state.settings.lectureTarget) || "";
    var remSec = remainingLectureSeconds();
    var remH = remSec / 3600;
    var daysLeft = daysBetween(today(), target);
    var daily = Number(state.settings.dailyHours || 6);
    var need = null;
    if(daysLeft != null && daysLeft > 0) need = remH / daysLeft;
    else if(daysLeft != null && daysLeft <= 0 && remH > 0.05) need = Infinity;

    var behind = false;
    var reason = "";
    if(!target){
      behind = false;
      reason = "Set lecture finish date in Settings";
    } else if(daysLeft != null && daysLeft <= 0 && remH > 0.05){
      behind = true;
      reason = "Past lecture-finish date · " + remH.toFixed(1) + "h left";
    } else if(need != null && isFinite(need) && need > daily + 0.05){
      behind = true;
      reason = "Need " + need.toFixed(1) + "h/day · target " + daily + "h/day";
    } else if(remH <= 0.05){
      behind = false;
      reason = "Lectures complete (or no duration data)";
    } else {
      behind = false;
      reason = "On track for lecture finish";
    }

    return {
      remainingHours: remH,
      daysLeft: daysLeft,
      hoursPerDay: need,
      dailyTarget: daily,
      lectureTarget: target,
      behind: behind,
      reason: reason
    };
  };

  function paceBannerHtml(pace){
    if(!pace.lectureTarget){
      return '<div class="pace-banner pace-warn">' +
        '<div><b>Set a lecture finish date</b><p class="muted" style="margin:4px 0 0">Settings → target dates. Then you will see hours/day needed.</p></div>' +
        '<button class="ghost" onclick="setView(\'settings\')">Settings</button></div>';
    }
    var needLabel = pace.hoursPerDay == null ? "—" :
      (!isFinite(pace.hoursPerDay) ? "Overdue" : pace.hoursPerDay.toFixed(1) + "h/day");
    var daysLabel = pace.daysLeft == null ? "—" :
      (pace.daysLeft < 0 ? Math.abs(pace.daysLeft) + "d overdue" : pace.daysLeft + "d left");
    var cls = pace.behind ? "pace-behind" : "pace-ok";
    var html = '<div class="pace-banner ' + cls + '">';
    html += '<div class="pace-nums">';
    html += '<div><span>Left</span><b>' + pace.remainingHours.toFixed(1) + 'h</b></div>';
    html += '<div><span>Finish by</span><b>' + daysLabel + '</b></div>';
    html += '<div><span>Need</span><b>' + needLabel + '</b></div>';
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
    if(document.getElementById("paceBanner")) return;
    var pace = lecturePace();
    var wrap = document.createElement("div");
    wrap.id = "paceBanner";
    wrap.innerHTML = paceBannerHtml(pace);
    var hero = content.querySelector(".simple-hero");
    if(hero && hero.nextSibling){
      hero.parentNode.insertBefore(wrap.firstChild, hero.nextSibling);
    } else {
      content.insertAdjacentHTML("afterbegin", paceBannerHtml(pace));
    }
  };

})();
