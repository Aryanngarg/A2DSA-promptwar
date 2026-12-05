import { PROBLEM, REFERENCE_STEPS } from './conceptCard.js';
import { fallbackAssess, fallbackRespond } from './fallback.js';
import { createDefaultGeminiClient, getGeminiModel, runStageA, runStageB } from './gemini.js';
import { getSessionSecret, signSessionToken, verifySessionToken } from './session.js';
import {
  ACTIONS,
  CLASSIFICATIONS,
  MAX_HINTS,
  MAX_TURNS,
  appendHistory,
  stepState,
} from './stateMachine.js';
import { runDeterministicPreCheck, sanitizeLearnerInput } from './validators.js';

/**
 * Execute one complete tutoring turn:
 * 1. Verify HMAC token & reject finished runs.
 * 2. Sanitize input & run deterministic pre-checks.
 * 3. Stage A assessment (Gemini or fallback on provider failure).
 * 4. Pure state machine step (code-enforced limits & labels).
 * 5. Stage B response (Gemini with leak guard, or fallback on provider failure).
 * 6. Sign updated state into a new HMAC token (never expose solution before reveal).
 */
export async function processTurn(
  { token, message = '', showSolution = false },
  deps = {}
) {
  const secret = deps.secret || getSessionSecret();
  const state = verifySessionToken(token, secret);

  if (state.finished || state.turnCount >= MAX_TURNS) {
    const err = new Error('This run has ended. Please start a new run.');
    err.code = 'RUN_FINISHED';
    err.statusCode = 409;
    throw err;
  }

  const sanitizedMessage = showSolution
    ? 'Show solution requested.'
    : sanitizeLearnerInput(message);

  let client = deps.geminiClient || null;
  let fallbackMode = false;
  const model = deps.model || getGeminiModel();

  const ensureClient = () => {
    if (!client) {
      client = createDefaultGeminiClient();
    }
    return client;
  };

  // Stage A: Deterministic pre-check -> Gemini Assess -> Fallback on provider error
  let assessment;
  let skipStageBModel = false;
  if (showSolution) {
    assessment = {
      classification: CLASSIFICATIONS.SOLUTION_REQUEST,
      missing_elements: [],
      misconception: null,
      essential_info_missing: false,
    };
  } else {
    const preCheck = runDeterministicPreCheck(sanitizedMessage);
    if (preCheck.skipModel) {
      assessment = preCheck.assessment;
      if (assessment.classification === CLASSIFICATIONS.EMPTY) {
        skipStageBModel = true;
      }
    } else {
      try {
        const aiClient = ensureClient();
        assessment = await runStageA(
          {
            learnerMessage: sanitizedMessage,
            history: state.history,
            turnNumber: state.turnCount + 1,
          },
          { client: aiClient, model }
        );
      } catch (err) {
        console.error('[tutorService] Stage A fallback triggered:', err?.message || err);
        fallbackMode = true;
        assessment = fallbackAssess(sanitizedMessage, state.history);
      }
    }
  }

  // State machine transition (enforced strictly in code)
  const { action, nextState, redirectClassification } = stepState(state, {
    classification: assessment.classification,
    essentialInfoMissing: assessment.essential_info_missing,
    misconception: assessment.misconception,
    missingElements: assessment.missing_elements,
    showSolution: Boolean(showSolution),
  });

  // Stage B: Gemini Respond -> Fallback on provider failure
  let stageBResult;
  const stageBParams = {
    action,
    label: nextState.label,
    hintsUsed: nextState.hintsUsed,
    misconception: nextState.lastMisconception,
    missingElements: nextState.missingElements,
    redirectClassification,
    history: state.history,
    learnerMessage: sanitizedMessage,
  };

  if (fallbackMode || skipStageBModel) {
    stageBResult = fallbackRespond(stageBParams);
  } else {
    try {
      const aiClient = ensureClient();
      stageBResult = await runStageB(stageBParams, { client: aiClient, model });
    } catch (err) {
      console.error('[tutorService] Stage B fallback triggered:', err?.message || err);
      fallbackMode = true;
      stageBResult = fallbackRespond(stageBParams);
    }
  }

  const finalState = appendHistory(nextState, {
    learnerMessage: sanitizedMessage || '(empty submission)',
    tutorMessage: stageBResult.message_to_learner,
    action,
    classification: assessment.classification,
    misconception: assessment.misconception,
  });

  const newToken = signSessionToken(finalState, secret);

  const revealAllowed =
    finalState.finished &&
    (action === ACTIONS.REVEAL_SOLUTION || action === ACTIONS.ACCEPT_AND_SUMMARISE);

  return {
    token: newToken,
    turnCount: finalState.turnCount,
    maxTurns: MAX_TURNS,
    hintsUsed: finalState.hintsUsed,
    maxHints: MAX_HINTS,
    clarificationUsed: finalState.clarificationUsed,
    finished: finalState.finished,
    action,
    classification: assessment.classification,
    tutorMessage: stageBResult.message_to_learner,
    fallbackMode,
    summary: revealAllowed
      ? {
          label: finalState.label,
          reason: stageBResult.label_reason,
          nextStep: stageBResult.next_step,
          outcome: finalState.outcome,
          solutionTable: REFERENCE_STEPS,
          finalResult: {
            target: PROBLEM.target,
            foundAtIndex: PROBLEM.expectedIndex,
            midsInspected: PROBLEM.midsInspected,
            searchSuccessful: true,
          },
        }
      : null,
  };
}
