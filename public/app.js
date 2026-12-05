import { parseVoiceTranscriptCommand } from '/voiceCommands.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  bulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  trending: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  sprout: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  bug: '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  volumeOn: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  micOff: '<line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/>',
  shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
};

function createSvgIcon(name, size = 16) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.classList.add('ui-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICON_PATHS[name] || ICON_PATHS.code;
  return svg;
}

const SAMPLE_TYPE_META = {
  explain: { icon: 'book', cls: 'mode-icon-teal' },
  code: { icon: 'terminal', cls: 'mode-icon-blue' },
  debug: { icon: 'bug', cls: 'mode-icon-rose' },
  predict_output: { icon: 'cpu', cls: 'mode-icon-amber' },
};

const TAG_CONFIG = {
  CLARIFY: { text: 'Quick question', cls: 'bubble-tag-clarify', icon: 'help' },
  HINT_1: { text: 'Hint 1', cls: 'bubble-tag-hint', icon: 'bulb' },
  HINT_2: { text: 'Hint 2', cls: 'bubble-tag-hint', icon: 'bulb' },
  HINT_3: { text: 'Hint 3', cls: 'bubble-tag-hint', icon: 'bulb' },
  REDIRECT: { text: 'Back to the quest', cls: 'bubble-tag-redirect', icon: 'compass' },
  REVEAL_SOLUTION: { text: 'Complete Solution', cls: 'bubble-tag-complete', icon: 'check' },
  ACCEPT_AND_SUMMARISE: { text: 'Quest Complete', cls: 'bubble-tag-complete', icon: 'award' },
};

const TROPHY_CONFIG = {
  'Demonstrated Understanding': { cls: 'trophy-gold', icon: 'award' },
  Developing: { cls: 'trophy-silver', icon: 'trending' },
  'Getting Started': { cls: 'trophy-bronze', icon: 'sprout' },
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
  chatHistory: [],
  chatLoading: false,
  chatAutoSpeak: false,
  chatVoiceController: null,
  arenaVoiceController: null,
  solverSteps: [],
  solverFoundIndex: null,
  solverReplayIndex: -1,
  solverReplayTimer: null,
};

const els = {
  headerSubtitle: document.getElementById('header-subtitle'),
  navHomeBtn: document.getElementById('nav-home-btn'),
  navSolverBtn: document.getElementById('nav-solver-btn'),
  navChatBtn: document.getElementById('nav-chat-btn'),
  navBuilderBtn: document.getElementById('nav-builder-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeToggleIcon: document.getElementById('theme-toggle-icon'),
  themeToggleLabel: document.getElementById('theme-toggle-label'),
  soundToggleBtn: document.getElementById('sound-toggle-btn'),
  soundToggleIcon: document.getElementById('sound-toggle-icon'),
  soundToggleLabel: document.getElementById('sound-toggle-label'),
  fallbackBanner: document.getElementById('fallback-banner'),
  confettiCanvas: document.getElementById('confetti-canvas'),

  startScreen: document.getElementById('start-screen'),
  sampleCardsGrid: document.getElementById('sample-cards-grid'),
  openSolverBtn: document.getElementById('open-solver-btn'),
  openBuilderBtn: document.getElementById('open-builder-btn'),
  openFreechatBtn: document.getElementById('open-freechat-btn'),

  builderScreen: document.getElementById('builder-screen'),
  builderBackBtn: document.getElementById('builder-back-btn'),
  trySampleBtn: document.getElementById('try-sample-btn'),
  builderForm: document.getElementById('builder-form'),
  builderProblemText: document.getElementById('builder-problem-text'),
  builderCharCounter: document.getElementById('builder-char-counter'),
  builderLanguage: document.getElementById('builder-language'),
  builderDifficulty: document.getElementById('builder-difficulty'),
  builderType: document.getElementById('builder-type'),
  builderError: document.getElementById('builder-error'),
  builderErrorText: document.getElementById('builder-error-text'),
  generateCardBtn: document.getElementById('generate-card-btn'),
  builderLoading: document.getElementById('builder-loading'),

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
  arenaVoiceBtn: document.getElementById('arena-voice-btn'),
  arenaVoiceIcon: document.getElementById('arena-voice-icon'),
  arenaVoiceLabel: document.getElementById('arena-voice-label'),
  arenaVoiceStatus: document.getElementById('arena-voice-status'),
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

  freechatScreen: document.getElementById('freechat-screen'),
  freechatTranscript: document.getElementById('freechat-transcript'),
  freechatThinking: document.getElementById('freechat-thinking'),
  freechatThinkingLabel: document.getElementById('freechat-thinking-label'),
  freechatError: document.getElementById('freechat-error'),
  freechatErrorText: document.getElementById('freechat-error-text'),
  freechatDismissErrorBtn: document.getElementById('freechat-dismiss-error-btn'),
  freechatForm: document.getElementById('freechat-form'),
  freechatInput: document.getElementById('freechat-input'),
  freechatCharCounter: document.getElementById('freechat-char-counter'),
  chatSendBtn: document.getElementById('chat-send-btn'),
  chatAnalyzeBtn: document.getElementById('chat-analyze-btn'),
  chatClearBtn: document.getElementById('chat-clear-btn'),
  chatSpeakToggle: document.getElementById('chat-speak-toggle'),
  chatSpeakLabel: document.getElementById('chat-speak-label'),
  chatStarterChips: document.getElementById('chat-starter-chips'),
  voicePanel: document.getElementById('voice-panel'),
  voiceStatusBadge: document.getElementById('voice-status-badge'),
  voiceLivePreview: document.getElementById('voice-live-preview'),
  chatVoiceBtn: document.getElementById('chat-voice-btn'),
  chatVoiceIcon: document.getElementById('chat-voice-icon'),
  chatVoiceLabel: document.getElementById('chat-voice-label'),

  arenaOpenSolverBtn: document.getElementById('arena-open-solver-btn'),
  solverScreen: document.getElementById('solver-screen'),
  solverPresets: document.getElementById('solver-presets'),
  solverForm: document.getElementById('solver-form'),
  solverQuestion: document.getElementById('solver-question'),
  solverVariant: document.getElementById('solver-variant'),
  solverArray: document.getElementById('solver-array'),
  solverTarget: document.getElementById('solver-target'),
  solverLanguage: document.getElementById('solver-language'),
  solverError: document.getElementById('solver-error'),
  solverErrorText: document.getElementById('solver-error-text'),
  solverSubmitBtn: document.getElementById('solver-submit-btn'),
  solverLoading: document.getElementById('solver-loading'),
  solverResultCard: document.getElementById('solver-result-card'),
  solverPatternLabel: document.getElementById('solver-pattern-label'),
  solverTimeBadge: document.getElementById('solver-time-badge'),
  solverSpaceBadge: document.getElementById('solver-space-badge'),
  solverAnswerSummary: document.getElementById('solver-answer-summary'),
  solverTilesSection: document.getElementById('solver-tiles-section'),
  solverTilesContainer: document.getElementById('solver-tiles-container'),
  solverReplayPlayBtn: document.getElementById('solver-replay-play-btn'),
  solverReplayNextBtn: document.getElementById('solver-replay-next-btn'),
  solverReplayStatus: document.getElementById('solver-replay-status'),
  solverTableWrap: document.getElementById('solver-table-wrap'),
  solverTableBody: document.getElementById('solver-table-body'),
  solverExplanation: document.getElementById('solver-explanation'),
  solverCodeBlock: document.getElementById('solver-code-block'),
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
  const colors = ['#0D9488', '#2563EB', '#F59E0B', '#E11D48', '#14B8A6'];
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
  els.freechatScreen.hidden = screenName !== 'freechat';
  els.solverScreen.hidden = screenName !== 'solver';

  els.navHomeBtn?.classList.toggle('is-active', screenName === 'start');
  els.navSolverBtn?.classList.toggle('is-active', screenName === 'solver');
  els.navChatBtn?.classList.toggle('is-active', screenName === 'freechat');
  els.navBuilderBtn?.classList.toggle('is-active', screenName === 'builder');

  if (screenName !== 'arena') {
    els.fallbackBanner.hidden = true;
  }
  if (screenName === 'freechat') {
    els.headerSubtitle.textContent = 'AI Chat Assistant · General Q&A & Voice Solution Analysis';
  } else if (screenName === 'solver') {
    els.headerSubtitle.textContent = 'Universal Binary Search Solver · All Variants & Live Trace';
  } else if (screenName === 'start' || screenName === 'builder') {
    els.headerSubtitle.textContent = "Universal Coding & DSA Tutor · Teach, Don't Tell";
  }
  if (screenName !== 'freechat') {
    state.chatVoiceController?.stop();
  }
  if (screenName !== 'arena') {
    state.arenaVoiceController?.stop();
  }
}

function renderSampleCards() {
  els.sampleCardsGrid.innerHTML = '';
  for (const sample of state.samples) {
    const cardEl = document.createElement('article');
    cardEl.className = 'game-card sample-card';

    const top = document.createElement('div');
    const cardTopRow = document.createElement('div');
    cardTopRow.className = 'sample-card-top';

    const typeMeta = SAMPLE_TYPE_META[sample.problem_type] || SAMPLE_TYPE_META.code;
    const typeIconBox = document.createElement('span');
    typeIconBox.className = `sample-type-icon ${typeMeta.cls}`;
    typeIconBox.appendChild(createSvgIcon(typeMeta.icon, 19));

    const badges = document.createElement('div');
    badges.className = 'sample-card-badges';

    const langBadge = document.createElement('span');
    langBadge.className = 'meta-badge meta-badge-lang';
    langBadge.textContent = sample.language;

    const typeBadge = document.createElement('span');
    typeBadge.className = 'meta-badge';
    typeBadge.textContent = sample.problem_type.replace('_', ' ');

    badges.append(langBadge, typeBadge);
    if (sample.difficulty) {
      const diffBadge = document.createElement('span');
      diffBadge.className = 'meta-badge meta-badge-diff';
      diffBadge.textContent = sample.difficulty;
      badges.appendChild(diffBadge);
    }

    cardTopRow.append(typeIconBox, badges);

    const title = document.createElement('h3');
    title.textContent = sample.title;

    const desc = document.createElement('p');
    desc.textContent = sample.learning_objective;

    top.append(cardTopRow, title, desc);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'game-btn game-btn-primary';
    const btnText = document.createElement('span');
    btnText.textContent = 'Play Quest';
    btn.append(createSvgIcon('play', 16), btnText);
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

async function handleCreateOwnProblem() {
  showBuilderError('');
  els.builderLoading.hidden = false;
  els.generateCardBtn.disabled = true;

  try {
    const res = await fetch('/api/build-card', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemText: els.builderProblemText.value,
        language: els.builderLanguage.value,
        difficulty: els.builderDifficulty.value,
        problemType: els.builderType.value,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data?.card) {
      throw new Error(data.error || 'Could not prepare this problem.');
    }
    await startSession({ card: data.card });
  } catch (err) {
    showBuilderError(err.message || 'Failed to prepare problem.');
  } finally {
    els.builderLoading.hidden = true;
    els.generateCardBtn.disabled = false;
  }
}

function createArrayTilesScroll(values, rowId, label = 'Array tiles') {
  const scroll = document.createElement('div');
  scroll.className = 'tiles-scroll';
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', label);

  const row = document.createElement('div');
  row.className = 'tiles-row';
  if (rowId) row.id = rowId;
  row.style.gridTemplateColumns = `repeat(${values.length}, minmax(34px, 1fr))`;

  values.forEach((val, i) => {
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
  return scroll;
}

function applyStepToTileRow(rowSelector, step, foundIndex, isFinalStep) {
  const tiles = Array.from(document.querySelectorAll(`${rowSelector} .tile`));
  const isFoundStep = foundIndex !== null && step.mid === foundIndex && isFinalStep;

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
}

function renderTraceTableRows(tbodyEl, steps) {
  tbodyEl.innerHTML = '';
  for (const row of steps) {
    const tr = document.createElement('tr');
    for (const val of [row.iteration, row.low, row.high, row.mid, row.value, row.decision]) {
      const td = document.createElement('td');
      td.textContent = String(val);
      tr.appendChild(td);
    }
    tbodyEl.appendChild(tr);
  }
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
      els.questGivenData.appendChild(
        createArrayTilesScroll(arr.values, arrIdx === 0 ? 'array-tiles' : '', arr.label || 'Array tiles')
      );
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
  avatar.appendChild(createSvgIcon('code', 18));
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
    if (tag.icon) {
      tagSpan.appendChild(createSvgIcon(tag.icon, 13));
    }
    const tagLabel = document.createElement('span');
    tagLabel.textContent = tag.text;
    tagSpan.appendChild(tagLabel);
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

function setReplayPlayButton(mode = 'play') {
  const iconName = mode === 'pause' ? 'pause' : 'play';
  const label = mode === 'pause' ? 'Pause' : mode === 'replay' ? 'Replay Search' : 'Play Search';
  const span = document.createElement('span');
  span.textContent = label;
  els.replayPlayBtn.replaceChildren(createSvgIcon(iconName, 15), span);
}

function resetTilesToNeutral() {
  clearInterval(state.replayTimer);
  state.replayTimer = null;
  state.solutionSteps = [];
  state.foundIndex = null;
  state.replayIndex = -1;
  els.replayBar.hidden = true;
  setReplayPlayButton('play');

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
  applyStepToTileRow(
    '#array-tiles',
    step,
    state.foundIndex,
    stepIdx === state.solutionSteps.length - 1
  );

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
    setReplayPlayButton('play');
    return;
  }
  if (!state.solutionSteps.length) return;
  if (state.replayIndex >= state.solutionSteps.length - 1) {
    state.replayIndex = -1;
  }
  setReplayPlayButton('pause');
  advanceReplay();
  state.replayTimer = setInterval(() => {
    const hasMore = advanceReplay();
    if (!hasMore) {
      clearInterval(state.replayTimer);
      state.replayTimer = null;
      setReplayPlayButton('replay');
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
  els.trophyIcon.replaceChildren(createSvgIcon(cfg.icon, 17));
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
    renderTraceTableRows(els.solutionTableBody, summary.solutionTable);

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

function showFreeChatError(msg) {
  if (!msg) {
    els.freechatError.hidden = true;
    els.freechatErrorText.textContent = '';
    return;
  }
  els.freechatErrorText.textContent = msg;
  els.freechatError.hidden = false;
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !text) return;
  try {
    window.speechSynthesis.cancel();
    const cleaned = String(text)
      .replace(/```[\s\S]*?```/g, ' code block omitted ')
      .replace(/[*_`#]/g, '')
      .slice(0, 1200);
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

function buildRichMessageContent(text) {
  const container = document.createElement('div');
  container.className = 'rich-message';
  const raw = String(text || '');
  const fenceRe = /```([a-zA-Z0-9_+#.-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = fenceRe.exec(raw)) !== null) {
    const before = raw.slice(lastIndex, match.index).trim();
    if (before) {
      const p = document.createElement('p');
      p.className = 'rich-text-block';
      p.textContent = before;
      container.appendChild(p);
    }
    const lang = match[1] || 'Code';
    const code = match[2].replace(/\n$/, '');
    container.appendChild(createCodeBlock(code, lang));
    lastIndex = fenceRe.lastIndex;
  }

  const tail = raw.slice(lastIndex).trim();
  if (tail || container.childElementCount === 0) {
    const p = document.createElement('p');
    p.className = 'rich-text-block';
    p.textContent = tail || raw;
    container.appendChild(p);
  }

  return container;
}

function appendFreeChatBubble({ role, text, mode = 'chat' }) {
  const row = document.createElement('div');
  row.className = `msg-row ${role === 'learner' ? 'msg-row-learner' : 'msg-row-tutor'}`;

  if (role === 'assistant') {
    row.appendChild(createTutorAvatar());
  }

  const bubble = document.createElement('article');
  bubble.className = `bubble ${role === 'learner' ? 'bubble-learner' : 'bubble-tutor msg-tutor-enter'}`;

  const meta = document.createElement('div');
  meta.className = 'bubble-meta';

  const sender = document.createElement('span');
  sender.textContent = role === 'learner' ? 'You' : 'A2DSA Assistant';
  meta.appendChild(sender);

  if (mode === 'analyze_solution') {
    const badge = document.createElement('span');
    badge.className = 'bubble-tag bubble-tag-complete';
    badge.appendChild(createSvgIcon('shieldCheck', 13));
    const label = document.createElement('span');
    label.textContent = 'Solution Analysis';
    badge.appendChild(label);
    meta.appendChild(badge);
  }

  bubble.append(meta, buildRichMessageContent(text));

  if (role === 'assistant') {
    const actions = document.createElement('div');
    actions.className = 'bubble-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'bubble-mini-btn';
    const copyLabel = document.createElement('span');
    copyLabel.textContent = 'Copy';
    copyBtn.append(createSvgIcon('copy', 12), copyLabel);
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copyLabel.textContent = 'Copied!';
        setTimeout(() => {
          copyLabel.textContent = 'Copy';
        }, 1400);
      } catch {
        copyLabel.textContent = 'Copy failed';
      }
    });
    actions.appendChild(copyBtn);

    if ('speechSynthesis' in window) {
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'bubble-mini-btn';
      const speakLabel = document.createElement('span');
      speakLabel.textContent = 'Speak';
      speakBtn.append(createSvgIcon('volumeOn', 12), speakLabel);
      speakBtn.addEventListener('click', () => speakText(text));
      actions.appendChild(speakBtn);
    }

    bubble.appendChild(actions);
  }

  row.appendChild(bubble);
  els.freechatTranscript.appendChild(row);
  els.freechatTranscript.scrollTo({
    top: els.freechatTranscript.scrollHeight,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}

function updateFreeChatUiState() {
  const disabled = state.chatLoading;
  els.freechatInput.disabled = disabled;
  els.chatSendBtn.disabled = disabled;
  els.chatAnalyzeBtn.disabled = disabled;
  els.freechatThinking.hidden = !state.chatLoading;
  els.freechatCharCounter.textContent = `${els.freechatInput.value.length} / 6000`;
}

function initFreeChatWelcome() {
  if (els.freechatTranscript.childElementCount > 0) return;
  appendFreeChatBubble({
    role: 'assistant',
    text: 'Hi! I am A2DSA Assistant. Ask me any coding, algorithm, or general question like ChatGPT—or click Voice, speak your solution, and say "analyze solution" to transcribe and review it automatically.',
  });
}

function resetFreeChat() {
  state.chatHistory = [];
  els.freechatTranscript.innerHTML = '';
  els.freechatInput.value = '';
  showFreeChatError('');
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  initFreeChatWelcome();
  updateFreeChatUiState();
}

function openFreeChatScreen() {
  showFreeChatError('');
  initFreeChatWelcome();
  showScreen('freechat');
  updateFreeChatUiState();
  els.freechatInput.focus();
}

async function submitFreeChat({ message, mode = 'chat' }) {
  if (state.chatLoading) return;
  const trimmed = String(message || '').trim();
  if (!trimmed) {
    showFreeChatError('Type or speak a question or solution first.');
    return;
  }

  showFreeChatError('');
  state.chatLoading = true;
  els.freechatThinkingLabel.textContent =
    mode === 'analyze_solution' ? 'Analyzing your solution' : 'Assistant is thinking';
  updateFreeChatUiState();

  appendFreeChatBubble({ role: 'learner', text: trimmed, mode });
  const priorHistory = [...state.chatHistory];
  els.freechatInput.value = '';
  updateFreeChatUiState();

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: trimmed,
        history: priorHistory,
        mode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not get response from AI Assistant.');
    }

    state.chatHistory.push({ role: 'user', text: trimmed });
    state.chatHistory.push({ role: 'assistant', text: data.reply });

    appendFreeChatBubble({
      role: 'assistant',
      text: data.reply,
      mode: data.mode || mode,
    });

    if (state.chatAutoSpeak) {
      speakText(data.reply);
    } else {
      playTone(523.25, 0.08);
    }
  } catch (err) {
    showFreeChatError(err.message || 'Network error while reaching AI Assistant.');
  } finally {
    state.chatLoading = false;
    updateFreeChatUiState();
    els.freechatInput.focus();
  }
}

function createSpeechController({
  btnEl,
  iconEl,
  labelEl,
  panelEl,
  statusEl,
  previewEl,
  textareaEl,
  charCounterEl,
  maxChars,
  onCommand,
}) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  let baseText = '';
  let committedVoiceText = '';

  function setVisualState(isRec, statusMsg, previewMsg) {
    listening = isRec;
    btnEl.setAttribute('aria-pressed', String(isRec));
    btnEl.classList.toggle('is-recording', isRec);
    iconEl.replaceChildren(createSvgIcon(isRec ? 'micOff' : 'mic', 17));
    labelEl.textContent = isRec ? 'Stop' : 'Voice';
    if (panelEl) panelEl.classList.toggle('is-listening', isRec);
    if (statusEl && statusMsg !== undefined) {
      statusEl.textContent = statusMsg;
      statusEl.hidden = !statusMsg;
    }
    if (previewEl && previewMsg !== undefined) {
      previewEl.textContent = previewMsg;
    }
  }

  function appendToTextarea(prefix, addition) {
    const cleanAdd = String(addition || '').trim();
    const combined = [prefix.trim(), cleanAdd].filter(Boolean).join(' ');
    textareaEl.value = combined.slice(0, maxChars);
    if (charCounterEl) {
      charCounterEl.textContent = `${textareaEl.value.length} / ${maxChars}`;
    }
  }

  function stop() {
    if (!listening && !recognition) return;
    listening = false;
    try {
      recognition?.stop();
    } catch {
      // Ignore stop errors
    }
    setVisualState(false, panelEl ? 'Voice Command Ready' : '');
  }

  function start() {
    if (!SpeechRecognition) {
      setVisualState(
        false,
        'Voice Unsupported',
        'Browser speech recognition is unavailable here. Try Chrome, Edge, or Safari, or type/paste your solution below.'
      );
      return;
    }

    baseText = textareaEl.value;
    committedVoiceText = '';
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setVisualState(
        true,
        'Listening… Speak now',
        'Listening… speak your question or solution. Say "analyze solution" or "send message" when done.'
      );
      playTone(440, 0.06);
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || '';
        if (!result.isFinal) {
          interim += `${transcript} `;
          continue;
        }

        const { command, cleanedText } = parseVoiceTranscriptCommand(transcript);
        if (cleanedText) {
          committedVoiceText = [committedVoiceText, cleanedText].filter(Boolean).join(' ');
          appendToTextarea(baseText, committedVoiceText);
        }

        if (command) {
          if (previewEl) {
            previewEl.textContent = `Voice command detected: "${command.replace('_', ' ')}"`;
          }
          if (command === 'stop') {
            stop();
            return;
          }
          onCommand?.(command, textareaEl.value);
          baseText = textareaEl.value;
          committedVoiceText = '';
          return;
        }
      }

      if (interim.trim()) {
        const livePreview = [committedVoiceText, interim.trim()].filter(Boolean).join(' ');
        appendToTextarea(baseText, livePreview);
        if (previewEl) {
          previewEl.textContent = `Live transcript: ${livePreview}`;
        }
      }
    };

    recognition.onerror = (event) => {
      const msg =
        event.error === 'not-allowed'
          ? 'Microphone permission denied. Allow mic access in your browser to use voice commands.'
          : `Voice error: ${event.error || 'could not capture audio'}`;
      setVisualState(false, 'Mic Stopped', msg);
    };

    recognition.onend = () => {
      if (listening) {
        setVisualState(false, panelEl ? 'Voice Command Ready' : '');
      }
    };

    try {
      recognition.start();
    } catch {
      setVisualState(false, 'Mic Unavailable', 'Could not start microphone capture.');
    }
  }

  function toggle() {
    if (listening) {
      stop();
    } else {
      start();
    }
  }

  return { toggle, stop, isListening: () => listening };
}

function showSolverError(msg) {
  if (!msg) {
    els.solverError.hidden = true;
    els.solverErrorText.textContent = '';
    return;
  }
  els.solverErrorText.textContent = msg;
  els.solverError.hidden = false;
}

function setSolverReplayPlayButton(mode = 'play') {
  const iconName = mode === 'pause' ? 'pause' : 'play';
  const label = mode === 'pause' ? 'Pause' : mode === 'replay' ? 'Replay Trace' : 'Play Trace';
  const span = document.createElement('span');
  span.textContent = label;
  els.solverReplayPlayBtn.replaceChildren(createSvgIcon(iconName, 15), span);
}

function renderSolverReplayStep(stepIdx) {
  const step = state.solverSteps[stepIdx];
  if (!step) return;
  applyStepToTileRow(
    '#solver-array-tiles',
    step,
    state.solverFoundIndex,
    stepIdx === state.solverSteps.length - 1
  );
  els.solverReplayStatus.textContent = `Step ${step.iteration} of ${state.solverSteps.length}: low=${step.low}, high=${step.high}, mid=${step.mid} (value ${step.value}) — ${step.decision}`;
}

function advanceSolverReplay() {
  if (!state.solverSteps.length) return false;
  state.solverReplayIndex = (state.solverReplayIndex + 1) % state.solverSteps.length;
  renderSolverReplayStep(state.solverReplayIndex);
  return state.solverReplayIndex < state.solverSteps.length - 1;
}

function toggleSolverReplay() {
  if (state.solverReplayTimer) {
    clearInterval(state.solverReplayTimer);
    state.solverReplayTimer = null;
    setSolverReplayPlayButton('play');
    return;
  }
  if (!state.solverSteps.length) return;
  if (state.solverReplayIndex >= state.solverSteps.length - 1) {
    state.solverReplayIndex = -1;
  }
  setSolverReplayPlayButton('pause');
  advanceSolverReplay();
  state.solverReplayTimer = setInterval(() => {
    const hasMore = advanceSolverReplay();
    if (!hasMore) {
      clearInterval(state.solverReplayTimer);
      state.solverReplayTimer = null;
      setSolverReplayPlayButton('replay');
    }
  }, 1200);
}

function renderSolverResult(result) {
  clearInterval(state.solverReplayTimer);
  state.solverReplayTimer = null;

  els.solverPatternLabel.textContent = result.pattern || 'Binary Search';
  els.solverTimeBadge.textContent = `Time: ${result.timeComplexity || 'O(log n)'}`;
  els.solverSpaceBadge.textContent = `Space: ${result.spaceComplexity || 'O(1)'}`;
  els.solverAnswerSummary.textContent = result.answerSummary || '';
  els.solverExplanation.textContent = result.explanation || '';

  els.solverCodeBlock.innerHTML = '';
  if (result.code) {
    els.solverCodeBlock.appendChild(createCodeBlock(result.code, els.solverLanguage.value));
  }

  const steps = Array.isArray(result.traceTable) ? result.traceTable : [];
  state.solverSteps = steps;
  state.solverFoundIndex = result.foundAtIndex ?? null;
  state.solverReplayIndex = -1;

  if (Array.isArray(result.array) && result.array.length > 0 && steps.length > 0) {
    els.solverTilesContainer.replaceChildren(
      createArrayTilesScroll(result.array, 'solver-array-tiles', 'Solved array trace')
    );
    setSolverReplayPlayButton('play');
    els.solverTilesSection.hidden = false;
    renderSolverReplayStep(steps.length - 1);
    state.solverReplayIndex = steps.length - 1;
  } else {
    els.solverTilesContainer.innerHTML = '';
    els.solverTilesSection.hidden = true;
  }

  if (steps.length > 0) {
    renderTraceTableRows(els.solverTableBody, steps);
    els.solverTableWrap.hidden = false;
  } else {
    els.solverTableWrap.hidden = true;
  }

  els.solverResultCard.hidden = false;
  els.solverResultCard.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'nearest',
  });
}

async function solveBinaryFromForm() {
  showSolverError('');
  els.solverLoading.hidden = false;
  els.solverSubmitBtn.disabled = true;

  try {
    const res = await fetch('/api/solve-binary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: els.solverQuestion.value,
        variant: els.solverVariant.value,
        array: els.solverArray.value,
        target: els.solverTarget.value,
        language: els.solverLanguage.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not solve binary search question.');
    }
    renderSolverResult(data);
    playTone(587.33, 0.09);
  } catch (err) {
    showSolverError(err.message || 'Failed to solve binary search question.');
  } finally {
    els.solverLoading.hidden = true;
    els.solverSubmitBtn.disabled = false;
  }
}

function openSolverScreen() {
  showSolverError('');
  showScreen('solver');
  els.solverQuestion.focus();
}

async function initApp() {
  showScreen('start');
  state.chatVoiceController = createSpeechController({
    btnEl: els.chatVoiceBtn,
    iconEl: els.chatVoiceIcon,
    labelEl: els.chatVoiceLabel,
    panelEl: els.voicePanel,
    statusEl: els.voiceStatusBadge,
    previewEl: els.voiceLivePreview,
    textareaEl: els.freechatInput,
    charCounterEl: els.freechatCharCounter,
    maxChars: 6000,
    onCommand: (cmd, currentText) => {
      if (cmd === 'clear_input') {
        els.freechatInput.value = '';
        updateFreeChatUiState();
        return;
      }
      if (cmd === 'clear_chat') {
        resetFreeChat();
        return;
      }
      if (cmd === 'analyze_solution') {
        state.chatVoiceController.stop();
        const lastUserTurn = [...state.chatHistory].reverse().find((m) => m.role === 'user');
        const targetSolution = currentText.trim() || lastUserTurn?.text || '';
        if (!targetSolution) {
          showFreeChatError('Speak or paste your solution first, then say "analyze solution".');
          return;
        }
        submitFreeChat({ message: targetSolution, mode: 'analyze_solution' });
        return;
      }
      if (cmd === 'send') {
        state.chatVoiceController.stop();
        if (currentText.trim()) {
          submitFreeChat({ message: currentText, mode: 'chat' });
        }
      }
    },
  });

  state.arenaVoiceController = createSpeechController({
    btnEl: els.arenaVoiceBtn,
    iconEl: els.arenaVoiceIcon,
    labelEl: els.arenaVoiceLabel,
    panelEl: null,
    statusEl: els.arenaVoiceStatus,
    previewEl: els.arenaVoiceStatus,
    textareaEl: els.input,
    charCounterEl: els.charCounter,
    maxChars: 1500,
    onCommand: (cmd, currentText) => {
      if (cmd === 'clear_input') {
        els.input.value = '';
        updateInputState();
        return;
      }
      if (cmd === 'send' || cmd === 'analyze_solution') {
        state.arenaVoiceController.stop();
        if (currentText.trim() && !state.loading && !state.finished) {
          submitTurn({ message: currentText, showSolution: false, isRetry: false });
        }
      }
    },
  });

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
  els.themeToggleIcon.replaceChildren(createSvgIcon(state.darkMode ? 'sun' : 'moon', 18));
});

els.soundToggleBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  els.soundToggleBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  els.soundToggleLabel.textContent = state.soundEnabled ? 'Sound: On' : 'Sound: Off';
  els.soundToggleIcon.replaceChildren(createSvgIcon(state.soundEnabled ? 'volumeOn' : 'volumeOff', 18));
  if (state.soundEnabled) playTone(523.25, 0.09);
});

els.navHomeBtn.addEventListener('click', () => showScreen('start'));
els.navSolverBtn.addEventListener('click', openSolverScreen);
els.navChatBtn.addEventListener('click', openFreeChatScreen);
els.navBuilderBtn.addEventListener('click', () => {
  showBuilderError('');
  showScreen('builder');
  els.builderProblemText.focus();
});

els.openSolverBtn.addEventListener('click', openSolverScreen);
els.openBuilderBtn.addEventListener('click', () => {
  showBuilderError('');
  showScreen('builder');
  els.builderProblemText.focus();
});
els.arenaOpenSolverBtn.addEventListener('click', openSolverScreen);
els.openFreechatBtn.addEventListener('click', openFreeChatScreen);

els.builderBackBtn.addEventListener('click', () => showScreen('start'));

els.trySampleBtn.addEventListener('click', () => {
  els.builderProblemText.value =
    'Consider the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56] (0-based indices). Explain how Binary Search locates target 31, including initial low/high, each mid index and value, boundary updates, final index, and number of middle elements inspected.';
  els.builderLanguage.value = 'Pseudocode';
  els.builderDifficulty.value = 'Beginner';
  els.builderType.value = 'explain';
  els.builderCharCounter.textContent = `${els.builderProblemText.value.length} / 4000`;
  showBuilderError('');
});

els.builderProblemText.addEventListener('input', () => {
  els.builderCharCounter.textContent = `${els.builderProblemText.value.length} / 4000`;
});

els.builderForm.addEventListener('submit', (e) => {
  e.preventDefault();
  handleCreateOwnProblem();
});

els.solverPresets.addEventListener('click', (event) => {
  const chip = event.target.closest('.starter-chip');
  if (!chip) return;
  els.solverVariant.value = chip.dataset.variant || 'auto';
  els.solverArray.value = chip.dataset.array || '';
  els.solverTarget.value = chip.dataset.target || '';
  els.solverQuestion.value = chip.dataset.question || '';
  solveBinaryFromForm();
});

els.solverForm.addEventListener('submit', (event) => {
  event.preventDefault();
  solveBinaryFromForm();
});

els.solverReplayPlayBtn.addEventListener('click', toggleSolverReplay);
els.solverReplayNextBtn.addEventListener('click', () => {
  if (state.solverReplayTimer) {
    clearInterval(state.solverReplayTimer);
    state.solverReplayTimer = null;
    setSolverReplayPlayButton('play');
  }
  advanceSolverReplay();
});

els.freechatInput.addEventListener('input', () => {
  els.freechatCharCounter.textContent = `${els.freechatInput.value.length} / 6000`;
});

els.freechatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    els.freechatForm.requestSubmit();
  }
});

els.freechatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitFreeChat({ message: els.freechatInput.value, mode: 'chat' });
});

els.chatAnalyzeBtn.addEventListener('click', () => {
  const lastUserTurn = [...state.chatHistory].reverse().find((m) => m.role === 'user');
  const message = els.freechatInput.value.trim() || lastUserTurn?.text || '';
  submitFreeChat({ message, mode: 'analyze_solution' });
});

els.chatClearBtn.addEventListener('click', resetFreeChat);

els.chatSpeakToggle.addEventListener('click', () => {
  state.chatAutoSpeak = !state.chatAutoSpeak;
  els.chatSpeakToggle.setAttribute('aria-pressed', String(state.chatAutoSpeak));
  els.chatSpeakLabel.textContent = state.chatAutoSpeak ? 'Read Aloud: On' : 'Read Aloud: Off';
  if (!state.chatAutoSpeak && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
});

els.freechatDismissErrorBtn.addEventListener('click', () => showFreeChatError(''));

els.chatStarterChips.addEventListener('click', (event) => {
  const chip = event.target.closest('.starter-chip');
  if (!chip) return;
  const promptText = chip.dataset.prompt || '';
  const mode = chip.dataset.mode || 'chat';
  if (promptText.endsWith('\n\n')) {
    els.freechatInput.value = promptText;
    updateFreeChatUiState();
    els.freechatInput.focus();
    return;
  }
  submitFreeChat({ message: promptText, mode });
});

els.chatVoiceBtn.addEventListener('click', () => state.chatVoiceController?.toggle());
els.arenaVoiceBtn.addEventListener('click', () => state.arenaVoiceController?.toggle());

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
    setReplayPlayButton('play');
  }
  advanceReplay();
});

els.changeQuestBtn.addEventListener('click', resetRunToQuestPicker);
els.topResetBtn.addEventListener('click', resetRunToQuestPicker);
els.newRunBtn.addEventListener('click', resetRunToQuestPicker);

initApp();
