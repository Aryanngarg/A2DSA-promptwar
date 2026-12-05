import { runGeneralChat } from '../lib/chatService.js';
import { readJsonBody } from '../lib/httpUtils.js';
import { checkRateLimit } from '../lib/rateLimit.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  const rate = checkRateLimit(req, { scope: 'chat', maxRequests: 30, windowMs: 60_000 });
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      error: 'Too many chat requests. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.', code: 'BAD_JSON' });
  }

  try {
    const result = await runGeneralChat({
      message: body?.message,
      history: body?.history,
      mode: body?.mode,
    });
    return res.status(200).json(result);
  } catch (err) {
    if (err.statusCode === 400 || err.code === 'EMPTY_MESSAGE' || err.code === 'MESSAGE_TOO_LONG') {
      return res.status(400).json({ error: err.message, code: err.code || 'BAD_REQUEST' });
    }
    return res.status(502).json({
      error: 'AI Assistant is temporarily unavailable. Please try again in a moment.',
      code: err.code || 'CHAT_FAILED',
    });
  }
}
