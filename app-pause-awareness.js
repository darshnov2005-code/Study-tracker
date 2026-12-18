/* Pomodoro pause awareness: measure time away from a work session, not planned breaks. */
(function () {
  'use strict';
  let pauseTotalMs = 0;
  let pausedAt = null;
  let pauseCount = 0;
  let refreshHandle = null;

  const style = document.createElement('style');
  style.textContent = `
    .pause-awareness { margin: 14px auto 20px; padding: 14px 18px; max-width: 420px;
      border: 1px solid #e5a14c; border-radius: 14px; background: rgba(245, 158, 11, .09);
      text-align: center; color: inherit; }
    .pause-awareness[data-active="true"] { border-color: #e66a52; background: rgba(230, 106, 82, .12); }
    .pause-awareness-label { font-size: .9rem; font-weight: 700; }
    .pause-awareness-clock { display: block; font-size: 2rem; line-height: 1.4;
      font-variant-numeric: tabular-nums; font-weight: 800; }
    .pause-awareness-caption { font-size: .8rem; opacity: .85; }
  `;
  document.head.appendChild(style);

  function totalPauseMs() {
    return pauseTotalMs + (pausedAt === null ? 0 : Math.max(0, Date.now() - pausedAt));
  }

  function updatePauseDisplay() {
    const panel = document.getElementById('pauseAwareness');
    if (!panel) return;
    panel.dataset.active = String(pausedAt !== null);
    const label = panel.querySelector('.pause-awareness-label');
    const clock = panel.querySelector('.pause-awareness-clock');
    const caption = panel.querySelector('.pause-awareness-caption');
    if (label) label.textContent = pausedAt !== null ? 'Paused: time slipping away' : 'Time spent paused';
    if (clock) clock.textContent = fmtMS(totalPauseMs());
    if (caption) caption.textContent = pauseCount + ' pause' + (pauseCount === 1 ? '' : 's') +
      ' this focus session · ' + (pausedAt !== null ? 'Resume to stop this clock' : 'Only work-session pauses count');
  }

  function stopRefresh() {
    if (refreshHandle !== null) clearInterval(refreshHandle);
    refreshHandle = null;
  }
  function startRefresh() {
    if (refreshHandle === null) refreshHandle = setInterval(updatePauseDisplay, 250);
  }
  function finishPause() {
    if (pausedAt === null) return;
    pauseTotalMs += Math.max(0, Date.now() - pausedAt);
    pausedAt = null;
    stopRefresh();
  }
  function clearPauseStats() {
    pausedAt = null;
    pauseTotalMs = 0;
    pauseCount = 0;
    stopRefresh();
    updatePauseDisplay();
  }

  const originalView = window.timerView;
  window.timerView = function () {
    originalView.apply(this, arguments);
    const display = document.getElementById('pomoDisplay');
    if (display) {
      const panel = document.createElement('div');
      panel.id = 'pauseAwareness';
      panel.className = 'pause-awareness';
      panel.setAttribute('role', 'status');
      panel.setAttribute('aria-label', 'Pomodoro pause time');
      panel.innerHTML = '<span class="pause-awareness-label"></span>' +
        '<strong class="pause-awareness-clock"></strong>' +
        '<span class="pause-awareness-caption"></span>';
      display.insertAdjacentElement('afterend', panel);
      updatePauseDisplay();
    }
  };

  const originalToggle = window.pomoToggle;
  window.pomoToggle = function () {
    const wasRunning = pomo.running;
    const wasWork = pomo.mode === 'work';
    originalToggle.apply(this, arguments);
    if (!wasWork) return;
    if (wasRunning && !pomo.running) {
      pausedAt = Date.now();
      pauseCount += 1;
      startRefresh();
    } else if (!wasRunning && pomo.running) {
      finishPause();
    }
    updatePauseDisplay();
  };

  const originalReset = window.pomoReset;
  window.pomoReset = function () {
    originalReset.apply(this, arguments);
    clearPauseStats();
  };

  const originalSetMode = window.pomoSetMode;
  window.pomoSetMode = function (mode) {
    const before = pomo.mode;
    originalSetMode.apply(this, arguments);
    if (mode !== before && pomo.mode === mode) clearPauseStats();
  };

  const originalComplete = window.pomoComplete;
  window.pomoComplete = function () {
    finishPause();
    originalComplete.apply(this, arguments);
    clearPauseStats();
  };
})();
