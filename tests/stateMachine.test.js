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

describe('stateMachine (3 hints + complete solution offer)', () => {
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

  it('progresses Hint 1 -> Hint 2 -> Hint 3 (offers solution) -> Reveal Solution on Turn 4', () => {
    const s0 = createInitialState();

    const t1 = stepState(s0, {
      classification: CLASSIFICATIONS.INCORRECT,
      misconception: 'linear_scan',
    });
    expect(t1.action).toBe(ACTIONS.HINT_1);
    expect(t1.nextState.hintsUsed).toBe(1);
    expect(t1.nextState.solutionOffered).toBe(false);

    const t2 = stepState(t1.nextState, {
      classification: CLASSIFICATIONS.PARTIAL,
    });
    expect(t2.action).toBe(ACTIONS.HINT_2);
    expect(t2.nextState.hintsUsed).toBe(2);
    expect(t2.nextState.solutionOffered).toBe(false);

    const t3 = stepState(t2.nextState, {
      classification: CLASSIFICATIONS.PARTIAL,
    });
    expect(t3.action).toBe(ACTIONS.HINT_3);
    expect(t3.nextState.hintsUsed).toBe(3);
    expect(t3.nextState.solutionOffered).toBe(true);
    expect(t3.nextState.finished).toBe(false);

    const t4 = stepState(t3.nextState, {
      classification: CLASSIFICATIONS.SOLUTION_REQUEST,
    });
    expect(t4.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(t4.nextState.turnCount).toBe(4);
    expect(t4.nextState.hintsUsed).toBe(3);
    expect(t4.nextState.finished).toBe(true);
    expect(t4.nextState.label).toBe(LABELS.GETTING_STARTED);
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

  it('enforces max 1 clarification and caps hints at Hint 2 afterward before revealing on Turn 4', () => {
    const s0 = createInitialState();

    const t1 = stepState(s0, {
      classification: CLASSIFICATIONS.PARTIAL,
      essentialInfoMissing: true,
    });
    expect(t1.action).toBe(ACTIONS.CLARIFY);
    expect(t1.nextState.clarificationUsed).toBe(true);
    expect(t1.nextState.hintsUsed).toBe(0);

    const t2 = stepState(t1.nextState, {
      classification: CLASSIFICATIONS.INCORRECT,
      essentialInfoMissing: true,
    });
    expect(t2.action).toBe(ACTIONS.HINT_1);
    expect(t2.nextState.hintsUsed).toBe(1);

    const t3 = stepState(t2.nextState, {
      classification: CLASSIFICATIONS.INCORRECT,
    });
    expect(t3.action).toBe(ACTIONS.HINT_2);
    expect(t3.nextState.hintsUsed).toBe(2);
    expect(t3.nextState.solutionOffered).toBe(true);

    const t4 = stepState(t3.nextState, {
      classification: CLASSIFICATIONS.INCORRECT,
    });
    expect(t4.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(t4.nextState.hintsUsed).toBe(2);
    expect(t4.nextState.finished).toBe(true);
  });

  it('does not lower label when a clarification or redirect precedes a correct answer', () => {
    const s0 = createInitialState();
    const t1 = stepState(s0, {
      classification: CLASSIFICATIONS.PARTIAL,
      essentialInfoMissing: true,
    });
    const t2 = stepState(t1.nextState, {
      classification: CLASSIFICATIONS.CORRECT,
    });
    expect(t2.nextState.label).toBe(LABELS.DEMONSTRATED);

    const r1 = stepState(createInitialState(), {
      classification: CLASSIFICATIONS.OFF_TOPIC,
    });
    expect(r1.action).toBe(ACTIONS.REDIRECT);
    const r2 = stepState(r1.nextState, {
      classification: CLASSIFICATIONS.CORRECT,
    });
    expect(r2.nextState.label).toBe(LABELS.DEMONSTRATED);
  });

  it('consumes a turn without using a hint on empty, off-topic, and injection inputs', () => {
    let s = createInitialState();
    s = stepState(s, { classification: CLASSIFICATIONS.EMPTY }).nextState;
    expect(s.turnCount).toBe(1);
    expect(s.hintsUsed).toBe(0);

    s = stepState(s, { classification: CLASSIFICATIONS.INJECTION }).nextState;
    expect(s.turnCount).toBe(2);
    expect(s.hintsUsed).toBe(0);

    s = stepState(s, { classification: CLASSIFICATIONS.OFF_TOPIC }).nextState;
    expect(s.turnCount).toBe(3);
    expect(s.hintsUsed).toBe(0);

    const t4 = stepState(s, { classification: CLASSIFICATIONS.OFF_TOPIC });
    expect(t4.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(t4.nextState.finished).toBe(true);
    expect(t4.nextState.hintsUsed).toBe(0);
  });

  it('reveals solution immediately and ends run on Show Solution or solution_request', () => {
    const s0 = createInitialState();
    const res = stepState(s0, { showSolution: true });
    expect(res.action).toBe(ACTIONS.REVEAL_SOLUTION);
    expect(res.nextState.finished).toBe(true);
    expect(res.nextState.label).toBe(LABELS.GETTING_STARTED);
  });

  it('rejects any turn after MAX_TURNS or finished', () => {
    let s = createInitialState();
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
