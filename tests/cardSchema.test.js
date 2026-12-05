import { describe, expect, it } from 'vitest';
import {
  formatCardForPrompt,
  toPublicCard,
  validateCard,
} from '../lib/cardSchema.js';
import {
  BINARY_SEARCH_CARD,
  CPP_POINTER_BASICS_CARD,
  JAVA_ARRAY_SUM_CARD,
  PYTHON_REVERSE_STRING_CARD,
  SAMPLE_CARDS,
} from '../lib/sampleCards.js';

describe('cardSchema and built-in sample cards', () => {
  it('validates all four built-in sample cards', () => {
    expect(SAMPLE_CARDS).toHaveLength(4);
    for (const card of SAMPLE_CARDS) {
      const validated = validateCard(card);
      expect(validated.id).toBe(card.id);
      expect(validated.rubric.length).toBeGreaterThan(0);
    }
    expect(BINARY_SEARCH_CARD.language).toBe('Pseudocode');
    expect(PYTHON_REVERSE_STRING_CARD.language).toBe('Python');
    expect(CPP_POINTER_BASICS_CARD.language).toBe('C++');
    expect(JAVA_ARRAY_SUM_CARD.language).toBe('Java');
  });

  it('rejects missing required fields or invalid problem_type', () => {
    expect(() => validateCard(null)).toThrow();
    expect(() =>
      validateCard({ ...PYTHON_REVERSE_STRING_CARD, reference_answer: '' })
    ).toThrow(/reference_answer/i);
    expect(() =>
      validateCard({ ...PYTHON_REVERSE_STRING_CARD, problem_type: 'quiz' })
    ).toThrow(/problem_type/i);
    expect(() =>
      validateCard({ ...PYTHON_REVERSE_STRING_CARD, rubric: [] })
    ).toThrow(/rubric/i);
  });

  it('toPublicCard strips reference_answer, final_answer_facts, key_facts, and trace_table', () => {
    const pub = toPublicCard(BINARY_SEARCH_CARD);
    const serialized = JSON.stringify(pub);
    expect(serialized).not.toContain('reference_answer');
    expect(serialized).not.toContain('final_answer_facts');
    expect(serialized).not.toContain('key_facts');
    expect(serialized).not.toContain('Target found');
    expect(pub.has_trace_replay).toBe(true);
    expect(pub.rubric.every((r) => typeof r.requirement === 'string' && !('key_facts' in r))).toBe(
      true
    );
  });

  it('formatCardForPrompt excludes reference_answer unless includeSolution=true', () => {
    const noSol = formatCardForPrompt(PYTHON_REVERSE_STRING_CARD, { includeSolution: false });
    expect(noSol).not.toContain('Reference Answer:');
    expect(noSol).not.toContain('Protected Answer Facts:');

    const withSol = formatCardForPrompt(PYTHON_REVERSE_STRING_CARD, { includeSolution: true });
    expect(withSol).toContain('Reference Answer:');
    expect(withSol).toContain('Protected Answer Facts:');
  });
});
