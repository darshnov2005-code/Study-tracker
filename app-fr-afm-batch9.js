/**
 * Replace FR & AFM with Batch 9 TOC from data/fr-b9.txt and data/afm-b9.txt
 */
(function(){
  var FLAG = "ca-final-fr-afm-b9-v3";
  function parse(raw, subject){
    return String(raw||"").split("\n").filter(Boolean).map(function(line, idx){
      var p = line.split("|");
      return {
        subject: subject,
        day: "Day " + p[0],
        lectureNo: p[0],
        title: p[1],
        duration: Number(p[2]||0),
        category: p[3]||"",
        raw: p[3]||""
      };
    });
  }
  function mergeSubject(source, subject){
    if(typeof state === "undefined" || !source.length) return 0;
    var old = (state.items||[]).filter(function(i){ return i.subject===subject && i.kind==="lecture"; });
    var other = (state.items||[]).filter(function(i){ return !(i.subject===subject && i.kind==="lecture"); });
    function norm(t){ return String(t||"").toLowerCase().replace(/[^a-z0-9]/g,""); }
    var merged = source.map(function(r, idx){
      var match = old.find(function(i){ return norm(i.title)===norm(r.title); })
        || old.find(function(i){ return String(i.no||"")===String(r.lectureNo); });
      return {
        id: (match && match.id) || ("pre-"+subject+"-"+r.lectureNo+"-"+idx),
        subject: subject,
        kind: "lecture",
        no: String(r.lectureNo),
        title: r.title,
        day: r.day||"",
        chapter: r.category||r.day||"",
        duration: Number(r.duration||0),
        category: r.category||"",
        concepts: r.raw||"",
        progress: Number(match && match.progress || 0),
        questionPct: Number(match && match.questionPct || 0),
        notesPct: Number(match && match.notesPct || 0),
        completedAt: (match && match.completedAt)||"",
        plannedDate: (match && match.plannedDate)||"",
        dueDate: (match && match.dueDate)||"",
        rev: { r1:0, r2:0, r3:0, ...(match && match.rev || {}) }
      };
    });
    state.items = other.concat(merged);
    var sub = (state.subjects||[]).find(function(s){ return s.id===subject; });
    if(sub){ sub.mode = "lecture"; sub.desc = "Batch 9 \u00b7 " + merged.length + " lectures"; }
    return merged.length;
  }
  async function load(){
    try{
      var frText = await fetch("data/fr-b9.txt").then(function(r){ return r.ok?r.text():""; });
      var afmText = await fetch("data/afm-b9.txt").then(function(r){ return r.ok?r.text():""; });
      var n1 = mergeSubject(parse(frText, "FR"), "FR");
      var n2 = mergeSubject(parse(afmText, "AFM"), "AFM");
      try{ if(typeof save==="function") save(); }catch(e){}
      try{ localStorage.setItem(FLAG,"1"); }catch(e){}
      if(typeof render==="function") render();
      if(typeof toast==="function" && localStorage.getItem(FLAG+"-toast")!=="1"){
        toast("FR "+n1+" + AFM "+n2+" lectures (Batch 9)");
        localStorage.setItem(FLAG+"-toast","1");
      }
    }catch(e){ console.warn("FR/AFM batch9", e); }
  }
  setTimeout(load, 800);
  setTimeout(load, 2200);
})();
