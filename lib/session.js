import crypto from 'node:crypto';
import { validateCard } from './cardSchema.js';
import { BINARY_SEARCH_CARD } from './sampleCards.js';
import { MAX_HINTS, MAX_TURNS, createInitialState } from './stateMachine.js';

const DEV_FALLBACK_SECRET = 'dev-only-insecure-session-secret-change-me';
export const DEFAULT_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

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

function deriveAesKey(secret) {
  const derived = crypto.hkdfSync(
    'sha256',
    Buffer.from(secret, 'utf8'),
    Buffer.from('a2dsa-session-salt-v2', 'utf8'),
    Buffer.from('aes-256-gcm-token', 'utf8'),
    32
  );
  return Buffer.from(derived);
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
 * Encrypt and authenticate { card, state } into an AES-256-GCM token.
 * The reference answer and rubric key_facts stay unreadable to the browser.
 */
export function signSessionToken(
  payloadInput,
  secret = getSessionSecret(),
  { now = Date.now(), ttlMs = DEFAULT_SESSION_TTL_MS } = {}
) {
  // Support either { card, state } or legacy (state) signature for convenience
  const card = payloadInput?.card
    ? validateCard(payloadInput.card)
    : BINARY_SEARCH_CARD;
  const state = payloadInput?.state ? payloadInput.state : payloadInput;

  const key = deriveAesKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const plaintext = JSON.stringify({
    v: 2,
    iat: now,
    exp: now + ttlMs,
    card,
    state,
  });

  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    iv.toString('base64url'),
    encrypted.toString('base64url'),
    authTag.toString('base64url'),
  ].join('.');
}

/**
 * Issue a fresh encrypted session token for a validated card.
 */
export function createSessionToken(
  cardOrSecret = BINARY_SEARCH_CARD,
  maybeSecret
) {
  let card = BINARY_SEARCH_CARD;
  let secret = getSessionSecret();

  if (typeof cardOrSecret === 'string') {
    secret = cardOrSecret;
  } else if (cardOrSecret && typeof cardOrSecret === 'object') {
    card = validateCard(cardOrSecret);
    if (typeof maybeSecret === 'string') {
      secret = maybeSecret;
    }
  }

  const state = createInitialState();
  return {
    card,
    state,
    token: signSessionToken({ card, state }, secret),
  };
}

/**
 * Decrypt and verify an AES-256-GCM session token.
 * Rejects malformed, tampered, expired, or invalid-state tokens.
 */
export function verifySessionToken(
  token,
  secret = getSessionSecret(),
  { now = Date.now() } = {}
) {
  if (typeof token !== 'string') {
    const err = new Error('Missing or malformed session token.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    const err = new Error('Malformed encrypted session token.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const [ivB64, cipherB64, tagB64] = parts;
  let iv;
  let ciphertext;
  let authTag;
  try {
    iv = Buffer.from(ivB64, 'base64url');
    ciphertext = Buffer.from(cipherB64, 'base64url');
    authTag = Buffer.from(tagB64, 'base64url');
  } catch {
    const err = new Error('Corrupt session token encoding.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  if (iv.length !== 12 || authTag.length !== 16 || ciphertext.length === 0) {
    const err = new Error('Malformed session token segments.');
    err.code = 'TAMPERED_TOKEN';
    throw err;
  }

  const key = deriveAesKey(secret);
  let plaintext;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  } catch {
    const err = new Error('Session token authentication failed or token was tampered with.');
    err.code = 'TAMPERED_TOKEN';
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(plaintext);
  } catch {
    const err = new Error('Corrupt session payload.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  if (!parsed || parsed.v !== 2 || !isValidStateShape(parsed.state)) {
    const err = new Error('Invalid session token state.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  if (typeof parsed.exp !== 'number' || now > parsed.exp) {
    const err = new Error('This tutoring session has expired. Please start a new run.');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  const card = validateCard(parsed.card);
  return {
    card,
    state: parsed.state,
  };
}
