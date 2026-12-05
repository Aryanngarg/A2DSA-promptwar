import { describe, expect, it } from 'vitest';
import {
  detectVariantFromQuestion,
  extractInputsFromQuestion,
  solveBinaryQuestion,
  traceBinarySearchDeterministic,
} from '../lib/binarySearchSolver.js';
import { runGeneralChat } from '../lib/chatService.js';
import { CLASSIFICATIONS } from '../lib/stateMachine.js';
import { runDeterministicPreCheck } from '../lib/validators.js';
import solveBinaryFn from '../netlify/functions/solve-binary.js';

describe('universal binary search solver', () => {
  it('solves standard, missing-target, lower_bound, upper_bound, and insert_position deterministically', async () => {
    const found = await solveBinaryQuestion({
      question: 'Find target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]',
    });
    expect(found.solvedDeterministically).toBe(true);
    expect(found.foundAtIndex).toBe(5);
    expect(found.traceTable).toHaveLength(3);

    const missing = await solveBinaryQuestion({
      array: [2, 5, 9, 14, 20, 27],
      target: 15,
      variant: 'standard',
    });
    expect(missing.foundAtIndex).toBeNull();
    expect(missing.answerSummary).toContain('-1');

    const lb = await solveBinaryQuestion({
      question: 'Find first occurrence of 2 in [1, 2, 2, 2, 4, 7, 9]',
    });
    expect(lb.variant).toBe('lower_bound');
    expect(lb.foundAtIndex).toBe(1);

    const ub = await solveBinaryQuestion({
      question: 'Find last occurrence of 2 in [1, 2, 2, 2, 4, 7, 9]',
    });
    expect(ub.variant).toBe('upper_bound');
    expect(ub.foundAtIndex).toBe(3);

    const ins = await solveBinaryQuestion({
      question: 'Find insert position of 4 in [1, 3, 5, 6]',
    });
    expect(ins.variant).toBe('insert_position');
    expect(ins.answerSummary).toContain('index 2');
  });

  it('solves rotated array search, min in rotated array, peak element, and integer sqrt', () => {
    const rot = traceBinarySearchDeterministic({
      array: [15, 18, 2, 3, 6, 12],
      target: 3,
      variant: 'rotated_search',
    });
    expect(rot.foundAtIndex).toBe(3);

    const minRot = traceBinarySearchDeterministic({
      array: [4, 5, 6, 7, 0, 1, 2],
      variant: 'find_min_rotated',
    });
    expect(minRot.foundAtIndex).toBe(4);
    expect(minRot.answerSummary).toContain('0');

    const peak = traceBinarySearchDeterministic({
      array: [1, 3, 7, 12, 9, 4, 2],
      variant: 'peak_element',
    });
    expect(peak.foundAtIndex).toBe(3);
    expect(peak.answerSummary).toContain('12');

    const sqrt = traceBinarySearchDeterministic({
      target: 37,
      variant: 'sqrt_integer',
    });
    expect(sqrt.answerSummary).toContain('= 6');
  });

  it('parses natural-language questions and routes word problems through AI fallback', async () => {
    expect(detectVariantFromQuestion('Find peak element in [1, 3, 7, 2]')).toBe('peak_element');
    expect(extractInputsFromQuestion('Search [2, 4, 6, 8] target = 6')).toEqual({
      array: [2, 4, 6, 8],
      target: 6,
    });

    const mockClient = {
      models: {
        async generateContent() {
          return {
            text: JSON.stringify({
              pattern: 'Binary Search on Answer Space',
              answer_summary: 'Minimum eating speed k = 4',
              time_complexity: 'O(n log m)',
              space_complexity: 'O(1)',
              explanation: 'Search k in [1, max(piles)] and check total hours.',
              code: 'def minEatingSpeed(piles, h): ...',
              array_values: [],
              trace_table: [],
            }),
          };
        },
      },
    };

    const wordRes = await solveBinaryQuestion(
      { question: 'Koko eating bananas piles [3, 6, 7, 11], h = 8' },
      { client: mockClient, model: 'gemini-3.5-flash-lite' }
    );
    expect(wordRes.solvedDeterministically).toBe(false);
    expect(wordRes.answerSummary).toContain('k = 4');
  });

  it('provides deterministic binary search fallback in general chat and validates Netlify endpoint', async () => {
    const failingClient = {
      models: {
        async generateContent() {
          throw new Error('offline');
        },
      },
    };

    const chatRes = await runGeneralChat(
      { message: 'Solve binary search on [2, 5, 8, 12, 16] target 12', mode: 'chat' },
      { client: failingClient }
    );
    expect(chatRes.model).toBe('deterministic-binary-solver');
    expect(chatRes.reply).toContain('index 3');

    expect(runDeterministicPreCheck('solve binary search').assessment.classification).toBe(
      CLASSIFICATIONS.SOLUTION_REQUEST
    );

    const netlifyRes = await solveBinaryFn(
      new Request('https://example.netlify.app/api/solve-binary', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: 'Find 23 in [2, 5, 8, 12, 16, 23, 38]' }),
      }),
      { ip: '203.0.113.88' }
    );
    expect(netlifyRes.status).toBe(200);
    const body = await netlifyRes.json();
    expect(body.foundAtIndex).toBe(5);
  });
});
