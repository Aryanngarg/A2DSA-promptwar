import { toPublicCard } from './cardSchema.js';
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
 * Execute one complete tutoring turn for ANY Concept Card encrypted inside the token.
 */
export async function processTurn(
  { token, message = '', showSolution = false },
  deps = {}
) {
  const secret = deps.secret || getSessionSecret();
  const { card, state } = verifySessionToken(token, secret, { now: deps.now });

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

  let assessment;
  let skipStageBModel = false;

  if (showSolution) {
    assessment = {
      classification: CLASSIFICATIONS.SOLUTION_REQUEST,
      rubric_status: card.rubric.map((r) => ({ id: r.id, met: false })),
      missing_elements: card.rubric.map((r) => r.id),
      misconception: null,
      essential_info_missing: false,
    };
  } else {
    const preCheck = runDeterministicPreCheck(sanitizedMessage, {
      solutionOffered: Boolean(state.solutionOffered),
    });
    if (preCheck.skipModel) {
      assessment = {
        ...preCheck.assessment,
        rubric_status: card.rubric.map((r) => ({ id: r.id, met: false })),
        missing_elements: card.rubric.map((r) => r.id),
      };
      if (assessment.classification === CLASSIFICATIONS.EMPTY) {
        skipStageBModel = true;
      }
    } else {
      try {
        const aiClient = ensureClient();
        assessment = await runStageA(
          {
            card,
            learnerMessage: sanitizedMessage,
            history: state.history,
            turnNumber: state.turnCount + 1,
          },
          { client: aiClient, model }
        );
      } catch (err) {
        console.error('[tutorService] Stage A fallback triggered:', err?.message || err);
        fallbackMode = true;
        assessment = fallbackAssess(sanitizedMessage, card, state.history);
      }
    }
  }

  const { action, nextState, redirectClassification } = stepState(state, {
    classification: assessment.classification,
    essentialInfoMissing: assessment.essential_info_missing,
    misconception: assessment.misconception,
    missingElements: assessment.missing_elements,
    showSolution: Boolean(showSolution),
  });

  let stageBResult;
  const stageBParams = {
    card,
    action,
    label: nextState.label,
    hintsUsed: nextState.hintsUsed,
    misconception: nextState.lastMisconception,
    missingElements: nextState.missingElements,
    rubricStatus: assessment.rubric_status,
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

  const newToken = signSessionToken({ card, state: finalState }, secret, { now: deps.now });

  const revealAllowed =
    finalState.finished &&
    (action === ACTIONS.REVEAL_SOLUTION || action === ACTIONS.ACCEPT_AND_SUMMARISE);

  return {
    token: newToken,
    card: toPublicCard(card),
    turnCount: finalState.turnCount,
    maxTurns: MAX_TURNS,
    hintsUsed: finalState.hintsUsed,
    maxHints: MAX_HINTS,
    clarificationUsed: finalState.clarificationUsed,
    solutionOffered: Boolean(finalState.solutionOffered),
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
          referenceAnswer: card.reference_answer,
          language: card.language,
          problemType: card.problem_type,
          solutionTable: card.given_data?.trace_table || null,
          finalResult: card.given_data?.final_result || null,
        }
      : null,
  };
}
