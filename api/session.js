import { toPublicCard, validateCard } from '../lib/cardSchema.js';
import { readJsonBody } from '../lib/httpUtils.js';
import { checkRateLimit } from '../lib/rateLimit.js';
import { BINARY_SEARCH_CARD, getSampleCardById } from '../lib/sampleCards.js';
import { createSessionToken } from '../lib/session.js';
import { MAX_CLARIFICATIONS, MAX_HINTS, MAX_TURNS } from '../lib/stateMachine.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const rate = checkRateLimit(req, { scope: 'session', maxRequests: 40, windowMs: 60_000 });
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many session requests. Please wait a moment.',
      code: 'RATE_LIMITED',
    });
  }

  let selectedCard = BINARY_SEARCH_CARD;

  if (req.method === 'POST') {
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.', code: 'BAD_JSON' });
    }

    if (body?.sampleId) {
      const sample = getSampleCardById(String(body.sampleId));
      if (!sample) {
        return res.status(404).json({ error: 'Unknown sample card.', code: 'SAMPLE_NOT_FOUND' });
      }
      selectedCard = sample;
    } else if (body?.card) {
      try {
        selectedCard = validateCard(body.card);
      } catch (err) {
        return res.status(400).json({ error: err.message, code: err.code || 'INVALID_CARD' });
      }
    }
  }

  try {
    const { token, card, state } = createSessionToken(selectedCard);
    return res.status(200).json({
      token,
      card: toPublicCard(card),
      limits: {
        maxTurns: MAX_TURNS,
        maxHints: MAX_HINTS,
        maxClarifications: MAX_CLARIFICATIONS,
      },
      turnCount: state.turnCount,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      finished: state.finished,
    });
  } catch (err) {
    return res.status(500).json({
      error: 'Unable to initialize tutoring session.',
      code: err.code || 'SESSION_INIT_ERROR',
    });
  }
}
