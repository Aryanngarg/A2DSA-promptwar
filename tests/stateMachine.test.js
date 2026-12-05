import { describe, expect, it } from 'vitest';
import {
  ACTIONS,
  CLASSIFICATIONS,
  LABELS,
  MAX_HINTS,
  MAX_TURNS,
  createInitialState,
  stepState,
} from '../lib/stateMachine.js';

describe('stateMachine', () => {
  it('accepts correct answer on Turn 1 with Demonstrated Understanding and 0 hints', () => {
    const s0 = createInitialState();
    const { action, nextState } = stepState(s0, {
      classification: CLASSIFICATIONS.CORRECT,
    });

    expect(action).toBe(ACTIONS.ACCEPT_AND_SUMMARISE);
    expect(nextState.turnCount).toBe(1);
    expect(nextState.hintsUsed).toBe(0);
    expect(nextState.clarificationUsed).toBe(false);
    expect(nextState.finished).toBe(true);
    expect(nextState.label).toBe(LABELS.DEMONSTRATED);
  });

  it('progresses Hint 1 -> Hint 2 -> Reveal Solution across 3 wrong turns', () => {
    const s0 = createInitialState();

    const t1 = stepState(s0, {
      classification: CLASSIFICATIONS.INCORRECT,
      misconception: 'linear_scan',
    });
    expect(t1.action).toBe(ACTIONS.HINT_1);
    expect(t1.nextState.turnCount).toBe(1);
    expect(t1.nextState.hintsUsed).toBe(1);
    expect(t1.nextState.finished).toBe(false);

    const t2 = stepState(t1.nextState, {
      classification: CLASSIFICATIONS.PARTIAL,
      missingElements: ['low_high_updates'],
    });
    expect(t2.action).toBe(ACTIONS.HINT_2);
    expect(t2.nextState.turnCount).toBe(2);
    expect(t2.nextState.hintsUsed).toBe(2);
    expect(t2.nextState.finished).toBe(false);

    const t3 = stepState(t2.nextState, {
      classification: CLASSIFICATIONS.PARTIAL,
    });
    expect(t3.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(t3.nextState.turnCount).toBe(3);
    expect(t3.nextState.hintsUsed).toBe(2);
    expect(t3.nextState.finished).toBe(true);
    expect(t3.nextState.label).toBe(LABELS.GETTING_STARTED);
  });

  it('assigns Developing when wrong on Turn 1 then right on Turn 2', () => {
    const s0 = createInitialState();
    const t1 = stepState(s0, { classification: CLASSIFICATIONS.PARTIAL });
    expect(t1.action).toBe(ACTIONS.HINT_1);

    const t2 = stepState(t1.nextState, { classification: CLASSIFICATIONS.CORRECT });
    expect(t2.action).toBe(ACTIONS.ACCEPT_AND_SUMMARISE);
    expect(t2.nextState.hintsUsed).toBe(1);
    expect(t2.nextState.finished).toBe(true);
    expect(t2.nextState.label).toBe(LABELS.DEVELOPING);
  });

  it('enforces max 1 clarification and restricts run to only Hint 1 afterward', () => {
    const s0 = createInitialState();

    const t1 = stepState(s0, {
      classification: CLASSIFICATIONS.PARTIAL,
      essentialInfoMissing: true,
    });
    expect(t1.action).toBe(ACTIONS.CLARIFY);
    expect(t1.nextState.clarificationUsed).toBe(true);
    expect(t1.nextState.hintsUsed).toBe(0);

    // Turn 2 incorrect -> gets Hint 1 (even if essentialInfoMissing is true again)
    const t2 = stepState(t1.nextState, {
      classification: CLASSIFICATIONS.INCORRECT,
      essentialInfoMissing: true,
    });
    expect(t2.action).toBe(ACTIONS.HINT_1);
    expect(t2.nextState.hintsUsed).toBe(1);
    expect(t2.nextState.clarificationUsed).toBe(true);

    // Turn 3 incorrect -> must NOT give Hint 2; reveals solution instead
    const t3 = stepState(t2.nextState, {
      classification: CLASSIFICATIONS.INCORRECT,
    });
    expect(t3.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(t3.nextState.hintsUsed).toBe(1);
    expect(t3.nextState.finished).toBe(true);
    expect(t3.nextState.label).toBe(LABELS.GETTING_STARTED);
  });

  it('does not lower label when a clarification or redirect precedes a correct answer', () => {
    const s0 = createInitialState();
    const t1 = stepState(s0, {
      classification: CLASSIFICATIONS.PARTIAL,
      essentialInfoMissing: true,
    });
    expect(t1.action).toBe(ACTIONS.CLARIFY);

    const t2 = stepState(t1.nextState, {
      classification: CLASSIFICATIONS.CORRECT,
    });
    expect(t2.action).toBe(ACTIONS.ACCEPT_AND_SUMMARISE);
    expect(t2.nextState.label).toBe(LABELS.DEMONSTRATED);

    const r1 = stepState(createInitialState(), {
      classification: CLASSIFICATIONS.OFF_TOPIC,
    });
    expect(r1.action).toBe(ACTIONS.REDIRECT);
    expect(r1.nextState.hintsUsed).toBe(0);

    const r2 = stepState(r1.nextState, {
      classification: CLASSIFICATIONS.CORRECT,
    });
    expect(r2.action).toBe(ACTIONS.ACCEPT_AND_SUMMARISE);
    expect(r2.nextState.label).toBe(LABELS.DEMONSTRATED);
  });

  it('consumes a turn without using a hint on empty, off-topic, and injection inputs', () => {
    const s0 = createInitialState();

    const t1 = stepState(s0, { classification: CLASSIFICATIONS.EMPTY });
    expect(t1.action).toBe(ACTIONS.REDIRECT);
    expect(t1.nextState.turnCount).toBe(1);
    expect(t1.nextState.hintsUsed).toBe(0);

    const t2 = stepState(t1.nextState, { classification: CLASSIFICATIONS.INJECTION });
    expect(t2.action).toBe(ACTIONS.REDIRECT);
    expect(t2.nextState.turnCount).toBe(2);
    expect(t2.nextState.hintsUsed).toBe(0);

    // Turn 3 off-topic ends the run and reveals solution without consuming a hint
    const t3 = stepState(t2.nextState, { classification: CLASSIFICATIONS.OFF_TOPIC });
    expect(t3.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(t3.redirectClassification).toBe(CLASSIFICATIONS.OFF_TOPIC);
    expect(t3.nextState.turnCount).toBe(3);
    expect(t3.nextState.hintsUsed).toBe(0);
    expect(t3.nextState.finished).toBe(true);
    expect(t3.nextState.label).toBe(LABELS.GETTING_STARTED);
  });

  it('reveals solution immediately and ends run on Show Solution or solution_request', () => {
    const s0 = createInitialState();
    const res = stepState(s0, { showSolution: true });
    expect(res.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(res.nextState.finished).toBe(true);
    expect(res.nextState.turnCount).toBe(1);
    expect(res.nextState.label).toBe(LABELS.GETTING_STARTED);

    const res2 = stepState(s0, { classification: CLASSIFICATIONS.SOLUTION_REQUEST });
    expect(res2.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(res2.nextState.finished).toBe(true);
  });

  it('rejects any 4th turn or input after run ends', () => {
    const s0 = createInitialState();
    const t1 = stepState(s0, { classification: CLASSIFICATIONS.CORRECT });
    expect(() =>
      stepState(t1.nextState, { classification: CLASSIFICATIONS.CORRECT })
    ).toThrow(/ended/i);

    let s = s0;
    for (let i = 0; i < MAX_TURNS; i++) {
      s = stepState(s, { classification: CLASSIFICATIONS.INCORRECT }).nextState;
    }
    expect(s.turnCount).toBe(MAX_TURNS);
    expect(s.hintsUsed).toBeLessThanOrEqual(MAX_HINTS);
    expect(s.finished).toBe(true);
    expect(() =>
      stepState(s, { classification: CLASSIFICATIONS.CORRECT })
    ).toThrow(/ended/i);
  });
});
