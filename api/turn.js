import { processTurn } from '../lib/tutorService.js';

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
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
    if (err.code === 'TAMPERED_TOKEN' || err.code === 'INVALID_TOKEN') {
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
