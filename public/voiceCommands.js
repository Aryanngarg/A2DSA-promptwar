const ANALYZE_SOLUTION_RE =
  /(?:\b(?:please\s+)?(?:analyze|analyse|check|review|evaluate)\s+(?:my\s+|the\s+|this\s+)?solution\b[.!?]*)$/i;

const SEND_MESSAGE_RE =
  /(?:\b(?:send\s+(?:message|it|this|now)|submit\s+(?:message|answer|solution|now))\b[.!?]*)$/i;

const CLEAR_CHAT_RE = /(?:\b(?:clear\s+chat|new\s+chat|reset\s+chat)\b[.!?]*)$/i;
const CLEAR_INPUT_RE = /(?:\b(?:clear\s+(?:input|text|box)|erase\s+that)\b[.!?]*)$/i;
const STOP_LISTENING_RE =
  /(?:\b(?:stop\s+(?:listening|recording|mic|microphone)|mic\s+off)\b[.!?]*)$/i;

/**
 * Extracts a trailing voice command (if present) and returns the remaining
 * spoken transcript text plus the matched command identifier.
 */
export function parseVoiceTranscriptCommand(rawTranscript) {
  const text = String(rawTranscript || '').replace(/\s+/g, ' ').trim();
  if (!text) {
    return { command: null, cleanedText: '' };
  }

  const rules = [
    { command: 'analyze_solution', pattern: ANALYZE_SOLUTION_RE },
    { command: 'send', pattern: SEND_MESSAGE_RE },
    { command: 'clear_chat', pattern: CLEAR_CHAT_RE },
    { command: 'clear_input', pattern: CLEAR_INPUT_RE },
    { command: 'stop', pattern: STOP_LISTENING_RE },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(text)) {
      const cleanedText = text.replace(rule.pattern, '').trim();
      return { command: rule.command, cleanedText };
    }
  }

  return { command: null, cleanedText: text };
}
