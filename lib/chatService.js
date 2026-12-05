import {
  detectVariantFromQuestion,
  extractInputsFromQuestion,
  traceBinarySearchDeterministic,
} from './binarySearchSolver.js';
import { stripControlChars } from './validators.js';
import {
  MODEL_404_FALLBACK,
  createDefaultGeminiClient,
  extractTextFromResponse,
  getGeminiModel,
  isModelNotFoundError,
} from './gemini.js';

export const MAX_CHAT_MESSAGE_CHARS = 6000;
export const MAX_CHAT_HISTORY_ITEMS = 20;

const GENERAL_CHAT_SYSTEM = `You are A2DSA Assistant, a helpful, clear, and versatile AI assistant (like ChatGPT) built into the A2DSA coding & computer science workspace.

Guidelines:
- Answer any question the user asks—programming, algorithms, debugging, system design, math, writing, or general knowledge.
- Be accurate, well-structured, and concise without unnecessary fluff.
- When sharing code, wrap it in fenced markdown code blocks with the language name (e.g. \`\`\`python).
- Respect conversation history for follow-up questions.`;

const ANALYZE_SOLUTION_SYSTEM = `You are A2DSA Solution Analyzer, an expert code and algorithm reviewer.

When the user provides a solution (which may be typed, pasted, or transcribed from voice speech—so tolerate minor speech-to-text phrasing quirks when interpreting code or logic):
Provide a clear, structured analysis covering:
1. **Correctness & Logic**: Does it solve the problem accurately? Point out any bugs or subtle edge cases.
2. **Time & Space Complexity**: State Big-O time and space complexity clearly.
3. **What Works Well**: Highlight solid reasoning or clean parts of the approach.
4. **Suggested Improvements**: Offer specific optimizations or a clean corrected snippet in a fenced code block if helpful.

Keep the tone constructive, practical, and easy to read.`;

export function normalizeChatHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned = [];
  for (const item of rawHistory.slice(-MAX_CHAT_HISTORY_ITEMS)) {
    if (!item || typeof item !== 'object') continue;
    const role = item.role === 'assistant' || item.role === 'model' ? 'model' : 'user';
    const text = stripControlChars(String(item.text || '')).slice(0, MAX_CHAT_MESSAGE_CHARS);
    if (!text) continue;
    cleaned.push({ role, text });
  }
  return cleaned;
}

export async function runGeneralChat(
  { message, history = [], mode = 'chat' },
  { client, model = getGeminiModel() } = {}
) {
  const cleanMessage = stripControlChars(typeof message === 'string' ? message : '');
  if (!cleanMessage) {
    const err = new Error('Please enter or speak a message before sending.');
    err.code = 'EMPTY_MESSAGE';
    err.statusCode = 400;
    throw err;
  }

  if (cleanMessage.length > MAX_CHAT_MESSAGE_CHARS) {
    const err = new Error(`Message exceeds the ${MAX_CHAT_MESSAGE_CHARS}-character limit.`);
    err.code = 'MESSAGE_TOO_LONG';
    err.statusCode = 400;
    throw err;
  }

  const normalizedMode = mode === 'analyze_solution' ? 'analyze_solution' : 'chat';
  let binaryTrace = null;
  if (
    normalizedMode === 'chat' &&
    /\b(binary\s*search|lower\s*bound|upper\s*bound|rotated|peak\s+element|insert\s+position|sqrt|square\s+root)\b/i.test(
      cleanMessage
    )
  ) {
    const { array, target } = extractInputsFromQuestion(cleanMessage);
    const variant = detectVariantFromQuestion(cleanMessage);
    if (variant !== 'word_problem') {
      binaryTrace = traceBinarySearchDeterministic({ array, target, variant, language: 'Python' });
    }
  }

  let systemInstruction =
    normalizedMode === 'analyze_solution' ? ANALYZE_SOLUTION_SYSTEM : GENERAL_CHAT_SYSTEM;

  if (binaryTrace) {
    const traceLines = binaryTrace.traceTable
      .map(
        (r) =>
          `Iter ${r.iteration}: low=${r.low}, high=${r.high}, mid=${r.mid}, value=${r.value} -> ${r.decision}`
      )
      .join('\n');
    systemInstruction += `\n\nVERIFIED BINARY SEARCH TRACE (use these exact indices and values in your answer):\nPattern: ${binaryTrace.pattern}\nResult: ${binaryTrace.answerSummary}\n${traceLines}`;
  }

  const aiClient = client || createDefaultGeminiClient();
  const safeHistory = normalizeChatHistory(history);

  const contents = [
    ...safeHistory.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: 'user',
      parts: [
        {
          text:
            normalizedMode === 'analyze_solution'
              ? `Analyze this solution:\n\n${cleanMessage}`
              : cleanMessage,
        },
      ],
    },
  ];

  let lastError = null;
  let activeModel = model;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await aiClient.models.generateContent({
        model: activeModel,
        contents,
        config: {
          systemInstruction,
          temperature: normalizedMode === 'analyze_solution' ? 0.2 : 0.5,
        },
      });
      const reply = extractTextFromResponse(response).trim();
      if (!reply) {
        throw new Error('Empty response from Gemini model.');
      }
      return {
        reply,
        mode: normalizedMode,
        model: activeModel,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isModelNotFoundError(err) && activeModel !== MODEL_404_FALLBACK) {
        activeModel = MODEL_404_FALLBACK;
      }
    }
  }

  if (binaryTrace) {
    const traceLines = binaryTrace.traceTable
      .map(
        (r) =>
          `${r.iteration}. low=${r.low}, high=${r.high}, mid=${r.mid}, val=${r.value} — ${r.decision}`
      )
      .join('\n');
    return {
      reply: `**${binaryTrace.pattern}**\n\n${binaryTrace.answerSummary}\n\n${traceLines}\n\nComplexity: ${binaryTrace.timeComplexity} time, ${binaryTrace.spaceComplexity} space.\n\n\`\`\`python\n${binaryTrace.code}\n\`\`\``,
      mode: normalizedMode,
      model: 'deterministic-binary-solver',
    };
  }

  const failure = new Error(`Chat request failed after retry: ${lastError?.message}`);
  failure.code = 'PROVIDER_FAILURE';
  failure.cause = lastError;
  throw failure;
}
