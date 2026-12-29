/**
 * Load Final DT regular batch lecture schedule into the tracker.
 * Preserves any existing DT progress on re-load.
 */
(function(){
  var FLAG = "ca-final-dt-lectures-v1";
  var loading = false;

  function ensureDtSubject(){
    if(typeof state === "undefined" || !Array.isArray(state.subjects)) return;
    var dt = state.subjects.find(function(s){ return s.id === "DT"; });
    if(dt){
      dt.mode = "lecture";
      dt.desc = "Final DT regular batch \u00b7 " + (dt._dtCount || 185) + " lectures";
    }
  }

  function mergeDt(source){
    if(typeof state === "undefined" || !Array.isArray(source) || !source.length) return 0;
    ensureDtSubject();
    var old = (state.items || []).filter(function(i){ return i.subject === "DT" && i.kind === "lecture"; });
    var other = (state.items || []).filter(function(i){ return !(i.subject === "DT" && i.kind === "lecture"); });

    var merged = source.map(function(r, idx){
      var match = old.find(function(i){
        return String(i.no || "") === String(r.lectureNo || "");
      }) || old.find(function(i){
        return (i.title || "") === (r.title || "");
      });
      return {
        id: (match && match.id) || ("pre-DT-" + (r.lectureNo || idx)),
        subject: "DT",
        kind: "lecture",
        no: String(r.lectureNo || (idx + 1)),
        title: r.title || ("Lecture " + (r.lectureNo || idx + 1)),
        day: r.day || "",
        chapter: r.category || r.day || "",
        duration: Number(r.duration || 0),
        category: r.category || "",
        concepts: r.raw || "",
        progress: Number(match && match.progress || 0),
        questionPct: Number(match && match.questionPct || 0),
        notesPct: Number(match && match.notesPct || 0),
        completedAt: (match && match.completedAt) || "",
        plannedDate: (match && match.plannedDate) || "",
        dueDate: (match && match.dueDate) || "",
        rev: { r1: 0, r2: 0, r3: 0, ...(match && match.rev || {}) }
      };
    });

    state.items = other.concat(merged);
    var dtSub = state.subjects.find(function(s){ return s.id === "DT"; });
    if(dtSub){
      dtSub.mode = "lecture";
      dtSub.desc = "Final DT regular batch \u00b7 " + merged.length + " lectures \u00b7 ~265h";
      dtSub._dtCount = merged.length;
    }
    try{
      if(typeof save === "function") save();
    }catch(e){}
    return merged.length;
  }

  async function load(){
    if(loading) return;
    loading = true;
    try{
      var res = await fetch("data/dt.json");
      if(!res.ok) throw new Error("dt.json " + res.status);
      var data = await res.json();
      var n = mergeDt(data);
      try{ localStorage.setItem(FLAG, String(n)); }catch(e){}
      if(typeof render === "function") render();
      if(typeof toast === "function" && n){
        var prev = null;
        try{ prev = localStorage.getItem(FLAG + "-toast"); }catch(e){}
        if(prev !== String(n)){
          toast("DT lectures loaded \u00b7 " + n + " videos");
          try{ localStorage.setItem(FLAG + "-toast", String(n)); }catch(e){}
        }
      }
    }catch(e){
      console.warn("DT lecture load failed", e);
    } finally {
      loading = false;
    }
  }

  setTimeout(load, 600);
  setTimeout(load, 2000);
})();
