import {
  DIFFICULTIES,
  PROBLEM_TYPES,
  SUPPORTED_LANGUAGES,
  toPublicCard,
} from '../lib/cardSchema.js';
import { SAMPLE_CARDS } from '../lib/sampleCards.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
  }

  return res.status(200).json({
    samples: SAMPLE_CARDS.map(toPublicCard),
    languages: SUPPORTED_LANGUAGES,
    difficulties: DIFFICULTIES,
    problemTypes: PROBLEM_TYPES,
  });
}
