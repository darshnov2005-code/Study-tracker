/* Marking a lecture Done only updates progress.
   It does not add lecture duration to study hours.
   Progress is also restored if lecture JSON reload replaces rows. */
(function(){
  const snap = new Map();

  function titleKey(i){
    const n = typeof normText === "function"
      ? normText(i.title)
      : String(i.title || "").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
    return (i.subject || "") + "|t|" + n;
  }
  function looseKey(i){
    const m = String(i.title || "").match(/(\d{1,3})[.\s_-]+(\d{1,2}[a-z]?)/i);
    if(m) return (i.subject || "") + "|L|" + m[1] + "." + m[2].toLowerCase();
    if(i.no != null && String(i.no) !== "") return (i.subject || "") + "|#|" + String(i.no);
    return "";
  }
  function keysFor(i){
    return [i.id, titleKey(i), looseKey(i)].filter(Boolean);
  }
  function remember(i){
    if(Number(i.progress || 0) < 100 && !i.completedAt) return;
    const rec = { progress: 100, completedAt: i.completedAt || "" };
    keysFor(i).forEach(k => snap.set(k, rec));
  }
  function forget(i){
    keysFor(i).forEach(k => snap.delete(k));
  }
  function rememberAll(){
    (state.items || []).forEach(remember);
  }
  rememberAll();

  window.autoLogCompletion = function(){};

  window.toggleLecture = function(id, yes){
    let i = (state.items || []).find(x => String(x.id) === String(id));
    if(!i){
      try {
        const dec = decodeURIComponent(id);
        i = state.items.find(x => String(x.id) === dec);
      } catch(e){}
    }
    if(!i) return;
    const on = yes === true || yes === "true" || yes === 1 || yes === "1";
    i.progress = on ? 100 : 0;
    if(on){
      if(!i.completedAt) i.completedAt = iso(today());
      remember(i);
    } else {
      i.completedAt = "";
      forget(i);
    }
    save();
    render();
    toast(on ? "Completed" : "Marked incomplete");
  };

  function restore(){
    let changed = false;
    (state.items || []).forEach(i => {
      if(Number(i.progress || 0) >= 100){
        remember(i);
        return;
      }
      const hit = snap.get(i.id) || snap.get(titleKey(i)) || snap.get(looseKey(i));
      if(hit && hit.progress >= 100){
        i.progress = 100;
        if(!i.completedAt && hit.completedAt) i.completedAt = hit.completedAt;
        changed = true;
      }
    });
    return changed;
  }

  let busy = false;
  const timer = setInterval(function(){
    if(busy) return;
    if(!restore()) return;
    busy = true;
    try { save(); if(typeof render === "function") render(); } finally { busy = false; }
  }, 400);
  setTimeout(function(){ clearInterval(timer); }, 20000);
})();
