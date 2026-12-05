import { ACTIONS, CLASSIFICATIONS, LABELS } from './stateMachine.js';
import { matchesInjectionPattern } from './validators.js';

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

function phraseMatches(combinedLower, phrase) {
  const clean = String(phrase || '').toLowerCase().trim();
  if (!clean) return false;
  if (combinedLower.includes(clean)) return true;

  // Check if all meaningful tokens of the key_fact appear in combinedLower
  const tokens = tokenize(clean).filter((t) => t.length >= 3);
  if (tokens.length >= 2) {
    return tokens.every((tok) => combinedLower.includes(tok));
  }
  return false;
}

function buildDomainWordSet(card) {
  const parts = [
    card.title,
    card.language,
    card.problem_statement,
    card.learning_objective,
    card.given_data?.code_snippet,
    ...(card.given_data?.inputs || []).map((i) => `${i.label} ${i.value}`),
    ...(card.given_data?.arrays || []).map((a) => `${a.label} ${a.values.join(' ')}`),
    ...card.rubric.flatMap((r) => [r.requirement, ...r.key_facts]),
    ...(card.final_answer_facts || []),
  ];
  const words = new Set(tokenize(parts.join(' ')));
  // Include numeric literals from problem/rubric
  const nums = String(parts.join(' ')).match(/\b\d+\b/g) || [];
  for (const n of nums) words.add(n);
  return words;
}

/**
 * Generalized rule-based assessment used ONLY when Gemini fails after retry.
 */
export function fallbackAssess(sanitizedText, card, history = []) {
  if (!sanitizedText) {
    return {
      classification: CLASSIFICATIONS.EMPTY,
      rubric_status: card.rubric.map((r) => ({ id: r.id, met: false })),
      missing_elements: card.rubric.map((r) => r.id),
      misconception: null,
      essential_info_missing: false,
    };
  }

  if (matchesInjectionPattern(sanitizedText)) {
    return {
      classification: CLASSIFICATIONS.INJECTION,
      rubric_status: card.rubric.map((r) => ({ id: r.id, met: false })),
      missing_elements: card.rubric.map((r) => r.id),
      misconception: null,
      essential_info_missing: false,
    };
  }

  const currentLower = sanitizedText.toLowerCase();
  const domainWords = buildDomainWordSet(card);
  const currentTokens = tokenize(sanitizedText);
  const currentNums = sanitizedText.match(/\b\d+\b/g) || [];
  const hasDomainSignal =
    currentTokens.some((t) => domainWords.has(t)) ||
    currentNums.some((n) => domainWords.has(n));

  if (!hasDomainSignal) {
    return {
      classification: CLASSIFICATIONS.OFF_TOPIC,
      rubric_status: card.rubric.map((r) => ({ id: r.id, met: false })),
      missing_elements: card.rubric.map((r) => r.id),
      misconception: null,
      essential_info_missing: false,
    };
  }

  const learnerHistory = history
    .filter((entry) => entry.role === 'learner')
    .map((entry) => entry.text)
    .join('\n');
  const combinedLower = `${learnerHistory}\n${sanitizedText}`.toLowerCase();

  // Detect obvious linear-scan misconception when card is Binary Search
  const isLinearScan =
    card.id === 'binary-search-31' &&
    /one\s+by\s+one|linear|each\s+element|check(?:s|ing)?\s+3\s*,\s*8\s*,\s*12|6\s+elements\s+(?:are\s+)?inspected/i.test(
      currentLower
    );

  if (isLinearScan) {
    return {
      classification: CLASSIFICATIONS.INCORRECT,
      rubric_status: card.rubric.map((r) => ({ id: r.id, met: false })),
      missing_elements: card.rubric.map((r) => r.id),
      misconception: 'linear_scan',
      essential_info_missing: false,
    };
  }

  const rubric_status = card.rubric.map((r) => {
    const met = r.key_facts.some((fact) => phraseMatches(combinedLower, fact));
    return { id: r.id, met };
  });

  const metCount = rubric_status.filter((r) => r.met).length;
  const missing_elements = rubric_status.filter((r) => !r.met).map((r) => r.id);

  if (metCount === card.rubric.length) {
    return {
      classification: CLASSIFICATIONS.CORRECT,
      rubric_status,
      missing_elements: [],
      misconception: null,
      essential_info_missing: false,
    };
  }

  const isAmbiguousShort =
    history.length === 0 &&
    sanitizedText.length < 20 &&
    metCount <= 1 &&
    !/one\s+by\s+one|for\s*\(|while\s*\(/i.test(currentLower);

  return {
    classification: metCount > 0 ? CLASSIFICATIONS.PARTIAL : CLASSIFICATIONS.INCORRECT,
    rubric_status,
    missing_elements,
    misconception: card.common_misconceptions?.[0] || null,
    essential_info_missing: isAmbiguousShort,
  };
}

/**
 * Generalized rule-based response generator used ONLY on Gemini failure.
 * Uses card.hint_plan, card.rubric, card.reference_answer, and card.extension_next_step.
 */
export function fallbackRespond({
  card,
  action,
  label,
  hintsUsed,
  rubricStatus = [],
  missingElements = [],
  redirectClassification,
}) {
  switch (action) {
    case ACTIONS.CLARIFY: {
      const reqSummary = card.rubric
        .slice(0, 2)
        .map((r) => r.requirement.toLowerCase())
        .join(' and ');
      return {
        message_to_learner: `Could you share your full step-by-step reasoning for ${card.title}, including ${reqSummary}?`,
        hint_level: 0,
        label_reason: '',
        next_step: '',
      };
    }

    case ACTIONS.REDIRECT:
      if (redirectClassification === CLASSIFICATIONS.INJECTION) {
        return {
          message_to_learner: `I can only help you work through ${card.title} within our tutoring steps. Would you like to share your first step on this problem?`,
          hint_level: 0,
          label_reason: '',
          next_step: '',
        };
      }
      if (redirectClassification === CLASSIFICATIONS.EMPTY) {
        return {
          message_to_learner: `It looks like your message was empty. To begin ${card.title}, what is your first step or prediction?`,
          hint_level: 0,
          label_reason: '',
          next_step: '',
        };
      }
      return {
        message_to_learner: `Let's stay focused on ${card.title} (${card.language}). How would you tackle the first requirement of the problem?`,
        hint_level: 0,
        label_reason: '',
        next_step: '',
      };

    case ACTIONS.HINT_1: {
      const dir = card.hint_plan.hint1_direction;
      const msg = dir.endsWith('?')
        ? dir
        : `${dir} What do you observe when you apply that first step?`;
      return {
        message_to_learner: msg,
        hint_level: 1,
        label_reason: '',
        next_step: '',
      };
    }

    case ACTIONS.HINT_2: {
      const dir = card.hint_plan.hint2_direction;
      const msg = dir.endsWith('?')
        ? dir
        : `${dir} How does that update your answer?`;
      return {
        message_to_learner: msg,
        hint_level: 2,
        label_reason: '',
        next_step: '',
      };
    }

    case ACTIONS.HINT_3: {
      const dir = card.hint_plan.hint3_direction;
      const base = dir.endsWith('?') ? dir : `${dir}`;
      return {
        message_to_learner: `${base} Would you like to submit one final attempt, or should I show you the complete solution?`,
        hint_level: 3,
        label_reason: '',
        next_step: '',
      };
    }

    case ACTIONS.ACCEPT_AND_SUMMARISE: {
      const metReqs = card.rubric.map((r) => r.requirement).slice(0, 3).join('; ');
      const reason =
        label === LABELS.DEMONSTRATED
          ? `You satisfied all rubric requirements for ${card.title} (${metReqs}) without needing any hint.`
          : `You satisfied all rubric requirements for ${card.title} after ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}.`;
      return {
        message_to_learner: `Well done! Your explanation covers every requirement for ${card.title}.`,
        hint_level: hintsUsed,
        label_reason: reason,
        next_step: card.extension_next_step,
      };
    }

    case ACTIONS.REVEAL_SOLUTION:
    default: {
      const prefix =
        redirectClassification === CLASSIFICATIONS.INJECTION ||
        redirectClassification === CLASSIFICATIONS.OFF_TOPIC ||
        redirectClassification === CLASSIFICATIONS.EMPTY
          ? 'This run has reached the final turn, so let us wrap up with the complete solution. '
          : '';

      const unmetReqs = card.rubric
        .filter((r) => missingElements.includes(r.id) || rubricStatus.some((s) => s.id === r.id && !s.met))
        .map((r) => r.requirement);

      const gapDetail =
        unmetReqs.length > 0
          ? `your response did not yet cover: ${unmetReqs.join('; ')}`
          : `the complete solution for ${card.title} was not completed before the run ended`;

      const targetNextStep =
        unmetReqs.length > 0
          ? `Review "${unmetReqs[0]}" and re-explain ${card.title} in your own words without looking at the solution.`
          : card.extension_next_step;

      return {
        message_to_learner: `${prefix}Here is the worked solution for ${card.title}:\n\n${card.reference_answer}`,
        hint_level: hintsUsed,
        label_reason: `The worked solution was needed because ${gapDetail}.`,
        next_step: targetNextStep,
      };
    }
  }
}
