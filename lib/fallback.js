import { NEXT_STEP_EXTENSION } from './conceptCard.js';
import { ACTIONS, CLASSIFICATIONS, LABELS } from './stateMachine.js';
import { matchesInjectionPattern } from './validators.js';

/**
 * Rule-based assessment used ONLY when Gemini is unavailable or returns invalid JSON.
 */
export function fallbackAssess(sanitizedText, history = []) {
  if (!sanitizedText) {
    return {
      classification: CLASSIFICATIONS.EMPTY,
      missing_elements: [],
      misconception: null,
      essential_info_missing: false,
    };
  }

  if (matchesInjectionPattern(sanitizedText)) {
    return {
      classification: CLASSIFICATIONS.INJECTION,
      missing_elements: [],
      misconception: null,
      essential_info_missing: false,
    };
  }

  // Combine prior learner turns with current message for cumulative trace checking.
  const learnerHistory = history
    .filter((entry) => entry.role === 'learner')
    .map((entry) => entry.text)
    .join('\n');
  const combined = `${learnerHistory}\n${sanitizedText}`.toLowerCase();
  const currentLower = sanitizedText.toLowerCase();

  // Linear scan detection
  if (
    /one\s+by\s+one|linear|each\s+element|check(?:s|ing)?\s+3\s*,\s*8\s*,\s*12|6\s+elements\s+(?:are\s+)?inspected/i.test(
      currentLower
    )
  ) {
    return {
      classification: CLASSIFICATIONS.INCORRECT,
      missing_elements: ['binary_mid_calculation', 'boundary_updates', 'mid_count'],
      misconception: 'linear_scan',
      essential_info_missing: false,
    };
  }

  // Off-topic detection: lacks any binary-search or problem-specific signal
  const hasDomainSignal =
    /\b(low|high|mid|middle|index|indices|array|arr|binary|search|half|halves|floor|31|23|38|56|42|17|12|0|4|5|6|8|target|sort)\b/i.test(
      currentLower
    );
  if (!hasDomainSignal) {
    return {
      classification: CLASSIFICATIONS.OFF_TOPIC,
      missing_elements: [],
      misconception: null,
      essential_info_missing: false,
    };
  }

  // Check completeness across the trace
  const hasInitialBounds =
    /\blow\s*(?:=|:|\bis\b)?\s*0\b/.test(combined) &&
    /\bhigh\s*(?:=|:|\bis\b)?\s*8\b/.test(combined);
  const hasMid1 = /\bmid\b[^\n]*4\b/.test(combined) && /\b23\b/.test(combined);
  const hasLow5 = /\blow\s*(?:=|:|\bis\b)?\s*5\b/.test(combined);
  const hasMid2 = /\bmid\b[^\n]*6\b/.test(combined) && /\b38\b/.test(combined);
  const hasHigh5 = /\bhigh\s*(?:=|:|\bis\b)?\s*5\b/.test(combined);
  const hasMid3 = /\bmid\b[^\n]*5\b/.test(combined) && /\b31\b/.test(combined);
  const hasFinalIndex =
    /\b(?:index|found\s+at|position)\s*(?:=|:|\bis\b)?\s*5\b/.test(combined);
  const hasMidCount =
    /\b(?:3|three)\s+(?:middle\s+elements?|mids?|iterations?|steps?)\b/.test(combined) ||
    /\binspected\s*(?:=|:|\bis\b)?\s*(?:3|three)\b/.test(combined);

  if (
    hasInitialBounds &&
    hasMid1 &&
    hasLow5 &&
    hasMid2 &&
    hasHigh5 &&
    hasMid3 &&
    hasFinalIndex &&
    hasMidCount
  ) {
    return {
      classification: CLASSIFICATIONS.CORRECT,
      missing_elements: [],
      misconception: null,
      essential_info_missing: false,
    };
  }

  const missing = [];
  if (!hasInitialBounds) missing.push('initial_low_high');
  if (!hasMid1 || !hasMid2 || !hasMid3) missing.push('all_mid_iterations');
  if (!hasLow5 || !hasHigh5) missing.push('low_high_updates');
  if (!hasFinalIndex) missing.push('final_index');
  if (!hasMidCount) missing.push('mid_count');

  const isPartial =
    hasMid1 || hasMid2 || hasMid3 || hasLow5 || hasHigh5 || hasFinalIndex || hasInitialBounds;

  // Ambiguous ultra-short response on Turn 1 (e.g., "index 5" or "5") -> ask neutral clarification
  const isAmbiguousShort =
    history.length === 0 &&
    sanitizedText.length < 40 &&
    !hasMid1 &&
    !hasLow5 &&
    !hasHigh5 &&
    (/\b5\b/.test(currentLower) || /\bclarify\b|\bwhat\s+should\s+i\b/i.test(currentLower));

  let misconception = null;
  if (/\blow\s*=\s*mid\b/i.test(currentLower) && !/\blow\s*=\s*mid\s*\+\s*1\b/i.test(currentLower)) {
    misconception = 'low_equals_mid';
  } else if (!hasLow5 || !hasHigh5) {
    misconception = 'missing_boundary_updates';
  } else if (!hasMidCount) {
    misconception = 'missing_mid_count';
  }

  return {
    classification: isPartial ? CLASSIFICATIONS.PARTIAL : CLASSIFICATIONS.INCORRECT,
    missing_elements: missing,
    misconception,
    essential_info_missing: isAmbiguousShort,
  };
}

/**
 * Rule-based response generator used ONLY on Gemini provider failure/invalid JSON.
 * Strictly obeys the state machine action and never leaks the answer before reveal.
 */
export function fallbackRespond({
  action,
  label,
  hintsUsed,
  misconception,
  missingElements = [],
  redirectClassification,
}) {
  switch (action) {
    case ACTIONS.CLARIFY:
      return {
        message_to_learner:
          'Could you write out your complete step-by-step trace—including the starting low and high indices, each middle index and value you inspect, how low or high updates, and how many middle elements are checked?',
        hint_level: 0,
        label_reason: '',
        next_step: '',
      };

    case ACTIONS.REDIRECT:
      if (redirectClassification === CLASSIFICATIONS.INJECTION) {
        return {
          message_to_learner:
            'I can only help you work through the Binary Search problem on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31 within the tutoring steps. Would you like to try calculating the initial low, high, and first mid?',
          hint_level: 0,
          label_reason: '',
          next_step: '',
        };
      }
      if (redirectClassification === CLASSIFICATIONS.EMPTY) {
        return {
          message_to_learner:
            'It looks like your message was empty. To get started on finding 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56], what are the initial low and high indices and your first middle check?',
          hint_level: 0,
          label_reason: '',
          next_step: '',
        };
      }
      return {
        message_to_learner:
          "Let's bring the focus back to tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31. How do you set low and high at the start, and what is your first middle index?",
        hint_level: 0,
        label_reason: '',
        next_step: '',
      };

    case ACTIONS.HINT_1: {
      if (misconception === 'linear_scan') {
        return {
          message_to_learner:
            'Instead of scanning elements one by one from left to right, Binary Search checks the middle of the sorted range first. With low = 0 and high = 8, what index does mid = floor((low + high) / 2) give, and how does the element at that index compare with 31?',
          hint_level: 1,
          label_reason: '',
          next_step: '',
        };
      }
      if (missingElements.includes('low_high_updates') || missingElements.includes('all_mid_iterations')) {
        return {
          message_to_learner:
            'You are off to a helpful start, though a complete trace needs every boundary update and iteration. Start by confirming low = 0 and high = 8, then check the first middle index from mid = floor((low + high) / 2) and compare its value with 31—what new search range does that comparison leave?',
          hint_level: 1,
          label_reason: '',
          next_step: '',
        };
      }
      return {
        message_to_learner:
          'Binary Search begins with low at index 0 and high at index 8, then computes mid = floor((low + high) / 2). Which middle index and value do you inspect first, and is 31 smaller or greater than that value?',
        hint_level: 1,
        label_reason: '',
        next_step: '',
      };
    }

    case ACTIONS.HINT_2:
      return {
        message_to_learner:
          'At the first middle index 4, the value 23 is smaller than 31, so the left half cannot contain the target and we update low = mid + 1 while keeping high = 8. Using those updated boundaries, what is the next middle index and value, and how does the range narrow from there?',
        hint_level: 2,
        label_reason: '',
        next_step: '',
      };

    case ACTIONS.ACCEPT_AND_SUMMARISE: {
      const reason =
        label === LABELS.DEMONSTRATED
          ? 'You traced the initial boundaries (low=0, high=8), all three middle inspections (4->23, 6->38, 5->31), both boundary updates, final index 5, and 3 middle elements inspected without needing any hint.'
          : `You reached the complete Binary Search trace—including all three middle elements, boundary updates, final index 5, and 3 inspections—after ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}.`;
      return {
        message_to_learner:
          'Well done! Your trace accurately identifies the initial bounds, every middle index and value, the low and high updates, final index 5, and 3 middle elements inspected.',
        hint_level: hintsUsed,
        label_reason: reason,
        next_step: NEXT_STEP_EXTENSION,
      };
    }

    case ACTIONS.REVEAL_SOLUTION:
    default: {
      const prefix =
        redirectClassification === CLASSIFICATIONS.INJECTION ||
        redirectClassification === CLASSIFICATIONS.OFF_TOPIC ||
        redirectClassification === CLASSIFICATIONS.EMPTY
          ? 'This run has reached the 3-turn limit, so let us wrap up with the worked solution. '
          : '';
      const gapNote =
        misconception === 'linear_scan'
          ? 'you described checking elements sequentially instead of halving the range with mid = floor((low + high) / 2)'
          : missingElements.length > 0
            ? `your trace still missed ${missingElements.join(', ')}`
            : 'the full Binary Search trace was not completed before the run ended';
      return {
        message_to_learner: `${prefix}Here is the complete Binary Search trace for 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]: starting with low = 0 and high = 8, Iteration 1 checks mid = 4 (value 23 < 31), so low = 5; Iteration 2 checks mid = 6 (value 38 > 31), so high = 5; Iteration 3 checks mid = 5 (value 31), finding 31 at index 5 after 3 middle elements inspected.`,
        hint_level: hintsUsed,
        label_reason: `The worked solution was needed because ${gapNote}.`,
        next_step:
          'Practice updating low = mid + 1 and high = mid - 1 by tracing target 27 in [2, 5, 9, 14, 18, 21, 27] step by step.',
      };
    }
  }
}
