/* Harden study hours: dual-write backup + recover after refresh if main state loses logs */
(function(){
  var MAIN_KEY = "ca-final-study-tracker-v4";
  var LOG_KEY = "ca-final-study-log-backup-v1";
  var LOG_KEY_LEGACY = "ca-final-study-tracker-v3";

  function cloneLog(list){
    try{ return JSON.parse(JSON.stringify(Array.isArray(list) ? list : [])); }
    catch(e){ return []; }
  }

  function readBackup(){
    try{
      var raw = localStorage.getItem(LOG_KEY);
      if(!raw) return [];
      var o = JSON.parse(raw);
      if(Array.isArray(o)) return o;
      if(o && Array.isArray(o.studyLog)) return o.studyLog;
      return [];
    }catch(e){ return []; }
  }

  function writeBackup(list){
    try{
      localStorage.setItem(LOG_KEY, JSON.stringify({
        savedAt: Date.now(),
        studyLog: cloneLog(list)
      }));
      return true;
    }catch(e){
      try{
        var slim = cloneLog(list).slice(-200);
        localStorage.setItem(LOG_KEY, JSON.stringify({ savedAt: Date.now(), studyLog: slim }));
        return true;
      }catch(e2){
        return false;
      }
    }
  }

  function entryKey(x){
    if(!x) return "";
    if(x.id) return "id:"+x.id;
    if(x.key) return "key:"+x.key;
    return "f:"+[x.date||"", x.time||"", x.subject||"", x.title||"", x.hours||""].join("|");
  }

  function mergeLogs(primary, secondary){
    var map = {};
    var out = [];
    function add(list){
      (list || []).forEach(function(x){
        if(!x) return;
        var k = entryKey(x);
        if(!k || map[k]) return;
        map[k] = 1;
        out.push(x);
      });
    }
    add(primary);
    add(secondary);
    out.sort(function(a,b){
      return String(b.date||"").localeCompare(String(a.date||"")) || String(b.time||"").localeCompare(String(a.time||""));
    });
    return out;
  }

  function safeSaveMain(){
    if(typeof state === "undefined") return false;
    try{
      writeBackup(state.studyLog || []);
      localStorage.setItem(MAIN_KEY, JSON.stringify(state));
      return true;
    }catch(e){
      writeBackup(state.studyLog || []);
      if(typeof toast === "function"){
        toast("Hours saved in backup \u2014 full save failed (storage full?)");
      }
      return false;
    }
  }

  var _save = window.save;
  window.save = function(){
    var ok = safeSaveMain();
    if(!ok && typeof _save === "function"){
      try{ _save(); }catch(e){}
    }
    return ok;
  };
  try{ save = window.save; }catch(e){}

  function recoverLogs(){
    if(typeof state === "undefined") return;
    var backup = readBackup();
    var current = Array.isArray(state.studyLog) ? state.studyLog : [];
    if(!backup.length && !current.length){
      try{
        var raw = localStorage.getItem(MAIN_KEY) || localStorage.getItem(LOG_KEY_LEGACY) || localStorage.getItem("ca-final-study-tracker-v2");
        if(raw){
          var parsed = JSON.parse(raw);
          if(parsed && Array.isArray(parsed.studyLog) && parsed.studyLog.length){
            backup = parsed.studyLog;
          }
        }
      }catch(e){}
    }
    if(!backup.length) return;
    var merged = mergeLogs(current, backup);
    if(merged.length > current.length){
      state.studyLog = merged;
      writeBackup(merged);
      try{ localStorage.setItem(MAIN_KEY, JSON.stringify(state)); }catch(e){}
      if(typeof toast === "function"){
        toast("Restored "+(merged.length - current.length)+" hour log(s) from backup");
      }
    } else if(current.length){
      writeBackup(current);
    }
  }

  function patchLogger(){
    if(typeof window.logTimerHours !== "function") return;
    var _log = window.logTimerHours;
    window.logTimerHours = function(opts){
      var ok = _log.apply(this, arguments);
      try{
        writeBackup((state && state.studyLog) || []);
        if(ok) safeSaveMain();
      }catch(e){}
      return ok;
    };
  }

  function boot(){
    patchLogger();
    recoverLogs();
    if(typeof state !== "undefined" && state.studyLog) writeBackup(state.studyLog);
  }
  if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", function(){ setTimeout(boot, 0); });
  } else {
    setTimeout(boot, 0);
  }
  setTimeout(boot, 100);
  setTimeout(boot, 500);

  window.recoverStudyHours = function(){
    recoverLogs();
    if(typeof render === "function") render();
    if(typeof toast === "function") toast("Hours recovery checked");
  };
})();
