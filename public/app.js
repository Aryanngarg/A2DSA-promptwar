const TAG_CONFIG = {
  CLARIFY: { text: 'Quick question', cls: 'bubble-tag-clarify' },
  HINT_1: { text: '💡 Hint 1', cls: 'bubble-tag-hint' },
  HINT_2: { text: '💡 Hint 2', cls: 'bubble-tag-hint' },
  HINT_3: { text: '💡 Hint 3', cls: 'bubble-tag-hint' },
  REDIRECT: { text: 'Back to the quest', cls: 'bubble-tag-redirect' },
  REVEAL_SOLUTION: { text: 'Complete Solution', cls: 'bubble-tag-complete' },
  ACCEPT_AND_SUMMARISE: { text: 'Quest Complete', cls: 'bubble-tag-complete' },
};

const TROPHY_CONFIG = {
  'Demonstrated Understanding': { cls: 'trophy-gold', icon: '★' },
  Developing: { cls: 'trophy-silver', icon: '↗' },
  'Getting Started': { cls: 'trophy-bronze', icon: '🌱' },
};

const KEYWORDS = new Set([
  'def', 'return', 'for', 'while', 'if', 'else', 'elif', 'int', 'void', 'public',
  'static', 'class', 'function', 'const', 'let', 'var', 'include', 'iostream',
  'SELECT', 'FROM', 'WHERE', 'fn', 'func', 'true', 'false', 'pass', 'in', 'new',
]);

const state = {
  samples: [],
  languages: ['C', 'C++', 'Java', 'Python', 'JavaScript', 'C#', 'Go', 'Rust', 'SQL', 'Pseudocode', 'Other'],
  difficulties: ['Beginner', 'Intermediate', 'Advanced'],
  activeCard: null,
  draftBuilderResult: null,
  token: null,
  turnCount: 0,
  maxTurns: 4,
  hintsUsed: 0,
  maxHints: 3,
  clarificationUsed: false,
  solutionOffered: false,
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
  headerSubtitle: document.getElementById('header-subtitle'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeToggleLabel: document.getElementById('theme-toggle-label'),
  soundToggleBtn: document.getElementById('sound-toggle-btn'),
  soundToggleLabel: document.getElementById('sound-toggle-label'),
  fallbackBanner: document.getElementById('fallback-banner'),
  confettiCanvas: document.getElementById('confetti-canvas'),

  startScreen: document.getElementById('start-screen'),
  sampleCardsGrid: document.getElementById('sample-cards-grid'),
  openBuilderBtn: document.getElementById('open-builder-btn'),

  builderScreen: document.getElementById('builder-screen'),
  builderBackBtn: document.getElementById('builder-back-btn'),
  trySampleBtn: document.getElementById('try-sample-btn'),
  builderForm: document.getElementById('builder-form'),
  builderProblemText: document.getElementById('builder-problem-text'),
  builderCharCounter: document.getElementById('builder-char-counter'),
  builderLanguage: document.getElementById('builder-language'),
  builderDifficulty: document.getElementById('builder-difficulty'),
  builderType: document.getElementById('builder-type'),
  builderReference: document.getElementById('builder-reference'),
  builderError: document.getElementById('builder-error'),
  builderErrorText: document.getElementById('builder-error-text'),
  generateCardBtn: document.getElementById('generate-card-btn'),
  builderLoading: document.getElementById('builder-loading'),

  builderReview: document.getElementById('builder-review'),
  verifyStatusPill: document.getElementById('verify-status-pill'),
  verifyWarningBox: document.getElementById('verify-warning-box'),
  confirmUnverifiedCheckbox: document.getElementById('confirm-unverified-checkbox'),
  reviewTitle: document.getElementById('review-title'),
  reviewObjective: document.getElementById('review-objective'),
  reviewStatement: document.getElementById('review-statement'),
  reviewRubricList: document.getElementById('review-rubric-list'),
  reviewHint1: document.getElementById('review-hint1'),
  reviewHint2: document.getElementById('review-hint2'),
  reviewHint3: document.getElementById('review-hint3'),
  reviewReference: document.getElementById('review-reference'),
  reviewFacts: document.getElementById('review-facts'),
  reviewNotes: document.getElementById('review-notes'),
  teacherViewDetails: document.getElementById('teacher-view-details'),
  regenerateCardBtn: document.getElementById('regenerate-card-btn'),
  startTutoringBtn: document.getElementById('start-tutoring-btn'),

  arenaScreen: document.getElementById('arena-screen'),
  questHeading: document.getElementById('quest-heading'),
  questLangBadge: document.getElementById('quest-lang-badge'),
  questTypeBadge: document.getElementById('quest-type-badge'),
  changeQuestBtn: document.getElementById('change-quest-btn'),
  questStatement: document.getElementById('quest-statement'),
  questGivenData: document.getElementById('quest-given-data'),
  questChecklist: document.getElementById('quest-checklist'),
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
  solutionOfferBar: document.getElementById('solution-offer-bar'),
  offerSolutionBtn: document.getElementById('offer-solution-btn'),
  errorToast: document.getElementById('error-toast'),
  errorToastText: document.getElementById('error-toast-text'),
  retryBtn: document.getElementById('retry-btn'),
  dismissErrorBtn: document.getElementById('dismiss-error-btn'),
  form: document.getElementById('turn-form'),
  input: document.getElementById('learner-input'),
  inputLangTag: document.getElementById('input-lang-tag'),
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
  solutionReferenceBlock: document.getElementById('solution-reference-block'),
  solutionTableWrap: document.getElementById('solution-table-wrap'),
  solutionTableBody: document.getElementById('solution-table-body'),
  finalResultLine: document.getElementById('final-result-line'),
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
    // Ignore autoplay restrictions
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

function buildHighlightedCodeEl(codeText) {
  const codeEl = document.createElement('code');
  const lines = String(codeText || '').split('\n');
  lines.forEach((line, lineIdx) => {
    const commentIdx = line.indexOf('//') !== -1 ? line.indexOf('//') : line.indexOf('#');
    const codePart = commentIdx > -1 ? line.slice(0, commentIdx) : line;
    const commentPart = commentIdx > -1 ? line.slice(commentIdx) : '';

    const tokens = codePart.split(/(\s+|"[^"]*"|'[^']*'|\b[A-Za-z_]\w*\b|\b\d+\b)/g);
    for (const tok of tokens) {
      if (!tok) continue;
      if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
        const span = document.createElement('span');
        span.className = 'tok-str';
        span.textContent = tok;
        codeEl.appendChild(span);
      } else if (/^\d+$/.test(tok)) {
        const span = document.createElement('span');
        span.className = 'tok-num';
        span.textContent = tok;
        codeEl.appendChild(span);
      } else if (KEYWORDS.has(tok)) {
        const span = document.createElement('span');
        span.className = 'tok-kw';
        span.textContent = tok;
        codeEl.appendChild(span);
      } else {
        codeEl.appendChild(document.createTextNode(tok));
      }
    }

    if (commentPart) {
      const cSpan = document.createElement('span');
      cSpan.className = 'tok-cm';
      cSpan.textContent = commentPart;
      codeEl.appendChild(cSpan);
    }

    if (lineIdx < lines.length - 1) {
      codeEl.appendChild(document.createTextNode('\n'));
    }
  });
  return codeEl;
}

function createCodeBlock(codeText, langLabel) {
  const wrap = document.createElement('div');
  wrap.className = 'code-box';

  const header = document.createElement('div');
  header.className = 'code-box-header';
  const langSpan = document.createElement('span');
  langSpan.textContent = langLabel || 'Code';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'copy-code-btn';
  copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    } catch {
      copyBtn.textContent = 'Copy failed';
    }
  });

  header.append(langSpan, copyBtn);

  const pre = document.createElement('pre');
  pre.appendChild(buildHighlightedCodeEl(codeText));

  wrap.append(header, pre);
  return wrap;
}

function showScreen(screenName) {
  els.startScreen.hidden = screenName !== 'start';
  els.builderScreen.hidden = screenName !== 'builder';
  els.arenaScreen.hidden = screenName !== 'arena';
  if (screenName !== 'arena') {
    els.fallbackBanner.hidden = true;
  }
}

function renderSampleCards() {
  els.sampleCardsGrid.innerHTML = '';
  for (const sample of state.samples) {
    const cardEl = document.createElement('article');
    cardEl.className = 'game-card sample-card';

    const top = document.createElement('div');
    const badges = document.createElement('div');
    badges.className = 'sample-card-badges';

    const langBadge = document.createElement('span');
    langBadge.className = 'meta-badge meta-badge-lang';
    langBadge.textContent = sample.language;

    const typeBadge = document.createElement('span');
    typeBadge.className = 'meta-badge';
    typeBadge.textContent = sample.problem_type.replace('_', ' ');

    badges.append(langBadge, typeBadge);

    const title = document.createElement('h3');
    title.textContent = sample.title;

    const desc = document.createElement('p');
    desc.textContent = sample.learning_objective;

    top.append(badges, title, desc);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'game-btn game-btn-primary';
    btn.textContent = 'Play Quest';
    btn.addEventListener('click', () => startSession({ sampleId: sample.id }));

    cardEl.append(top, btn);
    els.sampleCardsGrid.appendChild(cardEl);
  }
}

function populateBuilderDropdowns() {
  els.builderLanguage.innerHTML = '';
  for (const lang of state.languages) {
    const opt = document.createElement('option');
    opt.value = lang;
    opt.textContent = lang;
    if (lang === 'Python') opt.selected = true;
    els.builderLanguage.appendChild(opt);
  }

  els.builderDifficulty.innerHTML = '';
  for (const diff of state.difficulties) {
    const opt = document.createElement('option');
    opt.value = diff;
    opt.textContent = diff;
    els.builderDifficulty.appendChild(opt);
  }
}

function showBuilderError(msg) {
  if (!msg) {
    els.builderError.hidden = true;
    els.builderErrorText.textContent = '';
    return;
  }
  els.builderErrorText.textContent = msg;
  els.builderError.hidden = false;
}

function renderBuilderReview(buildResult) {
  const { card, verified, verificationStatus } = buildResult;
  state.draftBuilderResult = buildResult;

  els.reviewTitle.value = card.title;
  els.reviewObjective.value = card.learning_objective;
  els.reviewStatement.value = card.problem_statement;
  els.reviewHint1.value = card.hint_plan.hint1_direction;
  els.reviewHint2.value = card.hint_plan.hint2_direction;
  els.reviewHint3.value = card.hint_plan.hint3_direction || '';
  els.reviewReference.value = card.reference_answer;
  els.reviewFacts.value = (card.final_answer_facts || []).join(', ');
  els.reviewNotes.value = card.notes || '';
  els.teacherViewDetails.open = false;

  els.reviewRubricList.innerHTML = '';
  card.rubric.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'rubric-edit-row';
    row.dataset.rubricId = item.id;

    const reqInput = document.createElement('input');
    reqInput.type = 'text';
    reqInput.className = 'rubric-req-input';
    reqInput.value = item.requirement;
    reqInput.setAttribute('aria-label', `Rubric requirement ${idx + 1}`);

    const factsInput = document.createElement('input');
    factsInput.type = 'text';
    factsInput.className = 'rubric-facts-input';
    factsInput.value = (item.key_facts || []).join(', ');
    factsInput.setAttribute('aria-label', `Rubric key facts ${idx + 1}`);

    row.append(reqInput, factsInput);
    els.reviewRubricList.appendChild(row);
  });

  if (verificationStatus === 'user_supplied') {
    els.verifyStatusPill.className = 'verify-pill is-verified';
    els.verifyStatusPill.textContent = 'Using your reference solution';
    els.verifyWarningBox.hidden = true;
    els.startTutoringBtn.disabled = false;
  } else if (verified) {
    els.verifyStatusPill.className = 'verify-pill is-verified';
    els.verifyStatusPill.textContent = '✓ Independently verified';
    els.verifyWarningBox.hidden = true;
    els.startTutoringBtn.disabled = false;
  } else {
    els.verifyStatusPill.className = 'verify-pill is-warning';
    els.verifyStatusPill.textContent = 'Needs review';
    els.verifyWarningBox.hidden = false;
    els.confirmUnverifiedCheckbox.checked = false;
    els.startTutoringBtn.disabled = true;
  }

  els.builderReview.hidden = false;
  els.builderReview.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'nearest',
  });
}

function collectEditedCardFromReview() {
  const base = state.draftBuilderResult.card;
  const rubricRows = Array.from(els.reviewRubricList.querySelectorAll('.rubric-edit-row'));
  const rubric = rubricRows.map((row, idx) => {
    const reqVal = row.querySelector('.rubric-req-input').value.trim();
    const factsRaw = row.querySelector('.rubric-facts-input').value;
    const key_facts = factsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      id: row.dataset.rubricId || `r${idx + 1}`,
      requirement: reqVal || base.rubric[idx]?.requirement || 'Requirement',
      key_facts: key_facts.length ? key_facts : base.rubric[idx]?.key_facts || ['reasoning'],
    };
  });

  const final_answer_facts = els.reviewFacts.value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    ...base,
    title: els.reviewTitle.value.trim() || base.title,
    learning_objective: els.reviewObjective.value.trim() || base.learning_objective,
    problem_statement: els.reviewStatement.value.trim() || base.problem_statement,
    notes: els.reviewNotes.value.trim(),
    rubric,
    hint_plan: {
      hint1_direction: els.reviewHint1.value.trim() || base.hint_plan.hint1_direction,
      hint2_direction: els.reviewHint2.value.trim() || base.hint_plan.hint2_direction,
      hint3_direction: els.reviewHint3.value.trim() || base.hint_plan.hint3_direction,
    },
    reference_answer: els.reviewReference.value.trim() || base.reference_answer,
    final_answer_facts,
  };
}

function renderActiveQuestCard(card) {
  state.activeCard = card;
  els.headerSubtitle.textContent = `${card.title} · ${card.language}`;
  els.questHeading.textContent = card.title;
  els.questLangBadge.textContent = card.language;
  els.questTypeBadge.textContent = card.problem_type.replace('_', ' ');
  els.questStatement.textContent = card.problem_statement;
  els.inputLangTag.textContent = `(${card.language})`;

  els.questGivenData.innerHTML = '';
  const gd = card.given_data || {};

  if (Array.isArray(gd.arrays) && gd.arrays.length > 0) {
    gd.arrays.forEach((arr, arrIdx) => {
      const scroll = document.createElement('div');
      scroll.className = 'tiles-scroll';
      scroll.setAttribute('role', 'region');
      scroll.setAttribute('aria-label', arr.label || 'Array tiles');

      const row = document.createElement('div');
      row.className = 'tiles-row';
      if (arrIdx === 0) row.id = 'array-tiles';
      row.style.gridTemplateColumns = `repeat(${arr.values.length}, minmax(34px, 1fr))`;

      arr.values.forEach((val, i) => {
        const tile = document.createElement('div');
        tile.className = `tile tile-c${i % 9}`;
        tile.dataset.index = String(i);

        const bracket = document.createElement('span');
        bracket.className = 'tile-bracket';
        bracket.setAttribute('aria-hidden', 'true');

        const idxSpan = document.createElement('span');
        idxSpan.className = 'tile-idx';
        idxSpan.textContent = String(i);

        const valSpan = document.createElement('span');
        valSpan.className = 'tile-val';
        valSpan.textContent = String(val);

        const chk = document.createElement('span');
        chk.className = 'tile-check';
        chk.setAttribute('aria-hidden', 'true');
        chk.textContent = '✓';

        tile.append(bracket, idxSpan, valSpan, chk);
        row.appendChild(tile);
      });

      scroll.appendChild(row);
      els.questGivenData.appendChild(scroll);
    });
  }

  if (Array.isArray(gd.inputs) && gd.inputs.length > 0) {
    const inputsRow = document.createElement('div');
    inputsRow.className = 'given-inputs-row';
    for (const inp of gd.inputs) {
      const pill = document.createElement('span');
      pill.className = 'input-pill';
      pill.textContent = `${inp.label}: ${inp.value}`;
      inputsRow.appendChild(pill);
    }
    els.questGivenData.appendChild(inputsRow);
  }

  if (gd.code_snippet) {
    els.questGivenData.appendChild(createCodeBlock(gd.code_snippet, card.language));
  }

  els.questChecklist.innerHTML = '';
  for (const r of card.rubric || []) {
    const li = document.createElement('li');
    li.textContent = r.requirement;
    els.questChecklist.appendChild(li);
  }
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
  els.offerSolutionBtn.disabled = locked;
  els.solutionOfferBar.hidden = !state.solutionOffered || state.finished;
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

  bubble.append(meta, body);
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

  const tiles = Array.from(document.querySelectorAll('#array-tiles .tile'));
  for (const tile of tiles) {
    tile.classList.remove('is-discarded', 'is-mid', 'is-found');
    const bracket = tile.querySelector('.tile-bracket');
    if (bracket) bracket.textContent = '';
  }
}

function renderReplayStep(stepIdx) {
  const step = state.solutionSteps[stepIdx];
  if (!step) return;
  const tiles = Array.from(document.querySelectorAll('#array-tiles .tile'));
  const isFoundStep = step.mid === state.foundIndex && stepIdx === state.solutionSteps.length - 1;

  for (const tile of tiles) {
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

  els.solutionReferenceBlock.innerHTML = '';
  if (summary.referenceAnswer) {
    if (summary.problemType === 'code' || summary.problemType === 'debug') {
      els.solutionReferenceBlock.appendChild(
        createCodeBlock(summary.referenceAnswer, `${summary.language} Reference`)
      );
    } else {
      const p = document.createElement('p');
      p.className = 'solution-prose';
      p.textContent = summary.referenceAnswer;
      els.solutionReferenceBlock.appendChild(p);
    }
  }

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
    } else {
      els.finalResultLine.textContent = '';
    }

    state.solutionSteps = summary.solutionTable;
    state.replayIndex = -1;
    els.replayStatus.textContent = 'Press Play Search or Next Step to animate the search.';
    els.replayBar.hidden = false;
    els.solutionTableWrap.hidden = false;
  } else {
    els.solutionTableWrap.hidden = true;
    els.finalResultLine.textContent = '';
  }

  els.solutionSection.hidden = false;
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

function resetRunToQuestPicker() {
  clearInterval(state.replayTimer);
  state.replayTimer = null;
  state.token = null;
  state.activeCard = null;
  state.turnCount = 0;
  state.hintsUsed = 0;
  state.clarificationUsed = false;
  state.solutionOffered = false;
  state.finished = false;
  state.pendingRetryRequest = null;
  els.headerSubtitle.textContent = "Universal Coding & DSA Tutor · Teach, Don't Tell";
  els.transcript.innerHTML = '';
  els.input.value = '';
  els.summaryCard.hidden = true;
  els.fallbackBanner.hidden = true;
  showErrorToast('');
  updateHud();
  showScreen('start');
}

async function startSession(payload) {
  state.loading = true;
  state.pendingRetryRequest = null;
  showErrorToast('');
  els.fallbackBanner.hidden = true;
  els.summaryCard.hidden = true;
  els.transcript.innerHTML = '';
  els.input.value = '';
  resetTilesToNeutral();
  showScreen('arena');
  updateInputState();

  const prevTurn = state.turnCount;
  const prevHints = state.hintsUsed;
  const prevClarify = state.clarificationUsed;

  try {
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not start tutoring session.');
    }

    state.token = data.token;
    state.turnCount = data.turnCount;
    state.maxTurns = data.limits.maxTurns;
    state.hintsUsed = data.hintsUsed;
    state.maxHints = data.limits.maxHints;
    state.clarificationUsed = data.clarificationUsed;
    state.solutionOffered = Boolean(data.solutionOffered);
    state.finished = data.finished;

    renderActiveQuestCard(data.card);
    updateHud({ prevTurn, prevHints, prevClarify });

    const rubricPreview = data.card.rubric.map((r) => r.requirement).join(', ');
    appendChatBubble({
      role: 'tutor',
      text: `Hi! I'm A2DSA. Let's work on "${data.card.title}" (${data.card.language}). Share your solution or explanation covering: ${rubricPreview}.`,
    });
    playTone(440, 0.08);
  } catch (err) {
    showErrorToast(err.message || 'Unable to start quest.', false);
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
    state.solutionOffered = Boolean(data.solutionOffered);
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

async function handleGenerateCard() {
  showBuilderError('');
  els.builderLoading.hidden = false;
  els.generateCardBtn.disabled = true;
  els.regenerateCardBtn.disabled = true;

  try {
    const res = await fetch('/api/build-card', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemText: els.builderProblemText.value,
        language: els.builderLanguage.value,
        difficulty: els.builderDifficulty.value,
        problemType: els.builderType.value,
        userReferenceSolution: els.builderReference.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not generate Concept Card.');
    }
    renderBuilderReview(data);
  } catch (err) {
    showBuilderError(err.message || 'Failed to build Concept Card.');
  } finally {
    els.builderLoading.hidden = true;
    els.generateCardBtn.disabled = false;
    els.regenerateCardBtn.disabled = false;
  }
}

async function initApp() {
  showScreen('start');
  try {
    const res = await fetch('/api/samples');
    const data = await res.json();
    if (res.ok && Array.isArray(data.samples)) {
      state.samples = data.samples;
      if (Array.isArray(data.languages)) state.languages = data.languages;
      if (Array.isArray(data.difficulties)) state.difficulties = data.difficulties;
    }
  } catch {
    // Minimal fallback if offline
  }
  renderSampleCards();
  populateBuilderDropdowns();
}

// Event Listeners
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

els.openBuilderBtn.addEventListener('click', () => {
  showBuilderError('');
  showScreen('builder');
  els.builderProblemText.focus();
});

els.builderBackBtn.addEventListener('click', () => showScreen('start'));

els.trySampleBtn.addEventListener('click', () => {
  els.builderProblemText.value =
    'Consider the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56] (0-based indices). Explain how Binary Search locates target 31, including initial low/high, each mid index and value, boundary updates, final index, and number of middle elements inspected.';
  els.builderLanguage.value = 'Pseudocode';
  els.builderDifficulty.value = 'Beginner';
  els.builderType.value = 'explain';
  els.builderReference.value =
    'low=0, high=8; mid 4 (23) -> low=5; mid 6 (38) -> high=5; mid 5 (31) found at index 5. 3 middle elements inspected.';
  els.builderCharCounter.textContent = `${els.builderProblemText.value.length} / 4000`;
  showBuilderError('');
});

els.builderProblemText.addEventListener('input', () => {
  els.builderCharCounter.textContent = `${els.builderProblemText.value.length} / 4000`;
});

els.builderForm.addEventListener('submit', (e) => {
  e.preventDefault();
  handleGenerateCard();
});

els.regenerateCardBtn.addEventListener('click', handleGenerateCard);

els.confirmUnverifiedCheckbox.addEventListener('change', () => {
  if (state.draftBuilderResult && !state.draftBuilderResult.verified) {
    els.startTutoringBtn.disabled = !els.confirmUnverifiedCheckbox.checked;
  }
});

els.startTutoringBtn.addEventListener('click', () => {
  if (!state.draftBuilderResult) return;
  const editedCard = collectEditedCardFromReview();
  startSession({ card: editedCard });
});

els.input.addEventListener('input', () => {
  els.charCounter.textContent = `${els.input.value.length} / 1500`;
});

els.input.addEventListener('keydown', (event) => {
  if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    const start = els.input.selectionStart;
    const end = els.input.selectionEnd;
    els.input.value = `${els.input.value.slice(0, start)}  ${els.input.value.slice(end)}`;
    els.input.selectionStart = els.input.selectionEnd = start + 2;
    els.charCounter.textContent = `${els.input.value.length} / 1500`;
    return;
  }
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

els.offerSolutionBtn.addEventListener('click', () => {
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

els.changeQuestBtn.addEventListener('click', resetRunToQuestPicker);
els.topResetBtn.addEventListener('click', resetRunToQuestPicker);
els.newRunBtn.addEventListener('click', resetRunToQuestPicker);

initApp();
