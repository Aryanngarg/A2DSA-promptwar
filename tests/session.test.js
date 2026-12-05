import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  signSessionToken,
  verifySessionToken,
} from '../lib/session.js';
import { createInitialState } from '../lib/stateMachine.js';

const TEST_SECRET = 'unit-test-hmac-secret-1234567890';

describe('session HMAC tokens', () => {
  it('signs and verifies a fresh session token', () => {
    const { token, state } = createSessionToken(TEST_SECRET);
    const verified = verifySessionToken(token, TEST_SECRET);
    expect(verified).toEqual(state);
    expect(verified.turnCount).toBe(0);
    expect(verified.finished).toBe(false);
  });

  it('rejects tampered payload or tampered signature', () => {
    const { token } = createSessionToken(TEST_SECRET);
    const [payloadB64, sigB64] = token.split('.');

    // Tamper payload: decode, bump hintsUsed=0 & finished=false on a modified state, re-encode
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    decoded.state.turnCount = 0;
    decoded.state.extraField = 'hacked';
    const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString('base64url');

    expect(() => verifySessionToken(`${tamperedPayload}.${sigB64}`, TEST_SECRET)).toThrow(
      /signature/i
    );

    // Tamper signature
    const flippedSig = `${sigB64.slice(0, -1)}${sigB64.endsWith('a') ? 'b' : 'a'}`;
    expect(() => verifySessionToken(`${payloadB64}.${flippedSig}`, TEST_SECRET)).toThrow(
      /signature/i
    );

    // Wrong secret
    expect(() => verifySessionToken(token, 'different-secret-999999')).toThrow(/signature/i);
  });

  it('rejects out-of-range state claims even if signed', () => {
    const badState = { ...createInitialState(), turnCount: 99 };
    const badToken = signSessionToken(badState, TEST_SECRET);
    expect(() => verifySessionToken(badToken, TEST_SECRET)).toThrow(/invalid session token state/i);
  });
});
