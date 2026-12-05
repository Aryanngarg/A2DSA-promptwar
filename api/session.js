import { PROBLEM } from '../lib/conceptCard.js';
import { createSessionToken } from '../lib/session.js';
import { MAX_CLARIFICATIONS, MAX_HINTS, MAX_TURNS } from '../lib/stateMachine.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  try {
    const { token, state } = createSessionToken();
    return res.status(200).json({
      token,
      problem: {
        array: PROBLEM.array,
        target: PROBLEM.target,
      },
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
