import crypto from 'node:crypto';
import { MAX_HINTS, MAX_TURNS, createInitialState } from './stateMachine.js';

const DEV_FALLBACK_SECRET = 'dev-only-insecure-session-secret-change-me';

export function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.trim().length >= 8) {
    return secret.trim();
  }
  if (process.env.NODE_ENV === 'production' && process.env.VERCEL) {
    throw new Error('SESSION_SECRET environment variable is required in production.');
  }
  return DEV_FALLBACK_SECRET;
}

function base64UrlEncode(str) {
  return Buffer.from(str, 'utf8').toString('base64url');
}

function base64UrlDecode(b64) {
  return Buffer.from(b64, 'base64url').toString('utf8');
}

function signPayload(encodedPayload, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
}

function isValidStateShape(state) {
  if (!state || typeof state !== 'object') return false;
  if (!Number.isInteger(state.turnCount) || state.turnCount < 0 || state.turnCount > MAX_TURNS) {
    return false;
  }
  if (!Number.isInteger(state.hintsUsed) || state.hintsUsed < 0 || state.hintsUsed > MAX_HINTS) {
    return false;
  }
  if (typeof state.clarificationUsed !== 'boolean') return false;
  if (typeof state.finished !== 'boolean') return false;
  if (!Array.isArray(state.history)) return false;
  return true;
}

/**
 * Create an HMAC-signed token carrying the authoritative server state.
 */
export function signSessionToken(state, secret = getSessionSecret()) {
  const payload = JSON.stringify({
    v: 1,
    iat: Date.now(),
    state,
  });
  const encoded = base64UrlEncode(payload);
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

/**
 * Issue a brand-new signed session token for a fresh run.
 */
export function createSessionToken(secret = getSessionSecret()) {
  const state = createInitialState();
  return {
    state,
    token: signSessionToken(state, secret),
  };
}

/**
 * Verify an HMAC-signed token and return the trusted state.
 * Rejects tampered, malformed, or finished-if-required tokens cleanly.
 */
export function verifySessionToken(token, secret = getSessionSecret()) {
  if (typeof token !== 'string' || !token.includes('.')) {
    const err = new Error('Missing or malformed session token.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    const err = new Error('Malformed session token.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const [encoded, providedSig] = parts;
  const expectedSig = signPayload(encoded, secret);

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    const err = new Error('Invalid session token signature.');
    err.code = 'TAMPERED_TOKEN';
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(base64UrlDecode(encoded));
  } catch {
    const err = new Error('Corrupt session token payload.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  if (!parsed || parsed.v !== 1 || !isValidStateShape(parsed.state)) {
    const err = new Error('Invalid session token state.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  return parsed.state;
}
