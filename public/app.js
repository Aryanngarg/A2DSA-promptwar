const TAG_CONFIG = {
  CLARIFY: { text: 'Quick question', cls: 'bubble-tag-clarify' },
  HINT_1: { text: '💡 Hint 1', cls: 'bubble-tag-hint' },
  HINT_2: { text: '💡 Hint 2', cls: 'bubble-tag-hint' },
  REDIRECT: { text: 'Back to the quest', cls: 'bubble-tag-redirect' },
  REVEAL_SOLUTION: { text: 'Worked Solution', cls: 'bubble-tag-complete' },
  ACCEPT_AND_SUMMARISE: { text: 'Quest Complete', cls: 'bubble-tag-complete' },
};

const TROPHY_CONFIG = {
  'Demonstrated Understanding': {
    cls: 'trophy-gold',
    icon: '★',
  },
  Developing: {
    cls: 'trophy-silver',
    icon: '↗',
  },
  'Getting Started': {
    cls: 'trophy-bronze',
    icon: '🌱',
  },
};

const state = {
  token: null,
  turnCount: 0,
  maxTurns: 3,
  hintsUsed: 0,
  maxHints: 2,
  clarificationUsed: false,
  finished: false,
  loading: false,
  darkMode: false,
  soundEnabled: false,
  audioCtx: null,
  pendingRetryRequest: null,
  solutionSteps: [],
  foundIndex: null,
  replayIndex: -1,
  replayTimer: null,
};

const els = {
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeToggleLabel: document.getElementById('theme-toggle-label'),
  soundToggleBtn: document.getElementById('sound-toggle-btn'),
  soundToggleLabel: document.getElementById('sound-toggle-label'),
  fallbackBanner: document.getElementById('fallback-banner'),
  tiles: Array.from(document.querySelectorAll('#array-tiles .tile')),
  replayBar: document.getElementById('replay-bar'),
  replayPlayBtn: document.getElementById('replay-play-btn'),
  replayNextBtn: document.getElementById('replay-next-btn'),
  replayStatus: document.getElementById('replay-status'),
  turnTokens: Array.from(document.querySelectorAll('#turn-tokens .token-heart')),
  hintTokens: Array.from(document.querySelectorAll('#hint-tokens .token-bulb')),
  hudTurnsRow: document.getElementById('hud-turns-row'),
  hudHintsRow: document.getElementById('hud-hints-row'),
  turnLabel: document.getElementById('turn-label'),
  hintLabel: document.getElementById('hint-label'),
  clarifyChip: document.getElementById('clarify-chip'),
  transcript: document.getElementById('chat-transcript'),
  thinkingIndicator: document.getElementById('thinking-indicator'),
  errorToast: document.getElementById('error-toast'),
  errorToastText: document.getElementById('error-toast-text'),
  retryBtn: document.getElementById('retry-btn'),
  dismissErrorBtn: document.getElementById('dismiss-error-btn'),
  form: document.getElementById('turn-form'),
  input: document.getElementById('learner-input'),
  charCounter: document.getElementById('char-counter'),
  submitBtn: document.getElementById('submit-btn'),
  showSolutionBtn: document.getElementById('show-solution-btn'),
  topResetBtn: document.getElementById('top-reset-btn'),
  newRunBtn: document.getElementById('new-run-btn'),
  summaryCard: document.getElementById('summary-card'),
  trophyBadge: document.getElementById('trophy-badge'),
  trophyIcon: document.getElementById('trophy-icon'),
  trophyText: document.getElementById('trophy-text'),
  summaryReason: document.getElementById('summary-reason'),
  summaryNextStep: document.getElementById('summary-next-step'),
  solutionSection: document.getElementById('solution-section'),
  solutionTableBody: document.getElementById('solution-table-body'),
  finalResultLine: document.getElementById('final-result-line'),
  confettiCanvas: document.getElementById('confetti-canvas'),
};

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function playTone(freq, duration = 0.12, type = 'sine') {
  if (!state.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!state.audioCtx) state.audioCtx = new AudioCtx();
    const ctx = state.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

function triggerAnim(el, cls) {
  if (!el || prefersReducedMotion()) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function launchConfetti() {
  if (prefersReducedMotion()) return;
  const canvas = els.confettiCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#6C5CE7', '#00C2A8', '#FFC93C', '#FF6B6B', '#4DA8FF'];
  const pieces = Array.from({ length: 70 }, () => ({
    x: Math.random() * canvas.width,
    y: -15 - Math.random() * 120,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vy: 2.6 + Math.random() * 3.4,
    vx: (Math.random() - 0.5) * 2.5,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.2,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let frame = 0;
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    frame += 1;
    if (frame < 110) {
      requestAnimationFrame(step);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  requestAnimationFrame(step);
}

function updateHud({ prevTurn = state.turnCount, prevHints = state.hintsUsed, prevClarify = state.clarificationUsed } = {}) {
  els.turnLabel.textContent = `Turn ${state.turnCount} of ${state.maxTurns}`;
  for (const heart of els.turnTokens) {
    const idx = Number(heart.dataset.turn);
    const used = idx <= state.turnCount;
    heart.classList.toggle('is-used', used);
    heart.classList.toggle('is-full', !used);
  }
  if (state.turnCount !== prevTurn) {
    triggerAnim(els.hudTurnsRow, 'hud-shake');
  }

  els.hintLabel.textContent = `Hints used ${state.hintsUsed} of ${state.maxHints}`;
  for (const bulb of els.hintTokens) {
    const idx = Number(bulb.dataset.hint);
    bulb.classList.toggle('is-lit', idx <= state.hintsUsed);
  }
  if (state.hintsUsed !== prevHints) {
    triggerAnim(els.hudHintsRow, 'hud-pop');
  }

  els.clarifyChip.textContent = `Clarification: ${state.clarificationUsed ? 'used' : 'not used'}`;
  els.clarifyChip.classList.toggle('is-used', state.clarificationUsed);
  if (state.clarificationUsed !== prevClarify) {
    triggerAnim(els.clarifyChip, 'hud-pop');
  }
}

function updateInputState() {
  const locked = state.loading || state.finished || !state.token || state.turnCount >= state.maxTurns;
  els.input.disabled = locked;
  els.submitBtn.disabled = locked;
  els.showSolutionBtn.disabled = locked;
  els.thinkingIndicator.hidden = !state.loading;
  els.charCounter.textContent = `${els.input.value.length} / 1500`;
}

function showErrorToast(message, canRetry = false) {
  if (!message) {
    els.errorToast.hidden = true;
    els.errorToastText.textContent = '';
    els.retryBtn.hidden = true;
    return;
  }
  els.errorToastText.textContent = message;
  els.retryBtn.hidden = !canRetry;
  els.errorToast.hidden = false;
}

function createTutorAvatar() {
  const avatar = document.createElement('div');
  avatar.className = 'bot-avatar-sm';
  avatar.setAttribute('aria-hidden', 'true');

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');

  const eyeL = document.createElementNS(svgNS, 'circle');
  eyeL.setAttribute('cx', '8.5');
  eyeL.setAttribute('cy', '11');
  eyeL.setAttribute('r', '3');
  eyeL.setAttribute('fill', '#FFFFFF');

  const eyeR = document.createElementNS(svgNS, 'circle');
  eyeR.setAttribute('cx', '15.5');
  eyeR.setAttribute('cy', '11');
  eyeR.setAttribute('r', '3');
  eyeR.setAttribute('fill', '#FFFFFF');

  const pupilL = document.createElementNS(svgNS, 'circle');
  pupilL.setAttribute('cx', '8.8');
  pupilL.setAttribute('cy', '11');
  pupilL.setAttribute('r', '1.4');
  pupilL.setAttribute('fill', '#1F2340');

  const pupilR = document.createElementNS(svgNS, 'circle');
  pupilR.setAttribute('cx', '15.8');
  pupilR.setAttribute('cy', '11');
  pupilR.setAttribute('r', '1.4');
  pupilR.setAttribute('fill', '#1F2340');

  const beak = document.createElementNS(svgNS, 'polygon');
  beak.setAttribute('points', '12,13.5 10,16.5 14,16.5');
  beak.setAttribute('fill', '#FFC93C');

  svg.append(eyeL, eyeR, pupilL, pupilR, beak);
  avatar.appendChild(svg);
  return avatar;
}

function appendChatBubble({ role, text, tag = null, turn = null }) {
  const row = document.createElement('div');
  row.className = `msg-row ${role === 'learner' ? 'msg-row-learner' : 'msg-row-tutor'}`;

  if (role === 'tutor') {
    row.appendChild(createTutorAvatar());
  }

  const bubble = document.createElement('article');
  bubble.className = `bubble ${role === 'learner' ? 'bubble-learner' : 'bubble-tutor msg-tutor-enter'}`;

  const meta = document.createElement('div');
  meta.className = 'bubble-meta';

  const sender = document.createElement('span');
  sender.textContent = role === 'learner' ? 'You' : 'A2DSA';
  meta.appendChild(sender);

  if (turn !== null) {
    const turnSpan = document.createElement('span');
    turnSpan.textContent = `Turn ${turn}`;
    meta.appendChild(turnSpan);
  }

  if (tag) {
    const tagSpan = document.createElement('span');
    tagSpan.className = `bubble-tag ${tag.cls || ''}`;
    tagSpan.textContent = tag.text;
    meta.appendChild(tagSpan);
  }

  const body = document.createElement('p');
  body.className = 'bubble-body';
  body.textContent = text;

  bubble.appendChild(meta);
  bubble.appendChild(body);
  row.appendChild(bubble);
  els.transcript.appendChild(row);
  els.transcript.scrollTo({
    top: els.transcript.scrollHeight,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

function resetTilesToNeutral() {
  clearInterval(state.replayTimer);
  state.replayTimer = null;
  state.solutionSteps = [];
  state.foundIndex = null;
  state.replayIndex = -1;
  els.replayBar.hidden = true;
  els.replayPlayBtn.textContent = '▶ Play Search';

  for (const tile of els.tiles) {
    tile.classList.remove('is-discarded', 'is-mid', 'is-found');
    const bracket = tile.querySelector('.tile-bracket');
    if (bracket) bracket.textContent = '';
  }
}

function renderReplayStep(stepIdx) {
  const step = state.solutionSteps[stepIdx];
  if (!step) return;

  const isFoundStep = step.mid === state.foundIndex && stepIdx === state.solutionSteps.length - 1;

  for (const tile of els.tiles) {
    const idx = Number(tile.dataset.index);
    tile.classList.remove('is-discarded', 'is-mid', 'is-found');
    const bracket = tile.querySelector('.tile-bracket');
    const markers = [];
    if (idx === step.low) markers.push('[low');
    if (idx === step.high) markers.push('high]');
    if (bracket) bracket.textContent = markers.join(' ');

    if (idx < step.low || idx > step.high) {
      tile.classList.add('is-discarded');
    }
    if (idx === step.mid) {
      tile.classList.add('is-mid');
      if (isFoundStep) {
        tile.classList.add('is-found');
      }
    }
  }

  els.replayStatus.textContent = `Step ${step.iteration} of ${state.solutionSteps.length}: low=${step.low}, high=${step.high}, mid=${step.mid} (value ${step.value}) — ${step.decision}`;
}

function advanceReplay() {
  if (!state.solutionSteps.length) return false;
  state.replayIndex = (state.replayIndex + 1) % state.solutionSteps.length;
  renderReplayStep(state.replayIndex);
  return state.replayIndex < state.solutionSteps.length - 1;
}

function toggleReplayPlay() {
  if (state.replayTimer) {
    clearInterval(state.replayTimer);
    state.replayTimer = null;
    els.replayPlayBtn.textContent = '▶ Play Search';
    return;
  }
  if (!state.solutionSteps.length) return;
  if (state.replayIndex >= state.solutionSteps.length - 1) {
    state.replayIndex = -1;
  }
  els.replayPlayBtn.textContent = '⏸ Pause';
  advanceReplay();
  state.replayTimer = setInterval(() => {
    const hasMore = advanceReplay();
    if (!hasMore) {
      clearInterval(state.replayTimer);
      state.replayTimer = null;
      els.replayPlayBtn.textContent = '▶ Replay Search';
    }
  }, 1300);
}

function renderSummary(summary) {
  if (!summary) {
    els.summaryCard.hidden = true;
    return;
  }

  const cfg = TROPHY_CONFIG[summary.label] || TROPHY_CONFIG['Getting Started'];
  els.trophyBadge.className = `trophy-badge ${cfg.cls}`;
  els.trophyIcon.textContent = cfg.icon;
  els.trophyText.textContent = summary.label;

  els.summaryReason.textContent = summary.reason;
  els.summaryNextStep.textContent = summary.nextStep;

  const hasSolutionTable = Array.isArray(summary.solutionTable) && summary.solutionTable.length > 0;
  if (hasSolutionTable) {
    els.solutionTableBody.innerHTML = '';
    for (const row of summary.solutionTable) {
      const tr = document.createElement('tr');
      for (const val of [row.iteration, row.low, row.high, row.mid, row.value, row.decision]) {
        const td = document.createElement('td');
        td.textContent = String(val);
        tr.appendChild(td);
      }
      els.solutionTableBody.appendChild(tr);
    }

    const fr = summary.finalResult;
    if (fr) {
      els.finalResultLine.textContent = `Target: ${fr.target} · Found at index: ${fr.foundAtIndex} · Middle elements inspected: ${fr.midsInspected}`;
      state.foundIndex = fr.foundAtIndex;
    }

    state.solutionSteps = summary.solutionTable;
    state.replayIndex = -1;
    els.replayStatus.textContent = 'Press Play Search or Next Step to animate the search.';
    els.replayBar.hidden = false;
    els.solutionSection.hidden = false;
  } else {
    els.solutionSection.hidden = true;
  }

  els.summaryCard.hidden = false;
  triggerAnim(els.summaryCard, 'summary-enter');

  if (summary.label === 'Demonstrated Understanding') {
    launchConfetti();
    playTone(587.33, 0.14);
    setTimeout(() => playTone(880, 0.2), 110);
  } else if (summary.label === 'Developing') {
    triggerAnim(els.trophyBadge, 'sparkle-burst');
    playTone(523.25, 0.16);
  }

  els.summaryCard.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'nearest',
  });
}

async function startNewRun() {
  state.loading = true;
  state.pendingRetryRequest = null;
  showErrorToast('');
  els.fallbackBanner.hidden = true;
  els.summaryCard.hidden = true;
  els.transcript.innerHTML = '';
  els.input.value = '';
  resetTilesToNeutral();
  updateInputState();

  const prevTurn = state.turnCount;
  const prevHints = state.hintsUsed;
  const prevClarify = state.clarificationUsed;

  try {
    const res = await fetch('/api/session', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not start a new run.');
    }

    state.token = data.token;
    state.turnCount = data.turnCount;
    state.maxTurns = data.limits.maxTurns;
    state.hintsUsed = data.hintsUsed;
    state.maxHints = data.limits.maxHints;
    state.clarificationUsed = data.clarificationUsed;
    state.finished = data.finished;

    updateHud({ prevTurn, prevHints, prevClarify });
    appendChatBubble({
      role: 'tutor',
      text: "Hi! I'm A2DSA. Explain how Binary Search finds 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]—including initial low/high, each mid index and value, boundary updates, final index, and middle elements inspected.",
    });
    playTone(440, 0.08);
  } catch (err) {
    showErrorToast(err.message || 'Unable to reach the tutoring server.', false);
  } finally {
    state.loading = false;
    updateInputState();
    if (!state.finished && state.token) {
      els.input.focus();
    }
  }
}

async function submitTurn({ message = '', showSolution = false, isRetry = false }) {
  if (state.loading || state.finished || !state.token || state.turnCount >= state.maxTurns) {
    return;
  }

  showErrorToast('');
  state.loading = true;
  updateInputState();

  const learnerDisplayText = showSolution
    ? 'Show Solution'
    : message.trim() || '(empty submission)';

  if (!isRetry) {
    appendChatBubble({
      role: 'learner',
      text: learnerDisplayText,
      turn: state.turnCount + 1,
    });
    state.pendingRetryRequest = { message, showSolution };
    playTone(330, 0.07);
  }

  const prevTurn = state.turnCount;
  const prevHints = state.hintsUsed;
  const prevClarify = state.clarificationUsed;

  try {
    const res = await fetch('/api/turn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: state.token,
        message,
        showSolution,
      }),
    });

    let data;
    try {
      data = await res.json();
    } catch {
      throw new Error('Received an invalid response from the server.');
    }

    if (!res.ok) {
      const apiErr = new Error(data.error || 'Request failed.');
      apiErr.isClientError = res.status >= 400 && res.status < 500;
      throw apiErr;
    }

    state.pendingRetryRequest = null;
    state.token = data.token;
    state.turnCount = data.turnCount;
    state.hintsUsed = data.hintsUsed;
    state.clarificationUsed = data.clarificationUsed;
    state.finished = data.finished;

    if (data.fallbackMode) {
      els.fallbackBanner.hidden = false;
    }

    updateHud({ prevTurn, prevHints, prevClarify });
    appendChatBubble({
      role: 'tutor',
      text: data.tutorMessage,
      tag: TAG_CONFIG[data.action] || null,
      turn: data.turnCount,
    });

    if (data.finished && data.summary) {
      renderSummary(data.summary);
    } else {
      playTone(493.88, 0.09);
    }

    if (!showSolution) {
      els.input.value = '';
    }
  } catch (err) {
    // Allow safe retry ONLY for network / 5xx failures, without advancing client turn counters
    const canRetry = !err.isClientError && Boolean(state.pendingRetryRequest);
    showErrorToast(err.message || 'Network error while reaching the tutor.', canRetry);
  } finally {
    state.loading = false;
    updateInputState();
    if (!state.finished) {
      els.input.focus();
    }
  }
}

els.themeToggleBtn.addEventListener('click', () => {
  state.darkMode = !state.darkMode;
  document.documentElement.setAttribute('data-theme', state.darkMode ? 'dark' : 'light');
  els.themeToggleBtn.setAttribute('aria-pressed', String(state.darkMode));
  els.themeToggleLabel.textContent = state.darkMode ? 'Light mode' : 'Dark mode';
});

els.soundToggleBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  els.soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  els.soundToggleLabel.textContent = state.soundEnabled ? 'Sound: On' : 'Sound: Off';
  if (state.soundEnabled) playTone(523.25, 0.09);
});

els.input.addEventListener('input', () => {
  els.charCounter.textContent = `${els.input.value.length} / 1500`;
});

els.input.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    els.form.requestSubmit();
  }
});

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitTurn({ message: els.input.value, showSolution: false, isRetry: false });
});

els.showSolutionBtn.addEventListener('click', () => {
  submitTurn({ message: '', showSolution: true, isRetry: false });
});

els.retryBtn.addEventListener('click', () => {
  if (!state.pendingRetryRequest || state.loading || state.finished) return;
  submitTurn({ ...state.pendingRetryRequest, isRetry: true });
});

els.dismissErrorBtn.addEventListener('click', () => {
  showErrorToast('');
});

els.replayPlayBtn.addEventListener('click', toggleReplayPlay);
els.replayNextBtn.addEventListener('click', () => {
  if (state.replayTimer) {
    clearInterval(state.replayTimer);
    state.replayTimer = null;
    els.replayPlayBtn.textContent = '▶ Play Search';
  }
  advanceReplay();
});

els.topResetBtn.addEventListener('click', startNewRun);
els.newRunBtn.addEventListener('click', startNewRun);

startNewRun();
