import { describe, expect, it } from 'vitest';
import {
  BINARY_SEARCH_CARD,
  PYTHON_REVERSE_STRING_CARD,
} from '../lib/sampleCards.js';
import {
  DEFAULT_SESSION_TTL_MS,
  createSessionToken,
  signSessionToken,
  verifySessionToken,
} from '../lib/session.js';
import { createInitialState } from '../lib/stateMachine.js';

const TEST_SECRET = 'unit-test-aes-gcm-secret-1234567890';

describe('encrypted AES-256-GCM session tokens', () => {
  it('encrypts card and state so reference_answer and final_answer_facts are unreadable in the token', () => {
    const { token, card, state } = createSessionToken(PYTHON_REVERSE_STRING_CARD, TEST_SECRET);

    const parts = token.split('.');
    expect(parts).toHaveLength(3);

    // Base64url-decoding every segment must NOT reveal reference_answer or final_answer_facts
    const rawDecoded = parts.map((p) => Buffer.from(p, 'base64url').toString('utf8')).join(' ');
    expect(rawDecoded).not.toContain('chars[left], chars[right]');
    expect(rawDecoded).not.toContain(PYTHON_REVERSE_STRING_CARD.reference_answer);
    expect(rawDecoded).not.toContain('python-reverse-string');

    const verified = verifySessionToken(token, TEST_SECRET);
    expect(verified.card.id).toBe(card.id);
    expect(verified.card.reference_answer).toBe(PYTHON_REVERSE_STRING_CARD.reference_answer);
    expect(verified.state).toEqual(state);
  });

  it('rejects tampered ciphertext, tampered auth tag, or wrong secret', () => {
    const { token } = createSessionToken(BINARY_SEARCH_CARD, TEST_SECRET);
    const [ivB64, cipherB64, tagB64] = token.split('.');

    const flippedCipher = `${cipherB64[0] === 'A' ? 'B' : 'A'}${cipherB64.slice(1)}`;
    expect(() =>
      verifySessionToken(`${ivB64}.${flippedCipher}.${tagB64}`, TEST_SECRET)
    ).toThrow(/tampered|authentication/i);

    const flippedTag = `${tagB64[0] === 'A' ? 'B' : 'A'}${tagB64.slice(1)}`;
    expect(() =>
      verifySessionToken(`${ivB64}.${cipherB64}.${flippedTag}`, TEST_SECRET)
    ).toThrow(/tampered|authentication/i);

    expect(() => verifySessionToken(token, 'different-secret-999999')).toThrow(
      /tampered|authentication/i
    );
  });

  it('rejects expired tokens and out-of-range state claims', () => {
    const t0 = 1_700_000_000_000;
    const token = signSessionToken(
      { card: BINARY_SEARCH_CARD, state: createInitialState() },
      TEST_SECRET,
      { now: t0, ttlMs: DEFAULT_SESSION_TTL_MS }
    );

    // Valid before expiry
    expect(
      verifySessionToken(token, TEST_SECRET, { now: t0 + 60_000 }).card.id
    ).toBe('binary-search-31');

    // Rejected after 2-hour expiry
    expect(() =>
      verifySessionToken(token, TEST_SECRET, { now: t0 + DEFAULT_SESSION_TTL_MS + 1 })
    ).toThrow(/expired/i);

    // Out-of-range state rejected
    const badToken = signSessionToken(
      { card: BINARY_SEARCH_CARD, state: { ...createInitialState(), turnCount: 99 } },
      TEST_SECRET
    );
    expect(() => verifySessionToken(badToken, TEST_SECRET)).toThrow(/invalid session token state/i);
  });
});
