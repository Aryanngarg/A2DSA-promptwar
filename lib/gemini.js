import { GoogleGenAI } from '@google/genai';
import {
  STAGE_A_SCHEMA,
  STAGE_A_SYSTEM_INSTRUCTION,
  STAGE_B_SCHEMA,
  STAGE_B_SYSTEM_INSTRUCTION,
  buildStageAPrompt,
  buildStageBPrompt,
} from './prompts.js';
import {
  detectAnswerLeak,
  getSafeTemplateForAction,
  validateStageAResult,
  validateStageBResult,
} from './validators.js';

export const MODEL_404_FALLBACK = 'gemini-3.5-flash-lite';

export function getGeminiModel() {
  return (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
}

export function createDefaultGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    const err = new Error('GEMINI_API_KEY is not configured.');
    err.code = 'MISSING_API_KEY';
    throw err;
  }
  return new GoogleGenAI({ apiKey: apiKey.trim() });
}

export function extractTextFromResponse(response) {
  if (!response) return '';
  if (typeof response.text === 'string') return response.text;
  if (typeof response.text === 'function') return response.text();
  const parts = response.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts.map((p) => p?.text || '').join('');
  }
  return '';
}

export function isModelNotFoundError(err) {
  const msg = String(err?.message || '');
  return (
    err?.status === 404 ||
    msg.includes('"code":404') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('no longer available')
  );
}

export async function generateStructuredJson({
  client,
  model = getGeminiModel(),
  systemInstruction,
  prompt,
  responseSchema,
  validateFn = (x) => x,
  temperature = 0.2,
}) {
  let lastError = null;
  let activeModel = model;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await client.models.generateContent({
        model: activeModel,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          temperature,
        },
      });
      const rawText = extractTextFromResponse(response);
      const parsed = JSON.parse(rawText);
      return validateFn(parsed);
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isModelNotFoundError(err) && activeModel !== MODEL_404_FALLBACK) {
        activeModel = MODEL_404_FALLBACK;
      }
    }
  }

  const failure = new Error(`Gemini structured call failed after retry: ${lastError?.message}`);
  failure.code = 'PROVIDER_FAILURE';
  failure.cause = lastError;
  throw failure;
}

/**
 * Stage A: Assess learner response against any Concept Card.
 */
export async function runStageA(
  { card, learnerMessage, history, turnNumber },
  { client, model = getGeminiModel() } = {}
) {
  const aiClient = client || createDefaultGeminiClient();
  const prompt = buildStageAPrompt({ card, learnerMessage, history, turnNumber });

  return generateStructuredJson({
    client: aiClient,
    model,
    systemInstruction: STAGE_A_SYSTEM_INSTRUCTION,
    prompt,
    responseSchema: STAGE_A_SCHEMA,
    validateFn: (parsed) => validateStageAResult(parsed, learnerMessage, card),
  });
}

/**
 * Stage B: Generate tutor response constrained by state machine action,
 * with generalized leak guard + 1 regeneration + safe template fallback.
 */
export async function runStageB(
  params,
  { client, model = getGeminiModel() } = {}
) {
  const aiClient = client || createDefaultGeminiClient();
  const basePrompt = buildStageBPrompt(params);

  const firstResult = await generateStructuredJson({
    client: aiClient,
    model,
    systemInstruction: STAGE_B_SYSTEM_INSTRUCTION,
    prompt: basePrompt,
    responseSchema: STAGE_B_SCHEMA,
    validateFn: (parsed) => validateStageBResult(parsed, params.action),
  });

  const leakCheck1 = detectAnswerLeak(
    firstResult.message_to_learner,
    params.action,
    params.card
  );
  if (!leakCheck1.leaked) {
    return firstResult;
  }

  const protectedList = (params.card?.final_answer_facts || []).join(', ');
  const retryPrompt = `${basePrompt}\n\nCRITICAL LEAK GUARD WARNING: Your previous draft leaked protected answer details (${leakCheck1.reason}). Rewrite strictly obeying action=${params.action} without mentioning any of [${protectedList}], the full reference answer, or solution tables.`;

  try {
    const secondResponse = await aiClient.models.generateContent({
      model,
      contents: retryPrompt,
      config: {
        systemInstruction: STAGE_B_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: STAGE_B_SCHEMA,
        temperature: 0.2,
      },
    });
    const rawText = extractTextFromResponse(secondResponse);
    const secondResult = validateStageBResult(JSON.parse(rawText), params.action);
    const leakCheck2 = detectAnswerLeak(
      secondResult.message_to_learner,
      params.action,
      params.card
    );
    if (!leakCheck2.leaked) {
      return secondResult;
    }
  } catch {
    // Fall through to safe template if regeneration fails or leaks again.
  }

  return getSafeTemplateForAction(params.action, params.card);
}
