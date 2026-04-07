// BrainBlitz — Game Engine
// State machine: idle → selecting → playing → revealing → results → leaderboard

import { getQuestions } from './questions.js';

// ─── Constants ────────────────────────────────────────────────
const DIFFICULTY_CONFIG = {
  easy:   { time: 20, basePoints: 100, label: 'Easy',   emoji: '🟢' },
  medium: { time: 15, basePoints: 150, label: 'Medium', emoji: '🟡' },
  hard:   { time: 10, basePoints: 200, label: 'Hard',   emoji: '🔴' },
};

const STREAK_MULTIPLIERS = {
  0: 1, 1: 1, 2: 1,
  3: 2, 4: 2,
  5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3,
};

const CATEGORY_META = {
  technology: { label: 'Technology', emoji: '💻' },
  science:    { label: 'Science',    emoji: '🔬' },
  history:    { label: 'History',    emoji: '📜' },
  mixed:      { label: 'Mixed',      emoji: '🎲' },
};

const QUESTIONS_PER_GAME = 10;
const REVEAL_DELAY_MS    = 900;
const STORAGE_KEY_LB     = 'brainblitz_leaderboard';
const STORAGE_KEY_MUTE   = 'brainblitz_muted';

const ANSWER_LETTERS = ['A', 'B', 'C', 'D'];

// ─── Initial State ────────────────────────────────────────────
function createInitialState() {
  return {
    screen:        'start',      // 'start' | 'quiz' | 'results' | 'leaderboard'
    category:      'mixed',
    difficulty:    'medium',
    questions:     [],
    currentIndex:  0,
    score:         0,
    streak:        0,
    maxStreak:     0,
    multiplier:    1,
    answers:       [],           // AnswerRecord[]
    startTime:     0,
    endTime:       0,
    phase:         'idle',       // 'idle' | 'answering' | 'revealing'
    selectedIndex: null,
    lastResult:    null,         // 'correct' | 'wrong' | 'timeout'
    timerSecsLeft: 0,
    lastEntryId:   null,         // leaderboard entry ID for current run
  };
}

let state = createInitialState();
let timerInterval = null;
let toastTimeout  = null;

// ─── State Machine ────────────────────────────────────────────
function setState(patch) {
  state = { ...state, ...patch };
  render();
}

// ─── Leaderboard Storage ──────────────────────────────────────
function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LB);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

function saveLeaderboard(entries) {
  try {
    localStorage.setItem(STORAGE_KEY_LB, JSON.stringify(entries));
  } catch { /* storage full — silently ignore */ }
}

function addLeaderboardEntry(entry) {
  const entries = loadLeaderboard();
  entries.push(entry);
  entries.sort((a, b) => b.score - a.score);
  const top10 = entries.slice(0, 10);
  saveLeaderboard(top10);
  return top10;
}

function getTopScore() {
  const entries = loadLeaderboard();
  return entries.length > 0 ? entries[0].score : null;
}

// ─── Mute State ───────────────────────────────────────────────
function isMuted() {
  return localStorage.getItem(STORAGE_KEY_MUTE) === 'true';
}

function toggleMute() {
  const next = !isMuted();
  localStorage.setItem(STORAGE_KEY_MUTE, String(next));
  renderMuteButton();
}

// ─── Web Audio API ────────────────────────────────────────────
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  if (audioCtx.state === 'suspended') { audioCtx.resume(); }
  return audioCtx;
}

function playTone({ frequency, type = 'sine', duration = 0.15, gain = 0.18, delay = 0 } = {}) {
  if (isMuted()) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const osc  = ctx.createOscillator();
  const amp  = ctx.createGain();

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);

  amp.gain.setValueAtTime(0, ctx.currentTime + delay);
  amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + delay + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration + 0.05);
}

function soundCorrect() {
  playTone({ frequency: 523.25, type: 'sine',   duration: 0.12, gain: 0.2 });
  playTone({ frequency: 659.25, type: 'sine',   duration: 0.12, gain: 0.18, delay: 0.12 });
  playTone({ frequency: 783.99, type: 'sine',   duration: 0.18, gain: 0.22, delay: 0.24 });
}

function soundWrong() {
  playTone({ frequency: 220, type: 'sawtooth', duration: 0.08, gain: 0.15 });
  playTone({ frequency: 180, type: 'sawtooth', duration: 0.12, gain: 0.18, delay: 0.08 });
}

function soundTimeout() {
  playTone({ frequency: 330, type: 'triangle', duration: 0.1, gain: 0.12 });
  playTone({ frequency: 280, type: 'triangle', duration: 0.12, gain: 0.15, delay: 0.1 });
}

function soundStreak() {
  [0, 0.1, 0.2, 0.3].forEach((delay, i) => {
    const freqs = [440, 523.25, 659.25, 880];
    playTone({ frequency: freqs[i], type: 'sine', duration: 0.15, gain: 0.2, delay });
  });
}

function soundTick() {
  playTone({ frequency: 880, type: 'sine', duration: 0.04, gain: 0.06 });
}

function soundFinish(accuracy) {
  const good = accuracy >= 0.7;
  if (good) {
    [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((delay, i) => {
      const freqs = [523.25, 587.33, 659.25, 698.46, 783.99, 1046.5];
      playTone({ frequency: freqs[i], type: 'sine', duration: 0.2, gain: 0.18, delay });
    });
  } else {
    playTone({ frequency: 330, type: 'triangle', duration: 0.3, gain: 0.15 });
    playTone({ frequency: 293.66, type: 'triangle', duration: 0.4, gain: 0.18, delay: 0.25 });
  }
}

// ─── Timer ────────────────────────────────────────────────────
// NOTE: Timer deliberately does NOT call setState() inside the interval
// to avoid full quiz-screen re-renders every second (which would destroy
// the CSS transition on the timer bar and reset answer button states).
// Instead it updates only the specific DOM nodes it owns.

function startTimer() {
  clearInterval(timerInterval);
  const config = DIFFICULTY_CONFIG[state.difficulty];
  let secsLeft = config.time;

  // Write into state directly (no render triggered) so handleTimeout can read it
  state.timerSecsLeft = secsLeft;
  updateTimerBar(secsLeft, config.time);

  timerInterval = setInterval(() => {
    secsLeft--;
    state.timerSecsLeft = secsLeft; // keep state in sync without re-render
    updateTimerBar(secsLeft, config.time);

    if (secsLeft <= 3 && secsLeft > 0) soundTick();

    if (secsLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      handleTimeout();
    }
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function updateTimerBar(secsLeft, total) {
  const bar   = document.getElementById('timer-bar');
  const label = document.getElementById('timer-countdown');
  const cont  = document.getElementById('timer-container');
  if (!bar || !label) return;

  const pct = Math.max(0, (secsLeft / total) * 100);
  bar.style.width = `${pct}%`;

  const urgent = secsLeft <= 5;
  bar.classList.toggle('urgent', urgent);
  cont?.classList.toggle('urgent', urgent);
  label.classList.toggle('urgent', urgent);
  label.textContent = String(secsLeft).padStart(2, '0');
}

// ─── Game Flow ────────────────────────────────────────────────
function startGame() {
  const questions  = getQuestions(state.category, QUESTIONS_PER_GAME);
  const timeLimit  = DIFFICULTY_CONFIG[state.difficulty].time;
  setState({
    screen:        'quiz',
    questions,
    currentIndex:  0,
    score:         0,
    streak:        0,
    maxStreak:     0,
    multiplier:    1,
    answers:       [],
    startTime:     Date.now(),
    endTime:       0,
    phase:         'answering',
    selectedIndex: null,
    lastResult:    null,
    timerSecsLeft: timeLimit,
  });
  startTimer();
}

function handleAnswer(selectedIndex) {
  if (state.phase !== 'answering') return;

  stopTimer();
  setState({ phase: 'revealing', selectedIndex });

  const q       = state.questions[state.currentIndex];
  const correct = selectedIndex === q.correct;

  const diffConfig = DIFFICULTY_CONFIG[state.difficulty];
  let newStreak    = correct ? state.streak + 1 : 0;
  let multiplier   = STREAK_MULTIPLIERS[Math.min(newStreak, 10)] ?? 3;
  let pointsEarned = correct ? diffConfig.basePoints * multiplier : 0;
  let newScore     = state.score + pointsEarned;
  let maxStreak    = Math.max(state.maxStreak, newStreak);

  const record = {
    questionId:    q.id,
    selectedIndex,
    correct,
    pointsEarned,
    timeMs:        (diffConfig.time - state.timerSecsLeft) * 1000,
  };

  if (correct) {
    soundCorrect();
    if (newStreak === 3 || newStreak === 5) {
      soundStreak();
      showStreakToast(multiplier);
    }
  } else {
    soundWrong();
  }

  setState({
    score:      newScore,
    streak:     newStreak,
    maxStreak,
    multiplier,
    answers:    [...state.answers, record],
    lastResult: correct ? 'correct' : 'wrong',
  });

  applyAnswerVisuals(selectedIndex, q.correct, correct ? 'correct' : 'wrong');
  bumpScore();

  setTimeout(() => advanceQuestion(), REVEAL_DELAY_MS);
}

function handleTimeout() {
  if (state.phase !== 'answering') return;

  setState({ phase: 'revealing', lastResult: 'timeout' });

  const q = state.questions[state.currentIndex];

  const record = {
    questionId:    q.id,
    selectedIndex: null,
    correct:       false,
    pointsEarned:  0,
    timeMs:        DIFFICULTY_CONFIG[state.difficulty].time * 1000,
  };

  soundTimeout();

  setState({
    streak:  0,
    multiplier: 1,
    answers: [...state.answers, record],
  });

  applyAnswerVisuals(null, q.correct, 'timeout');

  setTimeout(() => advanceQuestion(), REVEAL_DELAY_MS);
}

function advanceQuestion() {
  const nextIndex = state.currentIndex + 1;

  if (nextIndex >= state.questions.length) {
    endGame();
    return;
  }

  setState({
    currentIndex:  nextIndex,
    phase:         'answering',
    selectedIndex: null,
    lastResult:    null,
    timerSecsLeft: DIFFICULTY_CONFIG[state.difficulty].time, // pre-set so bar renders full
  });

  startTimer();
}

function endGame() {
  stopTimer();
  const endTime   = Date.now();
  const totalMs   = endTime - state.startTime;
  const correct   = state.answers.filter(a => a.correct).length;
  const accuracy  = correct / state.answers.length;

  soundFinish(accuracy);

  const entry = {
    id:          `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    playerName:  'Player',
    score:       state.score,
    accuracy:    Math.round(accuracy * 100),
    difficulty:  state.difficulty,
    category:    state.category,
    date:        new Date().toLocaleDateString(),
    totalTimeMs: totalMs,
  };

  addLeaderboardEntry(entry);

  setState({
    screen:      'results',
    endTime,
    phase:       'idle',
    lastEntryId: entry.id,
  });

  if (accuracy >= 0.7) {
    setTimeout(() => launchConfetti(), 300);
  }
}

function resetGame() {
  stopTimer();
  setState({ ...createInitialState(), screen: 'start' });
}

// ─── Answer Visuals ───────────────────────────────────────────
function applyAnswerVisuals(selectedIndex, correctIndex, result) {
  const buttons = document.querySelectorAll('.answer-btn');

  buttons.forEach((btn, i) => {
    btn.disabled = true;
    btn.classList.remove('selected');

    if (result === 'timeout') {
      if (i === correctIndex) btn.classList.add('reveal-correct');
      else btn.classList.add('timeout');
    } else {
      if (i === selectedIndex && result === 'correct') {
        btn.classList.add('correct');
        const icon = btn.querySelector('.answer-icon');
        if (icon) icon.textContent = '✓';
      } else if (i === selectedIndex && result === 'wrong') {
        btn.classList.add('wrong');
        const icon = btn.querySelector('.answer-icon');
        if (icon) icon.textContent = '✗';
      } else if (i === correctIndex && result === 'wrong') {
        btn.classList.add('reveal-correct');
      }
    }
  });
}

function bumpScore() {
  const el = document.getElementById('score-value');
  if (!el) return;
  el.classList.remove('bump');
  void el.offsetWidth; // reflow
  el.classList.add('bump');
}

// ─── Streak Toast ─────────────────────────────────────────────
function showStreakToast(multiplier) {
  const toast = document.getElementById('streak-toast');
  if (!toast) return;

  clearTimeout(toastTimeout);
  const labels = { 2: '🔥 2× Streak!', 3: '⚡ 3× Streak! MAX!' };
  toast.textContent = labels[multiplier] || '';

  toast.classList.remove('hide');
  toast.classList.add('show');

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
    toast.classList.add('hide');
    setTimeout(() => toast.classList.remove('hide'), 400);
  }, 1800);
}

// ─── Confetti ─────────────────────────────────────────────────
const CONFETTI_COLORS = [
  '#7c3aed', '#9d65f5', '#06b6d4', '#10b981',
  '#f59e0b', '#ef4444', '#f97316', '#ec4899',
];

function launchConfetti() {
  const container = document.getElementById('confetti-container');
  if (!container) return;
  container.innerHTML = '';

  const count = 90;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';

    const color    = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    const left     = Math.random() * 100;
    const delay    = Math.random() * 1.5;
    const duration = 2.5 + Math.random() * 2;
    const size     = 6 + Math.random() * 8;
    const isCircle = Math.random() > 0.6;

    piece.style.cssText = `
      left: ${left}%;
      background: ${color};
      width: ${size}px;
      height: ${isCircle ? size : size * 0.4}px;
      border-radius: ${isCircle ? '50%' : '2px'};
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
    `;

    container.appendChild(piece);
  }

  setTimeout(() => { container.innerHTML = ''; }, 5000);
}

// ─── Mute Button ──────────────────────────────────────────────
function renderMuteButton() {
  const btn = document.getElementById('mute-btn');
  if (!btn) return;
  const muted = isMuted();
  btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  btn.textContent = muted ? '🔇' : '🔊';
  btn.classList.toggle('muted', muted);
}

// ─── Score / Streak Display ───────────────────────────────────
function updateQuizHeader() {
  const scoreEl  = document.getElementById('score-value');
  const streakEl = document.getElementById('streak-badge');
  if (scoreEl) scoreEl.textContent = state.score.toLocaleString();
  if (streakEl) renderStreakBadge(streakEl);
}

function renderStreakBadge(el) {
  const { streak, multiplier } = state;
  el.className = 'streak-badge';
  if (streak >= 5) el.classList.add('streak-3x');
  else if (streak >= 3) el.classList.add('streak-2x');
  else if (streak > 0) el.classList.add('active');

  el.innerHTML = `
    <span>${streak >= 3 ? '⚡' : '🔥'}</span>
    <span>${streak} streak</span>
    ${multiplier > 1 ? `<span style="color:var(--accent-gold);font-size:0.75rem;">${multiplier}×</span>` : ''}
  `;
}

// ─── Render Engine ────────────────────────────────────────────
function render() {
  const { screen } = state;

  if (screen === 'start')       renderStartScreen();
  else if (screen === 'quiz')   renderQuizScreen();
  else if (screen === 'results') renderResultsScreen();
  else if (screen === 'leaderboard') renderLeaderboardScreen();
}

// ─── Start Screen ─────────────────────────────────────────────
function renderStartScreen() {
  const topScore = getTopScore();

  document.getElementById('app').innerHTML = `
    <div class="screen start-screen card" role="main">
      <div class="start-logo">
        <div class="logo-icon" aria-hidden="true">⚡</div>
        <div class="logo-text gradient-text">BrainBlitz</div>
      </div>

      <p class="start-tagline text-muted">
        10 questions. Beat the clock. Own the leaderboard.
      </p>

      ${topScore !== null ? `
        <div class="high-score-teaser" role="status" aria-label="Personal best score">
          <span>🏆</span>
          <span>Your best:</span>
          <span class="hs-value">${topScore.toLocaleString()} pts</span>
        </div>
      ` : ''}

      <div class="mb-4">
        <p class="section-label">Category</p>
        <div class="category-grid" role="group" aria-label="Select category">
          ${Object.entries(CATEGORY_META).map(([key, meta]) => `
            <button class="category-btn ${state.category === key ? 'active' : ''}"
                    data-cat="${key}"
                    aria-pressed="${state.category === key}"
                    aria-label="${meta.label}">
              <span class="cat-emoji" aria-hidden="true">${meta.emoji}</span>
              <span>${meta.label}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="mb-6">
        <p class="section-label">Difficulty</p>
        <div class="difficulty-grid" role="group" aria-label="Select difficulty">
          ${Object.entries(DIFFICULTY_CONFIG).map(([key, cfg]) => `
            <button class="diff-btn ${state.difficulty === key ? 'active' : ''}"
                    data-diff="${key}"
                    aria-pressed="${state.difficulty === key}"
                    aria-label="${cfg.label} difficulty: ${cfg.time} seconds per question, ${cfg.basePoints} points base">
              <span class="diff-name">${cfg.label}</span>
              <span class="diff-time">${cfg.time}s</span>
              <span class="diff-pts">${cfg.basePoints} pts</span>
            </button>
          `).join('')}
        </div>
      </div>

      <button id="start-btn" class="btn btn-primary btn-lg btn-full" aria-label="Start quiz">
        Start Game →
      </button>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:var(--space-5);">
        <button class="btn btn-ghost btn-sm" id="leaderboard-btn" aria-label="View leaderboard">
          🏆 Leaderboard
        </button>
        <button class="btn-icon" id="mute-btn" aria-label="Toggle sound" title="Toggle sound">🔊</button>
      </div>
    </div>
    <div id="streak-toast" class="streak-toast" aria-live="polite" aria-atomic="true"></div>
    <div id="confetti-container" class="confetti-container" aria-hidden="true"></div>
  `;

  renderMuteButton();
  bindStartScreenEvents();
}

function bindStartScreenEvents() {
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setState({ category: btn.dataset.cat });
    });
  });

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setState({ difficulty: btn.dataset.diff });
    });
  });

  document.getElementById('start-btn').addEventListener('click', () => {
    getAudioCtx(); // unlock audio context on user gesture
    startGame();
  });

  const lbBtn = document.getElementById('leaderboard-btn');
  if (lbBtn) {
    lbBtn.addEventListener('click', () => setState({ screen: 'leaderboard' }));
  }

  document.getElementById('mute-btn').addEventListener('click', toggleMute);
}

// ─── Quiz Screen ──────────────────────────────────────────────
function renderQuizScreen() {
  const q          = state.questions[state.currentIndex];
  const total      = state.questions.length;
  const idx        = state.currentIndex;
  const progressPct = ((idx) / total) * 100;
  const diffConfig = DIFFICULTY_CONFIG[state.difficulty];

  document.getElementById('app').innerHTML = `
    <div class="screen card" role="main">

      <!-- Header -->
      <div class="quiz-header">
        <div class="quiz-meta">
          <span class="diff-pill ${state.difficulty}" aria-label="${diffConfig.label} difficulty">
            ${diffConfig.emoji} ${diffConfig.label}
          </span>
          <span class="label text-muted">${CATEGORY_META[state.category].emoji} ${CATEGORY_META[state.category].label}</span>
        </div>
        <div style="display:flex;align-items:center;gap:var(--space-2);">
          <div class="score-display" role="status" aria-label="Current score">
            <span style="font-size:0.75rem;color:var(--text-muted);">⭐</span>
            <span class="score-value mono" id="score-value">${state.score.toLocaleString()}</span>
          </div>
          <button class="btn-icon" id="mute-btn" aria-label="Toggle sound" title="Toggle sound">🔊</button>
        </div>
      </div>

      <!-- Progress -->
      <div class="quiz-progress" aria-label="Quiz progress">
        <div class="progress-label">
          <span class="label text-muted">Question ${idx + 1} of ${total}</span>
          <div id="streak-badge" class="streak-badge" aria-label="Current streak" role="status">
            <span>🔥</span><span>${state.streak} streak</span>
          </div>
        </div>
        <div class="progress-track" role="progressbar"
             aria-valuenow="${idx + 1}" aria-valuemin="1" aria-valuemax="${total}">
          <div class="progress-fill" style="width:${progressPct}%"></div>
        </div>
      </div>

      <!-- Timer -->
      <div class="quiz-timer" aria-label="Time remaining">
        <div class="timer-label">
          <span class="label text-muted">⏱ Time</span>
          <span class="timer-countdown mono" id="timer-countdown">${String(state.timerSecsLeft).padStart(2,'0')}</span>
        </div>
        <div class="timer-container" id="timer-container">
          <div class="timer-bar" id="timer-bar" style="width:100%"></div>
        </div>
      </div>

      <!-- Question -->
      <div class="question-card" role="region" aria-label="Question">
        <p class="question-text" id="question-text">${escapeHtml(q.question)}</p>
      </div>

      <!-- Answers -->
      <div class="answers-grid" role="group" aria-label="Answer options">
        ${q.answers.map((answer, i) => `
          <button class="answer-btn"
                  data-index="${i}"
                  aria-label="Option ${ANSWER_LETTERS[i]}: ${answer}"
                  ${state.phase !== 'answering' ? 'disabled' : ''}>
            <span class="answer-letter" aria-hidden="true">${ANSWER_LETTERS[i]}</span>
            <span class="answer-text">${escapeHtml(answer)}</span>
            <span class="answer-icon" aria-hidden="true"></span>
          </button>
        `).join('')}
      </div>

    </div>
    <div id="streak-toast" class="streak-toast" aria-live="polite" aria-atomic="true"></div>
    <div id="confetti-container" class="confetti-container" aria-hidden="true"></div>
  `;

  renderMuteButton();
  updateQuizHeader();

  document.querySelectorAll('.answer-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.phase !== 'answering') return;
      const index = parseInt(btn.dataset.index, 10);
      // Mark selected immediately for visual feedback
      btn.classList.add('selected');
      // Disable all buttons immediately to prevent double-clicks
      document.querySelectorAll('.answer-btn').forEach(b => { b.disabled = true; });
      handleAnswer(index);
    });
  });

  document.getElementById('mute-btn').addEventListener('click', toggleMute);
}

// ─── Results Screen ───────────────────────────────────────────
function renderResultsScreen() {
  const correct   = state.answers.filter(a => a.correct).length;
  const total     = state.answers.length;
  const accuracy  = total > 0 ? correct / total : 0;
  const totalMs   = state.endTime - state.startTime;
  const totalSecs = Math.round(totalMs / 1000);
  const mins      = Math.floor(totalSecs / 60);
  const secs      = totalSecs % 60;
  const timeStr   = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

  const entries         = loadLeaderboard();
  // Personal best = this run is in top position AND there was a previous best to beat
  const prevBest        = entries.filter(e => e.id !== state.lastEntryId);
  const isPersonalBest  = prevBest.length === 0
    ? false  // first ever game — no previous record to beat, just say nothing
    : state.score > Math.max(...prevBest.map(e => e.score));

  const resultEmoji = accuracy >= 0.9 ? '🏆' : accuracy >= 0.7 ? '🎉' : accuracy >= 0.5 ? '👍' : '💪';
  const resultTitle = accuracy >= 0.9 ? 'Outstanding!' : accuracy >= 0.7 ? 'Great Job!' : accuracy >= 0.5 ? 'Not Bad!' : 'Keep Practicing!';

  document.getElementById('app').innerHTML = `
    <div class="screen results-screen card" role="main">

      <div class="results-header">
        <span class="results-emoji" aria-hidden="true">${resultEmoji}</span>
        <h1 class="results-title heading-1 gradient-text">${resultTitle}</h1>
        <p class="results-subtitle">${correct}/${total} correct on ${DIFFICULTY_CONFIG[state.difficulty].label} ${CATEGORY_META[state.category].label}</p>
      </div>

      <!-- Score Hero -->
      <div class="score-hero" role="region" aria-label="Final score">
        <p class="score-hero-label">FINAL SCORE</p>
        <div class="score-hero-value gradient-text" id="score-count" aria-live="polite">0</div>
        ${isPersonalBest ? `<div class="personal-best-badge">🏅 New Personal Best!</div>` : ''}
      </div>

      <!-- Stats -->
      <div class="stats-grid" role="list" aria-label="Game statistics">
        <div class="stat-card" role="listitem">
          <div class="stat-value text-cyan">${Math.round(accuracy * 100)}%</div>
          <div class="stat-label">Accuracy</div>
        </div>
        <div class="stat-card" role="listitem">
          <div class="stat-value" style="color:var(--accent-gold)">${timeStr}</div>
          <div class="stat-label">Time Taken</div>
        </div>
        <div class="stat-card" role="listitem">
          <div class="stat-value" style="color:var(--accent-primary-light)">${state.maxStreak}</div>
          <div class="stat-label">Best Streak</div>
        </div>
      </div>

      <!-- Actions -->
      <div class="results-actions">
        <button class="btn btn-primary btn-lg" id="play-again-btn" aria-label="Play again">
          ↺ Play Again
        </button>
        <button class="btn btn-secondary" id="view-lb-btn" aria-label="View leaderboard">
          🏆 Leaderboard
        </button>
      </div>

    </div>
    <div id="confetti-container" class="confetti-container" aria-hidden="true"></div>
    <div id="streak-toast" class="streak-toast" aria-live="polite"></div>
  `;

  // Animate score count-up
  animateCountUp('score-count', state.score, 1200);

  document.getElementById('play-again-btn').addEventListener('click', resetGame);
  document.getElementById('view-lb-btn').addEventListener('click', () => setState({ screen: 'leaderboard' }));
}

// ─── Leaderboard Screen ───────────────────────────────────────
function renderLeaderboardScreen() {
  const entries    = loadLeaderboard();
  const currentId  = state.lastEntryId;

  const rankMedal = (i) => {
    if (i === 0) return '<span class="lb-rank gold">🥇</span>';
    if (i === 1) return '<span class="lb-rank silver">🥈</span>';
    if (i === 2) return '<span class="lb-rank bronze">🥉</span>';
    return `<span class="lb-rank text-muted">${i + 1}</span>`;
  };

  const entriesHTML = entries.length === 0
    ? `<div class="lb-empty text-muted">
        <p style="font-size:2rem;margin-bottom:var(--space-3)">🎮</p>
        <p>No scores yet. Play a game to get on the board!</p>
       </div>`
    : entries.map((entry, i) => `
        <div class="lb-entry ${entry.id === currentId ? 'current-run' : ''}"
             role="listitem"
             aria-label="Rank ${i + 1}: ${entry.playerName}, ${entry.score} points">
          ${rankMedal(i)}
          <div class="lb-info">
            <div class="lb-name">
              ${escapeHtml(entry.playerName)}
              ${entry.id === currentId ? '<span class="badge badge-primary" style="margin-left:4px">YOU</span>' : ''}
            </div>
            <div class="lb-meta">
              <span>${DIFFICULTY_CONFIG[entry.difficulty]?.emoji || ''} ${DIFFICULTY_CONFIG[entry.difficulty]?.label || entry.difficulty}</span>
              <span>${CATEGORY_META[entry.category]?.emoji || ''} ${CATEGORY_META[entry.category]?.label || entry.category}</span>
              <span>${entry.accuracy}% acc</span>
              <span>${entry.date}</span>
            </div>
          </div>
          <div class="lb-score">${entry.score.toLocaleString()}</div>
        </div>
      `).join('');

  const fromResults = state.screen === 'leaderboard' && state.endTime > 0;

  document.getElementById('app').innerHTML = `
    <div class="screen card" role="main">

      <div class="leaderboard-header">
        <div>
          <h1 class="heading-1">🏆 Leaderboard</h1>
          <p class="label text-muted" style="margin-top:4px">Top 10 All-Time Scores</p>
        </div>
        ${entries.length > 0 ? `
          <button class="btn btn-secondary btn-sm" id="clear-lb-btn" aria-label="Clear leaderboard">
            Clear
          </button>
        ` : ''}
      </div>

      <div class="leaderboard-list" role="list" aria-label="Leaderboard entries">
        ${entriesHTML}
      </div>

      <div class="lb-actions">
        <button class="btn btn-primary" id="lb-play-btn" aria-label="Play again">
          ↺ Play Again
        </button>
        ${fromResults ? `
          <button class="btn btn-secondary" id="lb-results-btn" aria-label="Back to results">
            ← Results
          </button>
        ` : ''}
      </div>

    </div>
    <div id="confetti-container" class="confetti-container" aria-hidden="true"></div>
    <div id="streak-toast" class="streak-toast" aria-live="polite"></div>
  `;

  document.getElementById('lb-play-btn').addEventListener('click', resetGame);

  const backBtn = document.getElementById('lb-results-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => setState({ screen: 'results' }));
  }

  const clearBtn = document.getElementById('clear-lb-btn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      saveLeaderboard([]);
      setState({ lastEntryId: null, screen: 'leaderboard' });
    });
  }
}

// ─── Utilities ────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function animateCountUp(elementId, targetValue, durationMs) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const startTime = performance.now();
  const startVal  = 0;

  function step(now) {
    const elapsed  = now - startTime;
    const progress = Math.min(elapsed / durationMs, 1);
    // Ease-out cubic
    const eased    = 1 - Math.pow(1 - progress, 3);
    const current  = Math.round(startVal + (targetValue - startVal) * eased);

    el.textContent = current.toLocaleString();

    if (progress < 1) requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

// ─── Boot ─────────────────────────────────────────────────────
render();
