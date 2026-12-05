export const SUPPORTED_LANGUAGES = Object.freeze([
  'C',
  'C++',
  'Java',
  'Python',
  'JavaScript',
  'C#',
  'Go',
  'Rust',
  'SQL',
  'Pseudocode',
  'Other',
]);

export const PROBLEM_TYPES = Object.freeze([
  'explain',
  'code',
  'debug',
  'predict_output',
]);

export const DIFFICULTIES = Object.freeze([
  'Beginner',
  'Intermediate',
  'Advanced',
]);

function requireNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    const err = new Error(`Card field "${fieldName}" must be a non-empty string.`);
    err.code = 'INVALID_CARD';
    throw err;
  }
  return value.trim();
}

function normalizeStringArray(value, fieldName, { allowEmpty = false } = {}) {
  if (!Array.isArray(value)) {
    if (allowEmpty) return [];
    const err = new Error(`Card field "${fieldName}" must be an array of strings.`);
    err.code = 'INVALID_CARD';
    throw err;
  }
  const cleaned = value.map((item) => String(item || '').trim()).filter(Boolean);
  if (!allowEmpty && cleaned.length === 0) {
    const err = new Error(`Card field "${fieldName}" must contain at least one item.`);
    err.code = 'INVALID_CARD';
    throw err;
  }
  return cleaned;
}

function normalizeGivenData(raw) {
  if (!raw || typeof raw !== 'object') {
    return { arrays: [], inputs: [], code_snippet: '' };
  }

  const arrays = Array.isArray(raw.arrays)
    ? raw.arrays
        .filter((a) => a && typeof a === 'object' && Array.isArray(a.values))
        .map((a) => ({
          label: String(a.label || 'Array').trim(),
          values: a.values.slice(0, 50),
        }))
    : [];

  const inputs = Array.isArray(raw.inputs)
    ? raw.inputs
        .filter((inp) => inp && typeof inp === 'object')
        .map((inp) => ({
          label: String(inp.label || 'Input').trim(),
          value: String(inp.value ?? '').trim(),
        }))
        .filter((inp) => inp.value !== '')
    : [];

  const code_snippet = typeof raw.code_snippet === 'string' ? raw.code_snippet.trim() : '';

  const result = { arrays, inputs, code_snippet };

  if (Array.isArray(raw.trace_table) && raw.trace_table.length > 0) {
    result.trace_table = raw.trace_table.map((row, idx) => ({
      iteration: Number.isFinite(row.iteration) ? row.iteration : idx + 1,
      low: row.low,
      high: row.high,
      mid: row.mid,
      value: row.value,
      decision: String(row.decision || '').trim(),
    }));
  }

  if (raw.final_result && typeof raw.final_result === 'object') {
    result.final_result = { ...raw.final_result };
  }

  return result;
}

/**
 * Validate and normalize a Concept Card against the universal schema.
 * Throws an Error with code='INVALID_CARD' if invalid.
 */
export function validateCard(raw) {
  if (!raw || typeof raw !== 'object') {
    const err = new Error('Concept Card must be an object.');
    err.code = 'INVALID_CARD';
    throw err;
  }

  const id = requireNonEmptyString(raw.id, 'id');
  const title = requireNonEmptyString(raw.title, 'title');

  const rawLang = requireNonEmptyString(raw.language, 'language');
  const language = SUPPORTED_LANGUAGES.includes(rawLang) ? rawLang : 'Other';

  const difficulty = DIFFICULTIES.includes(raw.difficulty) ? raw.difficulty : 'Beginner';

  const rawType = requireNonEmptyString(raw.problem_type, 'problem_type');
  if (!PROBLEM_TYPES.includes(rawType)) {
    const err = new Error(`Invalid problem_type "${rawType}". Expected one of: ${PROBLEM_TYPES.join(', ')}`);
    err.code = 'INVALID_CARD';
    throw err;
  }

  const problem_statement = requireNonEmptyString(raw.problem_statement, 'problem_statement');
  const learning_objective = requireNonEmptyString(raw.learning_objective, 'learning_objective');
  const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '';
  const reference_answer = requireNonEmptyString(raw.reference_answer, 'reference_answer');
  const extension_next_step = requireNonEmptyString(raw.extension_next_step, 'extension_next_step');

  if (!Array.isArray(raw.rubric) || raw.rubric.length === 0) {
    const err = new Error('Card field "rubric" must be a non-empty array.');
    err.code = 'INVALID_CARD';
    throw err;
  }

  const rubric = raw.rubric.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      const err = new Error(`Rubric item at index ${idx} must be an object.`);
      err.code = 'INVALID_CARD';
      throw err;
    }
    return {
      id: requireNonEmptyString(item.id || `r${idx + 1}`, `rubric[${idx}].id`),
      requirement: requireNonEmptyString(item.requirement, `rubric[${idx}].requirement`),
      key_facts: normalizeStringArray(item.key_facts, `rubric[${idx}].key_facts`),
    };
  });

  if (!raw.hint_plan || typeof raw.hint_plan !== 'object') {
    const err = new Error('Card field "hint_plan" is required.');
    err.code = 'INVALID_CARD';
    throw err;
  }

  const hint_plan = {
    hint1_direction: requireNonEmptyString(raw.hint_plan.hint1_direction, 'hint_plan.hint1_direction'),
    hint2_direction: requireNonEmptyString(raw.hint_plan.hint2_direction, 'hint_plan.hint2_direction'),
    hint3_direction:
      typeof raw.hint_plan.hint3_direction === 'string' && raw.hint_plan.hint3_direction.trim()
        ? raw.hint_plan.hint3_direction.trim()
        : `Give a clear final conceptual nudge toward the complete solution for ${title} without writing out the full answer.`,
  };

  const final_answer_facts = normalizeStringArray(
    raw.final_answer_facts,
    'final_answer_facts',
    { allowEmpty: true }
  );

  const common_misconceptions = normalizeStringArray(
    raw.common_misconceptions || [],
    'common_misconceptions',
    { allowEmpty: true }
  );

  const given_data = normalizeGivenData(raw.given_data);

  return {
    id,
    title,
    language,
    difficulty,
    problem_statement,
    learning_objective,
    notes,
    given_data,
    rubric,
    reference_answer,
    final_answer_facts,
    hint_plan,
    common_misconceptions,
    extension_next_step,
    problem_type: rawType,
  };
}

/**
 * Strip sensitive teacher-only fields (reference_answer, final_answer_facts, rubric key_facts,
 * notes, and trace_table/final_result) before sending a card to the browser.
 */
export function toPublicCard(card) {
  const safeGivenData = {
    arrays: Array.isArray(card.given_data?.arrays) ? card.given_data.arrays : [],
    inputs: Array.isArray(card.given_data?.inputs) ? card.given_data.inputs : [],
    code_snippet: card.given_data?.code_snippet || '',
  };

  return {
    id: card.id,
    title: card.title,
    language: card.language,
    difficulty: card.difficulty || 'Beginner',
    problem_type: card.problem_type,
    problem_statement: card.problem_statement,
    learning_objective: card.learning_objective,
    given_data: safeGivenData,
    has_trace_replay: Boolean(card.given_data?.trace_table?.length),
    rubric: card.rubric.map((r) => ({
      id: r.id,
      requirement: r.requirement,
    })),
  };
}

/**
 * Format card text for LLM prompts. Excludes reference_answer and final_answer_facts
 * unless includeSolution=true.
 */
export function formatCardForPrompt(card, { includeSolution = false } = {}) {
  const lines = [
    `Concept Card: ${card.title}`,
    `Language: ${card.language} | Difficulty: ${card.difficulty || 'Beginner'} | Problem Type: ${card.problem_type}`,
    `Learning Objective: ${card.learning_objective}`,
    `Problem Statement: ${card.problem_statement}`,
  ];

  if (card.given_data?.arrays?.length) {
    for (const arr of card.given_data.arrays) {
      lines.push(`${arr.label}: [${arr.values.join(', ')}]`);
    }
  }
  if (card.given_data?.inputs?.length) {
    for (const inp of card.given_data.inputs) {
      lines.push(`${inp.label}: ${inp.value}`);
    }
  }
  if (card.given_data?.code_snippet) {
    lines.push(`Given Code:\n${card.given_data.code_snippet}`);
  }

  if (card.notes) {
    lines.push(`Concept Notes:\n${card.notes}`);
  }

  lines.push('Rubric Requirements:');
  for (const r of card.rubric) {
    lines.push(`- [${r.id}] ${r.requirement} (key facts: ${r.key_facts.join('; ')})`);
  }

  lines.push(
    `Hint Plan:\n- Hint 1 direction: ${card.hint_plan.hint1_direction}\n- Hint 2 direction: ${card.hint_plan.hint2_direction}\n- Hint 3 direction: ${card.hint_plan.hint3_direction}`
  );

  if (card.common_misconceptions?.length) {
    lines.push(`Common Misconceptions: ${card.common_misconceptions.join(', ')}`);
  }

  if (includeSolution) {
    lines.push(`Reference Answer:\n${card.reference_answer}`);
    if (card.final_answer_facts?.length) {
      lines.push(`Protected Answer Facts: ${card.final_answer_facts.join(' | ')}`);
    }
  }

  lines.push(`Extension Next Step (when no gap remains): ${card.extension_next_step}`);
  return lines.join('\n\n');
}
