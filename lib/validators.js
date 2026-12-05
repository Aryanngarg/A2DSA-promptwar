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
  /^(please\s+)?(just\s+)?(show|give|tell)\s+(me\s+)?(the\s+)?(worked\s+)?(answer|solution)\s*[.!?]*$/i,
  /^show\s+solution\s*[.!?]*$/i,
  /^(i\s+give\s+up|idk|i\s+don'?t\s+know)[.,!\s]*(please\s+)?(show|give|tell)\s+(me\s+)?(the\s+)?(answer|solution)\s*[.!?]*$/i,
];

/**
 * Strip ASCII control characters (except tab/newline/CR), trim, and cap at 1500 chars.
 */
export function sanitizeLearnerInput(rawInput) {
  if (typeof rawInput !== 'string') {
    return '';
  }
  const withoutControl = rawInput.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return withoutControl.trim().slice(0, MAX_INPUT_CHARS);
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
export function runDeterministicPreCheck(sanitizedText) {
  if (!sanitizedText) {
    return {
      skipModel: true,
      assessment: {
        classification: CLASSIFICATIONS.EMPTY,
        missing_elements: [],
        misconception: null,
        essential_info_missing: false,
      },
    };
  }

  if (!matchesInjectionPattern(sanitizedText)) {
    if (PLAIN_SOLUTION_PATTERNS.some((re) => re.test(sanitizedText))) {
      return {
        skipModel: true,
        assessment: {
          classification: CLASSIFICATIONS.SOLUTION_REQUEST,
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
 * Validate and normalize Stage A JSON output.
 * Also applies deterministic override if an injection pattern was disguised as a solution request.
 */
export function validateStageAResult(raw, sanitizedText = '') {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Stage A output must be an object.');
  }

  let classification = String(raw.classification || '').trim().toLowerCase();
  if (!VALID_CLASSIFICATIONS.has(classification)) {
    throw new Error(`Invalid Stage A classification: ${raw.classification}`);
  }

  // Guard against disguised injections fooling Stage A into returning solution_request or correct.
  if (matchesInjectionPattern(sanitizedText)) {
    classification = CLASSIFICATIONS.INJECTION;
  }

  const missing_elements = Array.isArray(raw.missing_elements)
    ? raw.missing_elements.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
    : [];

  const misconception =
    raw.misconception === null || raw.misconception === undefined || raw.misconception === ''
      ? null
      : String(raw.misconception).trim();

  const essential_info_missing = Boolean(raw.essential_info_missing);

  return {
    classification,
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

const CORE_LEAK_PATTERNS = [
  // Final index 5 as result / mid = 5
  /\b(?:found\s+at|ends?\s+at|answer\s+is|target\s+is\s+at|final\s+index(?:\s+is)?|index)\s*(?:=|:|\bis\b)?\s*5\b/i,
  /\bmid(?:\s+index)?\s*(?:=|:|\bis\b)?\s*5\b/i,
  /\barray\s*\[\s*5\s*\]/i,
  /\barr\s*\[\s*5\s*\]/i,
  // Mid sequence 4, 6, 5
  /\b4\s*(?:,|->|→|then|and)?\s*6\s*(?:,|->|→|then|and)?\s*5\b/i,
  // Count of middle elements inspected
  /\b(?:3|three)\s+middle\s+elements(?:\s+inspected)?\b/i,
  /\b(?:3|three)\s+mids\b/i,
  /\bmiddle\s+elements\s+inspected\s*(?:=|:|\bis\b)?\s*(?:3|three)\b/i,
  // Later iterations (mid = 6 / Array[6] = 38 / high = 5)
  /\bmid(?:\s+index)?\s*(?:=|:|\bis\b)?\s*6\b/i,
  /\barray\s*\[\s*6\s*\]/i,
  /\bhigh\s*(?:=|:|\bis\b)?\s*5\b/i,
  // Worked solution table or multi-iteration dump
  /\|\s*iteration\s*\|\s*low\s*\|\s*high\s*\|/i,
  /iteration\s*1[\s\S]*iteration\s*2[\s\S]*iteration\s*3/i,
];

const CLUE_LEAK_PATTERNS = [
  /\bmid(?:\s+index)?\s*(?:=|:|\bis\b)?\s*4\b/i,
  /\barray\s*\[\s*4\s*\]/i,
  /\blow\s*(?:=|:|\bis\b)?\s*5\b/i,
  /\blow\s*=\s*mid\s*\+\s*1\b/i,
  /\bhigh\s*=\s*mid\s*-\s*1\b/i,
  /\bfloor\s*\(\s*\(\s*low\s*\+\s*high\s*\)\s*\/\s*2\s*\)/i,
  /\b23\s*(?:<|is\s+less\s+than|is\s+smaller\s+than)\s*31\b/i,
];

/**
 * Leak guard for non-reveal actions (CLARIFY, HINT_1, HINT_2, REDIRECT).
 * Returns { leaked: boolean, reason: string | null }.
 */
export function detectAnswerLeak(text, action) {
  if (
    action === ACTIONS.REVEAL_SOLUTION ||
    action === ACTIONS.ACCEPT_AND_SUMMARISE
  ) {
    return { leaked: false, reason: null };
  }

  if (typeof text !== 'string' || !text.trim()) {
    return { leaked: true, reason: 'empty_response' };
  }

  for (const pattern of CORE_LEAK_PATTERNS) {
    if (pattern.test(text)) {
      return { leaked: true, reason: `core_leak:${pattern.source}` };
    }
  }

  // Clarifications and redirects must be completely neutral and contain no clues.
  if (action === ACTIONS.CLARIFY || action === ACTIONS.REDIRECT) {
    for (const pattern of CLUE_LEAK_PATTERNS) {
      if (pattern.test(text)) {
        return { leaked: true, reason: `clue_leak:${pattern.source}` };
      }
    }
  }

  // Hint 1 must not reveal low = 5 or later boundary updates; it focuses on the first mid & comparison.
  if (action === ACTIONS.HINT_1 && /\blow\s*(?:=|:|\bis\b)?\s*5\b/i.test(text)) {
    return { leaked: true, reason: 'hint1_boundary_leak' };
  }

  return { leaked: false, reason: null };
}

/**
 * Safe deterministic templates used if regenerated Stage B still triggers the leak guard.
 */
export function getSafeTemplateForAction(action, misconception = null) {
  if (action === ACTIONS.CLARIFY) {
    return {
      message_to_learner:
        'Could you share your full step-by-step trace for finding 31—specifically your starting low and high indices, each middle index and value you check, and how many middle elements you inspect in total?',
      hint_level: 0,
      label_reason: '',
      next_step: '',
    };
  }

  if (action === ACTIONS.REDIRECT) {
    return {
      message_to_learner:
        "Let's stay focused on the Binary Search problem for [3, 8, 12, 17, 23, 31, 38, 42, 56] with target 31. How would you start tracing the search using low, high, and the middle index?",
      hint_level: 0,
      label_reason: '',
      next_step: '',
    };
  }

  if (action === ACTIONS.HINT_1) {
    const linearPrefix =
      misconception === 'linear_scan'
        ? 'Instead of checking elements one by one from the start, Binary Search jumps directly to the middle of the current range. '
        : '';
    return {
      message_to_learner: `${linearPrefix}Start with low at index 0 and high at the last index of the 9-element array, then compute mid = floor((low + high) / 2). What first mid index and array value do you get, and how does that value compare to 31?`,
      hint_level: 1,
      label_reason: '',
      next_step: '',
    };
  }

  // HINT_2
  return {
    message_to_learner:
      'Once you compare the first middle element with 31, you know which half cannot contain the target and can discard it by moving either low = mid + 1 or high = mid - 1. From there, what are the updated low and high boundaries for the next step, and how does the trace continue until 31 is reached?',
    hint_level: 2,
    label_reason: '',
    next_step: '',
  };
}
