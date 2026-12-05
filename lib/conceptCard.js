import { BINARY_SEARCH_CARD } from './sampleCards.js';

export const PROBLEM = Object.freeze({
  array: Object.freeze(BINARY_SEARCH_CARD.given_data.arrays[0].values),
  target: 31,
  initialLow: 0,
  initialHigh: 8,
  expectedIndex: 5,
  expectedMids: Object.freeze([4, 6, 5]),
  midsInspected: 3,
});

export const REFERENCE_STEPS = Object.freeze(BINARY_SEARCH_CARD.given_data.trace_table);
export const NEXT_STEP_EXTENSION = BINARY_SEARCH_CARD.extension_next_step;
export const DEFAULT_CARD = BINARY_SEARCH_CARD;
