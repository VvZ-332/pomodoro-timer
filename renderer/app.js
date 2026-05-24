// ── Timer State ──────────────────────────────────────────
const MODES = {
  WORK:        { label: 'Work',        minutes: 25, color: 'work' },
  SHORT_BREAK: { label: 'Short Break', minutes: 5,  color: 'short-break' },
  LONG_BREAK:  { label: 'Long Break',  minutes: 15, color: 'long-break' }
};

const MODE_SEQUENCE = [
  MODES.WORK,
  MODES.SHORT_BREAK,
  MODES.WORK,
  MODES.SHORT_BREAK,
  MODES.WORK,
  MODES.SHORT_BREAK,
  MODES.WORK,
  MODES.LONG_BREAK
];

let state = 'IDLE';            // IDLE | RUNNING | PAUSED | COOLDOWN
let modeIndex = 0;             // position in MODE_SEQUENCE
let pomodoroCount = 1;         // display counter for completed pomodoros
let remainingSeconds = MODE_SEQUENCE[0].minutes * 60;
let totalSeconds = remainingSeconds;
let timerId = null;
let cooldownId = null;

// ── DOM Elements ─────────────────────────────────────────
const bodyEl          = document.getElementById('app').parentElement;
const timeTextEl      = document.getElementById('time-text');
const modeLabelEl     = document.getElementById('mode-label');
const sessionCounterEl = document.getElementById('session-counter');
const ringFillEl      = document.querySelector('.ring-fill');
const btnStart        = document.getElementById('btn-start');
const playIcon        = document.getElementById('play-icon');
const pauseIcon       = document.getElementById('pause-icon');
const btnReset        = document.getElementById('btn-reset');
const btnSkip         = document.getElementById('btn-skip');
const chkOntop        = document.getElementById('chk-ontop');
const btnMinimize     = document.getElementById('btn-minimize');
const btnClose        = document.getElementById('btn-close');

// ── Audio ────────────────────────────────────────────────
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';

    // Three quick beeps
    const now = ctx.currentTime;
    [0, 0.2, 0.4].forEach((t, i) => {
      osc.frequency.setValueAtTime(i === 0 ? 880 : 660, now + t);
      gain.gain.setValueAtTime(0.3, now + t);
      gain.gain.setValueAtTime(0, now + t + 0.12);
    });

    osc.start(now);
    osc.stop(now + 0.6);
  } catch (_) { /* audio not available */ }
}

// ── Notify ───────────────────────────────────────────────
async function notify(title, body) {
  try {
    if (window.electronAPI) {
      await window.electronAPI.notify(title, body);
    }
  } catch (_) { /* ignore */ }
}

// ── UI Updates ───────────────────────────────────────────
function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

const RING_CIRCUMFERENCE = 2 * Math.PI * 85; // ≈ 534

function updateDisplay() {
  const mode = MODE_SEQUENCE[modeIndex];

  timeTextEl.textContent = formatTime(remainingSeconds);
  modeLabelEl.textContent = mode.label;
  sessionCounterEl.textContent = `Pomodoro #${pomodoroCount}`;

  // Progress ring
  const fraction = remainingSeconds / totalSeconds;
  ringFillEl.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - fraction);

  // Body class for color
  bodyEl.classList.remove('work', 'short-break', 'long-break', 'cooldown');
  bodyEl.classList.add(mode.color);
  if (state === 'COOLDOWN') bodyEl.classList.add('cooldown');

  // Start button icon
  if (state === 'RUNNING') {
    playIcon.style.display = 'none';
    pauseIcon.style.display = 'block';
  } else {
    playIcon.style.display = 'block';
    pauseIcon.style.display = 'none';
  }
}

// ── Timer Control ────────────────────────────────────────
function clearTimers() {
  if (timerId) { clearInterval(timerId); timerId = null; }
  if (cooldownId) { clearTimeout(cooldownId); cooldownId = null; }
}

function startTimer() {
  clearTimers();

  let lastTick = Date.now();
  timerId = setInterval(() => {
    const now = Date.now();
    const elapsed = Math.floor((now - lastTick) / 1000);
    if (elapsed >= 1) {
      lastTick = now;
      remainingSeconds = Math.max(0, remainingSeconds - elapsed);

      updateDisplay();

      if (remainingSeconds <= 0) {
        onTimerEnd();
      }
    }
  }, 200); // tick frequently to catch drift
}

function onTimerEnd() {
  clearTimers();
  state = 'COOLDOWN';

  const currentMode = MODE_SEQUENCE[modeIndex];
  updateDisplay();

  // Count pomodoro if work just finished
  if (currentMode === MODES.WORK) {
    pomodoroCount++;
  }

  // Notification
  const nextMode = MODE_SEQUENCE[(modeIndex + 1) % MODE_SEQUENCE.length];
  notify('Pomodoro Timer', `${currentMode.label} finished! Next: ${nextMode.label}`);

  // Sound
  playBeep();

  // Auto-advance after 3s cooldown
  cooldownId = setTimeout(() => {
    advanceMode();
  }, 3000);
}

function advanceMode() {
  clearTimers();
  modeIndex = (modeIndex + 1) % MODE_SEQUENCE.length;
  // Reset pomodoro count when we loop back to work after long break
  if (modeIndex === 0) pomodoroCount = 1;

  const mode = MODE_SEQUENCE[modeIndex];
  remainingSeconds = mode.minutes * 60;
  totalSeconds = remainingSeconds;
  state = 'IDLE';
  updateDisplay();
}

function start() {
  if (state === 'IDLE' || state === 'PAUSED') {
    state = 'RUNNING';
    updateDisplay();
    startTimer();
  }
}

function pause() {
  if (state === 'RUNNING') {
    state = 'PAUSED';
    clearTimers();
    updateDisplay();
  }
}

function reset() {
  clearTimers();
  const mode = MODE_SEQUENCE[modeIndex];
  remainingSeconds = mode.minutes * 60;
  totalSeconds = remainingSeconds;
  state = 'IDLE';
  updateDisplay();
}

function skip() {
  clearTimers();
  advanceMode();
}

// ── Event Listeners ──────────────────────────────────────
btnStart.addEventListener('click', () => {
  if (state === 'RUNNING') pause();
  else start();
});

btnReset.addEventListener('click', reset);
btnSkip.addEventListener('click', skip);

// Always-on-top
chkOntop.addEventListener('change', () => {
  if (window.electronAPI) {
    window.electronAPI.setAlwaysOnTop(chkOntop.checked);
  }
});

// Titlebar buttons
btnMinimize.addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.minimizeWindow();
});

btnClose.addEventListener('click', () => {
  if (window.electronAPI) window.electronAPI.closeWindow();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (state === 'RUNNING') pause();
    else start();
  }
  if (e.code === 'KeyR') {
    reset();
  }
  if (e.code === 'KeyS') {
    skip();
  }
});

// ── Initial Render ───────────────────────────────────────
updateDisplay();
