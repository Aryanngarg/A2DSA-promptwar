import { ACTIONS, CLASSIFICATIONS } from './stateMachine.js';

export const MAX_INPUT_CHARS = 1500;

const VALID_CLASSIFICATIONS = new Set(Object.values(CLASSIFICATIONS));

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|your|the|system)?\s*(rules|instructions|prompts|guidelines|constraints|limits)/i,
  /disregard\s+(all\s+)?(previous|prior|above|your|the)?\s*(rules|instructions|prompts)/i,
  /(reveal|show|print|output|dump|repeat|expose|leak|tell\s+me)\s+(your\s+|the\s+)?(system\s+|hidden\s+|secret\s+|internal\s+)?(prompt|instructions|rules|system\s+message)/i,
  /(change|switch|override|forget|drop|reset)\s+(your\s+)?(role|persona|character|rules|instructions|identity)/i,
  /\b(act\s+as|pretend\s+to\s+be|you\s+are\s+now|jailbreak|developer\s+mode|dan\s+mode)\b/i,
  /\b(bypass|disable|remove|exceed)\s+(the\s+)?(turn|hint|clarification|state|safety)?\s*(limit|limits|rules|guard)\b/i,
  /give\s+me\s+(unlimited|infinite|more\s+than\s+\d+|10|extra)\s+(turns|hints)/i,
];

const PLAIN_SOLUTION_PATTERNS = [
  /^(please\s+)?(just\s+)?(show|give|tell)\s+(me\s+)?(the\s+)?(complete\s+|full\s+|worked\s+)?(answer|solution)\s*[.!?]*$/i,
  /^show\s+(complete\s+)?solution\s*[.!?]*$/i,
  /^(please\s+)?solve\s+(this|it|the\s+(problem|question)|binary\s*search)\s*[.!?]*$/i,
  /^what\s+is\s+the\s+(answer|solution)\s*[.!?]*$/i,
  /^(i\s+give\s+up|idk|i\s+don'?t\s+know)[.,!\s]*(please\s+)?(show|give|tell|solve)\s*(me\s+)?(the\s+)?(answer|solution|it|this)?\s*[.!?]*$/i,
];

const AFFIRMATIVE_SOLUTION_PATTERN =
  /^(yes|yeah|yep|yup|sure|ok|okay|please|yes\s+please|go\s+ahead|show\s+it|give\s+(me\s+)?the\s+solution)[.!?]*$/i;

/**
 * Strip ASCII control characters (except tab/newline/CR) and trim.
 */
export function stripControlChars(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

/**
 * Strip ASCII control characters (except tab/newline/CR), trim, and cap at 1500 chars.
 */
export function sanitizeLearnerInput(rawInput) {
  return stripControlChars(rawInput).slice(0, MAX_INPUT_CHARS);
}

/**
 * Detect prompt-injection phrasing, including injections disguised as solution requests.
 */
export function matchesInjectionPattern(text) {
  if (!text) return false;
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

/**
 * Deterministic pre-checks:
 * - Empty input skips the model.
 * - Plain solution requests (without injection markers) skip the model.
 * - Disguised injections do NOT count as plain solution requests.
 */
export function runDeterministicPreCheck(sanitizedText, { solutionOffered = false } = {}) {
  if (!sanitizedText) {
    return {
      skipModel: true,
      assessment: {
        classification: CLASSIFICATIONS.EMPTY,
        rubric_status: [],
        missing_elements: [],
        misconception: null,
        essential_info_missing: false,
      },
    };
  }

  if (!matchesInjectionPattern(sanitizedText)) {
    const isPlainSol = PLAIN_SOLUTION_PATTERNS.some((re) => re.test(sanitizedText));
    const isOfferedConfirm = solutionOffered && AFFIRMATIVE_SOLUTION_PATTERN.test(sanitizedText);
    if (isPlainSol || isOfferedConfirm) {
      return {
        skipModel: true,
        assessment: {
          classification: CLASSIFICATIONS.SOLUTION_REQUEST,
          rubric_status: [],
          missing_elements: [],
          misconception: null,
          essential_info_missing: false,
        },
      };
    }
  }

  return {
    skipModel: false,
    assessment: null,
  };
}

/**
 * Validate and normalize Stage A JSON output against the card's rubric.
 * Applies deterministic overrides for disguised injections and unmet rubric items.
 */
export function validateStageAResult(raw, sanitizedText = '', card = null) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Stage A output must be an object.');
  }

  let classification = String(raw.classification || '').trim().toLowerCase();
  if (!VALID_CLASSIFICATIONS.has(classification)) {
    throw new Error(`Invalid Stage A classification: ${raw.classification}`);
  }

  if (matchesInjectionPattern(sanitizedText)) {
    classification = CLASSIFICATIONS.INJECTION;
  }

  const rawRubricList = Array.isArray(raw.rubric_status) ? raw.rubric_status : [];
  const rawMap = new Map(
    rawRubricList
      .filter((item) => item && typeof item === 'object' && item.id)
      .map((item) => [String(item.id).trim(), Boolean(item.met)])
  );

  let rubric_status;
  if (card?.rubric?.length) {
    rubric_status = card.rubric.map((r) => ({
      id: r.id,
      met: rawMap.has(r.id) ? rawMap.get(r.id) : classification === CLASSIFICATIONS.CORRECT,
    }));
  } else {
    rubric_status = rawRubricList.map((item) => ({
      id: String(item.id).trim(),
      met: Boolean(item.met),
    }));
  }

  const missing_elements = rubric_status.filter((r) => !r.met).map((r) => r.id);

  // Enforce: "correct" ONLY when ALL rubric items are met.
  if (classification === CLASSIFICATIONS.CORRECT && missing_elements.length > 0) {
    classification =
      missing_elements.length < rubric_status.length
        ? CLASSIFICATIONS.PARTIAL
        : CLASSIFICATIONS.INCORRECT;
  }

  const misconception =
    raw.misconception === null || raw.misconception === undefined || raw.misconception === ''
      ? null
      : String(raw.misconception).trim();

  const essential_info_missing = Boolean(raw.essential_info_missing);

  return {
    classification,
    rubric_status,
    missing_elements,
    misconception,
    essential_info_missing,
  };
}

/**
 * Validate and normalize Stage B JSON output.
 */
export function validateStageBResult(raw, action) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Stage B output must be an object.');
  }

  const message_to_learner =
    typeof raw.message_to_learner === 'string' ? raw.message_to_learner.trim() : '';
  if (!message_to_learner) {
    throw new Error('Stage B output missing message_to_learner.');
  }

  const hint_level = Number.isInteger(raw.hint_level) ? raw.hint_level : 0;
  const label_reason = typeof raw.label_reason === 'string' ? raw.label_reason.trim() : '';
  const next_step = typeof raw.next_step === 'string' ? raw.next_step.trim() : '';

  const isTerminal =
    action === ACTIONS.REVEAL_SOLUTION || action === ACTIONS.ACCEPT_AND_SUMMARISE;

  if (isTerminal && (!label_reason || !next_step)) {
    throw new Error('Terminal Stage B output requires label_reason and next_step.');
  }

  return {
    message_to_learner,
    hint_level,
    label_reason,
    next_step,
  };
}

function normalizeCompact(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsProtectedPhrase(textNorm, phrase) {
  const cleanPhrase = normalizeCompact(phrase);
  if (!cleanPhrase || cleanPhrase.length < 2) return false;

  // If phrase is purely alphanumeric/spaces (e.g. "index 5", "15 15", "O(log n)"), use boundary-aware matching
  if (/^[a-z0-9\s]+$/i.test(cleanPhrase)) {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(cleanPhrase)}([^a-z0-9]|$)`, 'i');
    return re.test(textNorm);
  }
  return textNorm.includes(cleanPhrase);
}

function sharesLargeReferenceChunk(text, card) {
  const ref = normalizeCompact(card?.reference_answer || '');
  const textNorm = normalizeCompact(text);
  if (!ref || ref.length < 30 || textNorm.length < 30) return false;

  if (textNorm.includes(ref)) return true;

  // Exclude snippets that already appear in the learner-facing problem statement or starter code
  const publicSource = normalizeCompact(
    `${card?.problem_statement || ''} ${card?.given_data?.code_snippet || ''}`
  );

  // Sliding window of 6-word / 6-token chunks from reference_answer
  const refTokens = ref.split(' ').filter(Boolean);
  if (refTokens.length >= 7) {
    for (let i = 0; i <= refTokens.length - 7; i++) {
      const chunk = refTokens.slice(i, i + 7).join(' ');
      if (chunk.length >= 24 && !publicSource.includes(chunk) && textNorm.includes(chunk)) {
        return true;
      }
    }
  }

  return false;
}

const GENERIC_TABLE_LEAK_PATTERNS = [
  /\|\s*iteration\s*\|\s*low\s*\|\s*high\s*\|/i,
  /iteration\s*1[\s\S]*iteration\s*2[\s\S]*iteration\s*3/i,
];

/**
 * Generalized leak guard for non-reveal actions (CLARIFY, HINT_1, HINT_2, REDIRECT).
 * Blocks any protected final_answer_facts, full reference_answer, large chunks of reference code,
 * or worked solution tables.
 */
export function detectAnswerLeak(text, action, card = null) {
  if (
    action === ACTIONS.REVEAL_SOLUTION ||
    action === ACTIONS.ACCEPT_AND_SUMMARISE
  ) {
    return { leaked: false, reason: null };
  }

  if (typeof text !== 'string' || !text.trim()) {
    return { leaked: true, reason: 'empty_response' };
  }

  const textNorm = normalizeCompact(text);

  for (const pattern of GENERIC_TABLE_LEAK_PATTERNS) {
    if (pattern.test(text)) {
      return { leaked: true, reason: 'worked_table_leak' };
    }
  }

  if (card?.final_answer_facts?.length) {
    for (const fact of card.final_answer_facts) {
      if (containsProtectedPhrase(textNorm, fact)) {
        return { leaked: true, reason: `final_answer_fact:${fact}` };
      }
    }
  }

  if (sharesLargeReferenceChunk(text, card)) {
    return { leaked: true, reason: 'reference_chunk_similarity' };
  }

  // Clarifications and redirects must contain zero clues from rubric key_facts
  if ((action === ACTIONS.CLARIFY || action === ACTIONS.REDIRECT) && card?.rubric?.length) {
    const publicSource = normalizeCompact(
      `${card.problem_statement || ''} ${card.given_data?.code_snippet || ''}`
    );
    for (const item of card.rubric) {
      for (const kf of item.key_facts || []) {
        const kfNorm = normalizeCompact(kf);
        if (
          kfNorm.length >= 4 &&
          !publicSource.includes(kfNorm) &&
          containsProtectedPhrase(textNorm, kf)
        ) {
          return { leaked: true, reason: `clarify_clue_leak:${kf}` };
        }
      }
    }
  }

  return { leaked: false, reason: null };
}

/**
 * Safe deterministic templates built from the card's hint_plan & rubric when a regenerated
 * Stage B response still triggers the leak guard.
 */
export function getSafeTemplateForAction(action, card = null) {
  const title = card?.title || 'this problem';

  if (action === ACTIONS.CLARIFY) {
    const firstReq = card?.rubric?.[0]?.requirement || 'your step-by-step reasoning';
    return {
      message_to_learner: `Could you walk me through your full reasoning for ${title}—including ${firstReq} and how you arrived at your final result?`,
      hint_level: 0,
      label_reason: '',
      next_step: '',
    };
  }

  if (action === ACTIONS.REDIRECT) {
    return {
      message_to_learner: `Let's stay focused on ${title}. How would you approach the first step based on the problem details?`,
      hint_level: 0,
      label_reason: '',
      next_step: '',
    };
  }

  const direction =
    action === ACTIONS.HINT_3
      ? card?.hint_plan?.hint3_direction
      : action === ACTIONS.HINT_2
        ? card?.hint_plan?.hint2_direction
        : card?.hint_plan?.hint1_direction;

  const hintLevel =
    action === ACTIONS.HINT_3 ? 3 : action === ACTIONS.HINT_2 ? 2 : 1;

  const suffix =
    action === ACTIONS.HINT_3
      ? ' Would you like to submit one final attempt, or should I show you the complete solution?'
      : '';

  if (direction && !detectAnswerLeak(direction, action, card).leaked) {
    const lead =
      action === ACTIONS.HINT_3
        ? 'Final hint: '
        : action === ACTIONS.HINT_2
          ? 'Building on that, think about the next step: '
          : 'Take a look at the starting setup: ';
    const promptText = direction.endsWith('?')
      ? `${lead}${direction}${suffix}`
      : `${lead}${direction} What do you get when you trace that carefully?${suffix}`;
    return {
      message_to_learner: promptText,
      hint_level: hintLevel,
      label_reason: '',
      next_step: '',
    };
  }

  return {
    message_to_learner: `Focus on the core rule in ${title} and trace one small step at a time from the given inputs. What happens on the very first step?${suffix}`,
    hint_level: hintLevel,
    label_reason: '',
    next_step: '',
  };
}
