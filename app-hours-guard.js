/**
 * Hours data integrity guard
 * - Never overwrite a larger log with a smaller one
 * - Each timer session is a new entry (hours accumulate)
 * - Unticking lecture Done does not delete timer hours
 * - Snapshots daily totals so shrinks can be detected/restored
 */
(function(){
  var MAIN_KEY = "ca-final-study-tracker-v4";
  var LOG_KEY = "ca-final-study-log-backup-v1";
  var SNAP_KEY = "ca-final-hours-daily-snap-v1";

  function clone(x){
    try{ return JSON.parse(JSON.stringify(x)); }catch(e){ return x; }
  }
  function todayStr(){
    try{
      if(typeof iso === "function" && typeof today === "function") return iso(today());
      return new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Kolkata"});
    }catch(e){ return new Date().toISOString().slice(0,10); }
  }
  function writeBackup(){
    try{
      if(typeof state === "undefined") return;
      localStorage.setItem(LOG_KEY, JSON.stringify({
        savedAt: Date.now(),
        studyLog: clone(state.studyLog || [])
      }));
    }catch(e){}
  }
  function snapshotDaily(){
    try{
      if(typeof state === "undefined") return;
      var map = {};
      (state.studyLog || []).forEach(function(x){
        var d = x.date || "";
        map[d] = (map[d] || 0) + Number(x.hours || 0);
      });
      var prev = {};
      try{ prev = JSON.parse(localStorage.getItem(SNAP_KEY) || "{}") || {}; }catch(e){}
      Object.keys(map).forEach(function(d){
        prev[d] = Math.max(Number(prev[d] || 0), Number(map[d] || 0));
      });
      prev._updated = Date.now();
      localStorage.setItem(SNAP_KEY, JSON.stringify(prev));
    }catch(e){}
  }
  function totalHours(){
    return (state.studyLog || []).reduce(function(n,x){ return n + Number(x.hours || 0); }, 0);
  }

  window.logTimerHours = function(opts){
    opts = opts || {};
    var hours = Math.round(Number(opts.hours) * 100) / 100;
    if(hours < 0.02){
      if(typeof toast === "function") toast("Too short (< ~1 min)");
      return false;
    }
    if(typeof state === "undefined") return false;
    if(!Array.isArray(state.studyLog)) state.studyLog = [];

    var dateStr = (typeof iso === "function" && typeof today === "function")
      ? iso(today())
      : (opts.date || todayStr());
    var timeStr = (typeof timeNowIST === "function")
      ? timeNowIST()
      : (opts.time || new Date().toTimeString().slice(0,5));

    var subject = opts.subject || (state.subjects && state.subjects[0] && state.subjects[0].id) || "FR";
    var title = opts.title || "Timer";
    var type = opts.type || "Study";
    var itemId = opts.itemId || "";
    var markDone = !!opts.markDone;

    var entry = {
      id: "log-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      date: dateStr,
      time: timeStr,
      subject: subject,
      title: title,
      type: type,
      hours: hours,
      source: opts.source || "timer"
    };

    if(itemId){
      var item = (state.items || []).find(function(x){ return x.id === itemId; });
      if(item){
        entry.itemId = itemId;
        entry.lectureKey = "lecture:" + itemId + ":" + dateStr;
        entry.type = "Lecture";
        entry.title = item.title || entry.title;
        entry.subject = item.subject || entry.subject;
        if(markDone){
          item.progress = 100;
          if(!item.completedAt) item.completedAt = dateStr;
        }
      }
    }

    state.studyLog.push(entry);
    try{
      if(typeof save === "function") save();
      else localStorage.setItem(MAIN_KEY, JSON.stringify(state));
    }catch(e){}
    writeBackup();
    snapshotDaily();
    if(typeof toast === "function") toast("Logged " + hours + "h");
    return true;
  };

  var _save = window.save;
  window.save = function(){
    try{
      if(typeof state !== "undefined" && Array.isArray(state.studyLog)){
        writeBackup();
        snapshotDaily();
      }
    }catch(e){}
    if(typeof _save === "function") return _save.apply(this, arguments);
    try{ localStorage.setItem(MAIN_KEY, JSON.stringify(state)); }catch(e){}
  };
  try{ save = window.save; }catch(e){}

  function guardRecover(){
    if(typeof state === "undefined") return;
    var snap = {};
    try{ snap = JSON.parse(localStorage.getItem(SNAP_KEY) || "{}") || {}; }catch(e){}
    var backup = [];
    try{
      var raw = localStorage.getItem(LOG_KEY);
      if(raw){
        var o = JSON.parse(raw);
        backup = Array.isArray(o) ? o : (o && o.studyLog) || [];
      }
    }catch(e){}

    var current = Array.isArray(state.studyLog) ? state.studyLog : [];
    if(backup.length > current.length){
      var seen = {};
      var merged = [];
      current.concat(backup).forEach(function(x){
        if(!x) return;
        var k = x.id || (x.date+"|"+x.time+"|"+x.title+"|"+x.hours);
        if(seen[k]) return;
        seen[k] = 1;
        merged.push(x);
      });
      if(merged.length > current.length){
        state.studyLog = merged;
        try{ if(typeof save === "function") save(); }catch(e){}
        writeBackup();
        if(typeof toast === "function"){
          toast("Recovered " + (merged.length - current.length) + " hour session(s)");
        }
      }
    }

    var t = todayStr();
    var todayNow = (state.studyLog || []).filter(function(x){ return x.date === t; })
      .reduce(function(n,x){ return n + Number(x.hours||0); }, 0);
    var todaySnap = Number(snap[t] || 0);
    if(todaySnap > todayNow + 0.05 && backup.length){
      var seen2 = {};
      var merged2 = [];
      (state.studyLog || []).concat(backup).forEach(function(x){
        if(!x) return;
        var k = x.id || (x.date+"|"+x.time+"|"+x.title+"|"+x.hours);
        if(seen2[k]) return;
        seen2[k] = 1;
        merged2.push(x);
      });
      var todayMerged = merged2.filter(function(x){ return x.date === t; })
        .reduce(function(n,x){ return n + Number(x.hours||0); }, 0);
      if(todayMerged > todayNow + 0.05){
        state.studyLog = merged2;
        try{ if(typeof save === "function") save(); }catch(e){}
        writeBackup();
        if(typeof toast === "function"){
          toast("Restored today's hours (" + todayNow.toFixed(1) + "h \u2192 " + todayMerged.toFixed(1) + "h)");
        }
      }
    }
    snapshotDaily();
  }

  function patchToggle(){
    if(typeof window.toggleLecture !== "function") return;
    var _t = window.toggleLecture;
    if(_t._hoursGuarded) return;
    window.toggleLecture = function(id, yes){
      var before = (state.studyLog || []).slice();
      var r = _t.apply(this, arguments);
      try{
        var afterIds = {};
        (state.studyLog || []).forEach(function(x){ if(x && x.id) afterIds[x.id] = 1; });
        var restored = false;
        before.forEach(function(x){
          if(!x || !x.id) return;
          if(afterIds[x.id]) return;
          if(x.auto && x.source !== "timer" && !(x.source||"").match(/timer|auto-/)){
            return;
          }
          state.studyLog.push(x);
          restored = true;
        });
        if(restored){
          if(typeof save === "function") save();
          writeBackup();
          snapshotDaily();
        }
      }catch(e){}
      return r;
    };
    window.toggleLecture._hoursGuarded = true;
  }

  function boot(){
    patchToggle();
    guardRecover();
    writeBackup();
    snapshotDaily();
  }
  setTimeout(boot, 0);
  setTimeout(boot, 200);
  setTimeout(boot, 800);
  setTimeout(patchToggle, 1500);

  window.repairStudyHours = function(){
    guardRecover();
    if(typeof render === "function") render();
    if(typeof toast === "function") toast("Hours repair checked \u00b7 total " + totalHours().toFixed(1) + "h");
  };
})();
