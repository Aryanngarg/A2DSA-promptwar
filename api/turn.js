import { readJsonBody } from '../lib/httpUtils.js';
import { checkRateLimit } from '../lib/rateLimit.js';
import { processTurn } from '../lib/tutorService.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const rate = checkRateLimit(req, { scope: 'turn', maxRequests: 30, windowMs: 60_000 });
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many requests. Please wait a few seconds before trying again.',
      code: 'RATE_LIMITED',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.', code: 'BAD_JSON' });
  }

  const { token, message, showSolution } = body || {};
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'Session token is required.', code: 'MISSING_TOKEN' });
  }

  try {
    const result = await processTurn({
      token,
      message: typeof message === 'string' ? message : '',
      showSolution: Boolean(showSolution),
    });
    return res.status(200).json(result);
  } catch (err) {
    if (
      err.code === 'TAMPERED_TOKEN' ||
      err.code === 'INVALID_TOKEN' ||
      err.code === 'TOKEN_EXPIRED'
    ) {
      return res.status(401).json({ error: err.message, code: err.code });
    }
    if (err.code === 'RUN_FINISHED') {
      return res.status(409).json({ error: err.message, code: err.code });
    }
    return res.status(500).json({
      error: 'An unexpected error occurred while processing your turn.',
      code: err.code || 'INTERNAL_ERROR',
    });
  }
}
