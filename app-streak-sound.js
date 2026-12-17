/* Streak (fairer rules + best streak) + Pomodoro completion sound */
(function(){

  function hoursOn(dateStr){
    return (state.studyLog||[]).filter(x=>(x.date||"")===dateStr)
      .reduce((n,x)=>n+Number(x.hours||0),0);
  }

  /** Hours needed for a day to count toward streak (default 1h, not full daily target) */
  function streakThreshold(){
    const v = Number(state.settings.streakMinHours);
    if(!isNaN(v) && v > 0) return v;
    return 1;
  }

  function studyStreak(){
    const need = streakThreshold();
    let streak = 0;
    const d = new Date(today());
    for(let i=0;i<400;i++){
      const key = iso(d);
      const h = hoursOn(key);
      if(h >= need){
        streak++;
        d.setDate(d.getDate()-1);
      } else if(i === 0){
        d.setDate(d.getDate()-1);
      } else {
        break;
      }
    }
    const best = Number(localStorage.getItem("ca-best-streak")||0);
    if(streak > best) localStorage.setItem("ca-best-streak", String(streak));
    return streak;
  }
  window.studyStreak = studyStreak;

  function bestStreak(){
    return Math.max(studyStreak(), Number(localStorage.getItem("ca-best-streak")||0));
  }

  function playPomoSound(kind){
    if(state.settings.soundOff) return;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      const ctx = new AC();
      const t0 = ctx.currentTime;
      const freqs = kind === "work"
        ? [523.25, 659.25, 783.99, 1046.5]
        : [392.00, 523.25];
      const vol = kind === "work" ? 0.18 : 0.12;
      freqs.forEach((freq, i)=>{
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = freq;
        const start = t0 + i * 0.11;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(vol, start + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(start);
        o.stop(start + 0.42);
      });
      setTimeout(()=>{ try{ ctx.close(); }catch(e){} }, 2000);
    }catch(e){}
    try{
      if(navigator.vibrate){
        navigator.vibrate(kind === "work" ? [80, 40, 80, 40, 120] : [50, 30, 50]);
      }
    }catch(e){}
  }
  window.playPomoSound = playPomoSound;

  function wrapPomoComplete(){
    const orig = window.pomoComplete;
    if(typeof orig !== "function") return;
    if(orig._soundWrapped) return;
    function wrapped(){
      const wasWork = pomo && pomo.mode === "work";
      playPomoSound(wasWork ? "work" : "break");
      return orig.apply(this, arguments);
    }
    wrapped._soundWrapped = true;
    window.pomoComplete = wrapped;
    try{ pomoComplete = wrapped; }catch(e){}
  }
  wrapPomoComplete();
  setTimeout(wrapPomoComplete, 0);

  const _dash = window.dashboard;
  window.dashboard = function(){
    if(typeof _dash === "function") _dash();
    const content = document.getElementById("content");
    if(!content) return;
    if(document.getElementById("streakBanner")) return;
    const streak = studyStreak();
    const best = bestStreak();
    const need = streakThreshold();
    const todayH = hoursOn(iso(today()));
    const todayOk = todayH >= need;
    const left = Math.max(0, need - todayH);

    let ban = '<div id="streakBanner" class="card pad" style="margin-bottom:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px">';
    ban += '<div style="display:flex;align-items:center;gap:14px">';
    ban += '<div style="font-size:40px;line-height:1">'+(streak>0?"🔥":"💤")+'</div>';
    ban += '<div><div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">Study streak</div>';
    ban += '<div style="font-size:28px;font-weight:800">'+streak+' <span style="font-size:14px;font-weight:600;color:var(--muted)">day'+(streak===1?"":"s")+'</span></div>';
    ban += '<div class="muted" style="font-size:12px">Best: '+best+' · Need ≥'+need+'h/day to keep it</div></div></div>';
    if(todayOk){
      ban += '<div style="text-align:right"><span class="tag ok">Today locked in</span><div class="muted" style="font-size:12px;margin-top:4px">'+todayH.toFixed(1)+'h logged</div></div>';
    } else {
      ban += '<div style="text-align:right"><span class="tag due">'+left.toFixed(1)+'h to keep streak</span>';
      ban += '<div style="margin-top:6px"><button class="primary" onclick="setView(\'timer\')">Start timer</button></div></div>';
    }
    ban += '</div>';

    const hero = content.querySelector(".hero");
    if(hero && hero.nextSibling){
      hero.insertAdjacentHTML("afterend", ban);
    } else {
      content.insertAdjacentHTML("afterbegin", ban);
    }
  };

  const _set = window.settings;
  window.settings = function(){
    if(typeof _set === "function") _set();
    const content = document.getElementById("content");
    if(!content || document.getElementById("streakMinHours")) return;
    const need = streakThreshold();
    const soundOff = !!state.settings.soundOff;
    let block = '<div class="section"><div><h2>Streak &amp; sounds</h2><p>How a day counts, and Pomodoro chimes.</p></div></div>';
    block += '<div class="card pad"><div class="mapping">';
    block += '<div class="field"><label>Min hours for streak day</label><input class="input" type="number" id="streakMinHours" min="0.25" max="12" step="0.25" value="'+need+'"></div>';
    block += '<div class="field"><label>Pomodoro completion sound</label><select class="select" id="soundOff"><option value="0"'+(soundOff?"":" selected")+'>On</option><option value="1"'+(soundOff?" selected":"")+'>Off</option></select></div>';
    block += '</div><div class="actions"><button class="primary" onclick="saveStreakSoundSettings()">Save</button>';
    block += '<button class="ghost" onclick="playPomoSound(\'work\')">Test sound</button></div>';
    block += '<p class="muted" style="margin-top:10px;font-size:12px">Streak uses this minimum (default 1h), not your full daily target. A short articleship day can still keep the streak.</p></div>';
    content.insertAdjacentHTML("beforeend", block);
  };
  window.saveStreakSoundSettings = function(){
    state.settings.streakMinHours = Number(document.getElementById("streakMinHours")?.value)||1;
    state.settings.soundOff = document.getElementById("soundOff")?.value === "1";
    save();
    toast("Streak & sound settings saved");
    render();
  };

})();
