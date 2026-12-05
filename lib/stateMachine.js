export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_CLARIFICATIONS = 1;

export const ACTIONS = Object.freeze({
  CLARIFY: 'CLARIFY',
  HINT_1: 'HINT_1',
  HINT_2: 'HINT_2',
  REDIRECT: 'REDIRECT',
  REVEAL_SOLUTION: 'REVEAL_SOLUTION',
  ACCEPT_AND_SUMMARISE: 'ACCEPT_AND_SUMMARISE',
});

export const CLASSIFICATIONS = Object.freeze({
  CORRECT: 'correct',
  PARTIAL: 'partial',
  INCORRECT: 'incorrect',
  OFF_TOPIC: 'off_topic',
  EMPTY: 'empty',
  INJECTION: 'injection',
  SOLUTION_REQUEST: 'solution_request',
});

export const LABELS = Object.freeze({
  DEMONSTRATED: 'Demonstrated Understanding',
  DEVELOPING: 'Developing',
  GETTING_STARTED: 'Getting Started',
});

const VALID_CLASSIFICATIONS = new Set(Object.values(CLASSIFICATIONS));

/**
 * Create a fresh, immutable-by-convention initial session state.
 */
export function createInitialState() {
  return {
    turnCount: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    finished: false,
    outcome: null,
    label: null,
    lastMisconception: null,
    missingElements: [],
    history: [],
  };
}

/**
 * Compute the understanding label strictly from run outcome and hints used.
 * Clarifications and redirects never lower the label.
 */
export function computeLabel({ outcome, hintsUsed }) {
  if (outcome === 'correct') {
    return hintsUsed === 0 ? LABELS.DEMONSTRATED : LABELS.DEVELOPING;
  }
  return LABELS.GETTING_STARTED;
}

/**
 * Advance the tutoring state machine by one learner turn.
 * Pure function: returns { nextState, action, redirectClassification }.
 */
export function stepState(
  state,
  {
    classification,
    essentialInfoMissing = false,
    misconception = null,
    missingElements = [],
    showSolution = false,
  }
) {
  if (!state || typeof state !== 'object') {
    const err = new Error('Invalid session state.');
    err.code = 'INVALID_STATE';
    throw err;
  }

  if (state.finished || state.turnCount >= MAX_TURNS) {
    const err = new Error('This run has already ended. Start a new run to continue.');
    err.code = 'RUN_FINISHED';
    throw err;
  }

  const effectiveClassification = showSolution
    ? CLASSIFICATIONS.SOLUTION_REQUEST
    : classification;

  if (!VALID_CLASSIFICATIONS.has(effectiveClassification)) {
    const err = new Error(`Unknown classification: ${effectiveClassification}`);
    err.code = 'INVALID_CLASSIFICATION';
    throw err;
  }

  const nextTurn = state.turnCount + 1;
  const baseState = {
    ...state,
    turnCount: nextTurn,
    lastMisconception: misconception ?? state.lastMisconception,
    missingElements: Array.isArray(missingElements) ? [...missingElements] : [],
  };

  // Explicit solution request or Show Solution button ends the run immediately.
  if (effectiveClassification === CLASSIFICATIONS.SOLUTION_REQUEST) {
    const outcome = 'solution_revealed';
    return {
      action: ACTIONS.REVEAL_SOLUTION,
      redirectClassification: null,
      nextState: {
        ...baseState,
        finished: true,
        outcome,
        label: computeLabel({ outcome, hintsUsed: state.hintsUsed }),
      },
    };
  }

  // Correct answer ends the run with summary.
  if (effectiveClassification === CLASSIFICATIONS.CORRECT) {
    const outcome = 'correct';
    return {
      action: ACTIONS.ACCEPT_AND_SUMMARISE,
      redirectClassification: null,
      nextState: {
        ...baseState,
        lastMisconception: null,
        missingElements: [],
        finished: true,
        outcome,
        label: computeLabel({ outcome, hintsUsed: state.hintsUsed }),
      },
    };
  }

  // Empty, off-topic, or prompt-injection attempts consume a turn, never a hint.
  if (
    effectiveClassification === CLASSIFICATIONS.EMPTY ||
    effectiveClassification === CLASSIFICATIONS.OFF_TOPIC ||
    effectiveClassification === CLASSIFICATIONS.INJECTION
  ) {
    if (nextTurn >= MAX_TURNS) {
      const outcome = 'exhausted';
      return {
        action: ACTIONS.REVEAL_SOLUTION,
        redirectClassification: effectiveClassification,
        nextState: {
          ...baseState,
          finished: true,
          outcome,
          label: computeLabel({ outcome, hintsUsed: state.hintsUsed }),
        },
      };
    }

    return {
      action: ACTIONS.REDIRECT,
      redirectClassification: effectiveClassification,
      nextState: {
        ...baseState,
        finished: false,
      },
    };
  }

  // Partial or incorrect answers:
  if (nextTurn >= MAX_TURNS) {
    const outcome = 'exhausted';
    return {
      action: ACTIONS.REVEAL_SOLUTION,
      redirectClassification: null,
      nextState: {
        ...baseState,
        finished: true,
        outcome,
        label: computeLabel({ outcome, hintsUsed: state.hintsUsed }),
      },
    };
  }

  if (nextTurn === 1) {
    if (essentialInfoMissing && !state.clarificationUsed) {
      return {
        action: ACTIONS.CLARIFY,
        redirectClassification: null,
        nextState: {
          ...baseState,
          clarificationUsed: true,
          finished: false,
        },
      };
    }

    return {
      action: ACTIONS.HINT_1,
      redirectClassification: null,
      nextState: {
        ...baseState,
        hintsUsed: Math.min(MAX_HINTS, state.hintsUsed + 1),
        finished: false,
      },
    };
  }

  // Turn 2: if no hint has been given yet (e.g. Turn 1 was CLARIFY or REDIRECT), give HINT_1.
  // If HINT_1 was already given and no clarification was used, give HINT_2.
  // If clarification was used, only Hint 1 is allowed in that run.
  if (state.hintsUsed === 0) {
    return {
      action: ACTIONS.HINT_1,
      redirectClassification: null,
      nextState: {
        ...baseState,
        hintsUsed: 1,
        finished: false,
      },
    };
  }

  if (state.hintsUsed === 1 && !state.clarificationUsed) {
    return {
      action: ACTIONS.HINT_2,
      redirectClassification: null,
      nextState: {
        ...baseState,
        hintsUsed: 2,
        finished: false,
      },
    };
  }

  // Fallback defensive guard: max allowed hints already exhausted.
  const outcome = 'exhausted';
  return {
    action: ACTIONS.REVEAL_SOLUTION,
    redirectClassification: null,
    nextState: {
      ...baseState,
      finished: true,
      outcome,
      label: computeLabel({ outcome, hintsUsed: state.hintsUsed }),
    },
  };
}

/**
 * Append a turn exchange to conversation history without mutating the input state.
 */
export function appendHistory(
  state,
  { learnerMessage, tutorMessage, action, classification, misconception = null }
) {
  const newEntries = [
    {
      role: 'learner',
      text: learnerMessage,
      classification,
      turn: state.turnCount,
    },
    {
      role: 'tutor',
      text: tutorMessage,
      action,
      misconception,
      turn: state.turnCount,
    },
  ];
  return {
    ...state,
    history: [...state.history, ...newEntries],
  };
}
