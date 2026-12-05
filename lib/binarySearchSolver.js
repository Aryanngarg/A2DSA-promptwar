import { Type } from '@google/genai';
import { stripControlChars } from './validators.js';
import {
  MODEL_404_FALLBACK,
  createDefaultGeminiClient,
  extractTextFromResponse,
  getGeminiModel,
  isModelNotFoundError,
} from './gemini.js';

export const BINARY_VARIANTS = [
  'auto',
  'standard',
  'lower_bound',
  'upper_bound',
  'insert_position',
  'rotated_search',
  'find_min_rotated',
  'peak_element',
  'sqrt_integer',
  'word_problem',
];

const AI_BINARY_SOLVE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    pattern: { type: Type.STRING },
    answer_summary: { type: Type.STRING },
    time_complexity: { type: Type.STRING },
    space_complexity: { type: Type.STRING },
    explanation: { type: Type.STRING },
    code: { type: Type.STRING },
    array_values: { type: Type.ARRAY, items: { type: Type.NUMBER } },
    trace_table: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          iteration: { type: Type.INTEGER },
          low: { type: Type.INTEGER },
          high: { type: Type.INTEGER },
          mid: { type: Type.INTEGER },
          value: { type: Type.STRING },
          decision: { type: Type.STRING },
        },
        required: ['iteration', 'low', 'high', 'mid', 'value', 'decision'],
      },
    },
  },
  required: [
    'pattern',
    'answer_summary',
    'time_complexity',
    'space_complexity',
    'explanation',
    'code',
    'array_values',
    'trace_table',
  ],
};

const AI_BINARY_SOLVE_SYSTEM = `You are an expert algorithms solver specializing in ALL Binary Search and Binary problems (standard binary search, lower/upper bound, rotated arrays, peak finding, binary search on answer space like Koko Eating Bananas / Ship Within Days / Allocate Pages / Aggressive Cows, 2D matrix binary search, median of two sorted arrays, binary trees/BST, and binary number/bitwise questions).

Solve the user's question completely and accurately:
- pattern: concise name of the binary search / binary pattern used.
- answer_summary: direct, crystal-clear final answer.
- time_complexity & space_complexity: exact Big-O bounds.
- explanation: clear step-by-step walkthrough (search space [low, high], mid invariant, boundary transitions, and edge cases).
- code: complete, clean, runnable code in the requested language.
- array_values & trace_table: if the problem involves a 1D array trace, provide the numeric array and step-by-step trace_table; otherwise return empty arrays [].`;

export function parseNumberArray(raw) {
  if (Array.isArray(raw)) {
    const nums = raw.map(Number).filter((n) => Number.isFinite(n));
    return nums;
  }
  if (typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const matches = trimmed.match(/-?\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map(Number).filter((n) => Number.isFinite(n));
}

export function detectVariantFromQuestion(question = '') {
  const q = String(question || '').toLowerCase();
  if (!q) return 'standard';
  if (/\b(sqrt|square\s+root)\b/.test(q)) return 'sqrt_integer';
  if (/\b(min|minimum|smallest)\b.*\brotat/.test(q) || /\brotat.*\b(min|minimum)\b/.test(q)) {
    return 'find_min_rotated';
  }
  if (/\brotat/.test(q)) return 'rotated_search';
  if (/\bpeak\b/.test(q)) return 'peak_element';
  if (/\b(first\s+occurrence|first\s+index|lower\s*bound|leftmost)\b/.test(q)) {
    return 'lower_bound';
  }
  if (/\b(last\s+occurrence|last\s+index|upper\s*bound|rightmost)\b/.test(q)) {
    return 'upper_bound';
  }
  if (/\binsert\s*(position|index)?\b/.test(q)) return 'insert_position';
  if (
    /\b(koko|banana|ship|capacity|pages|cows|median\s+of\s+two|2d\s+matrix|matrix|binary\s+tree|bst|decimal|convert|bitwise|xor)\b/.test(
      q
    )
  ) {
    return 'word_problem';
  }
  return 'standard';
}

export function extractInputsFromQuestion(question = '') {
  const q = String(question || '');
  const bracketMatch = q.match(/\[([^\]]+)\]/);
  const array = bracketMatch ? parseNumberArray(bracketMatch[1]) : [];
  const outsideBracket = bracketMatch
    ? `${q.slice(0, bracketMatch.index)} ${q.slice(bracketMatch.index + bracketMatch[0].length)}`
    : q;

  let target = null;
  const targetMatch = outsideBracket.match(
    /\b(?:target|find|search(?:\s+for)?|key|element|value|insert(?:\s+position)?(?:\s+of)?|occurrence\s+of|of|for|x|n)\s*(?:=|is|:|\s)\s*(-?\d+(?:\.\d+)?)/i
  );
  if (targetMatch) {
    target = Number(targetMatch[1]);
  } else if (array.length > 0) {
    const anyNumOutside = outsideBracket.match(/(?:^|\s)(-?\d+(?:\.\d+)?)(?:\s|$|[.,?])/);
    if (anyNumOutside) target = Number(anyNumOutside[1]);
  } else {
    const sqrtMatch = q.match(/(?:sqrt|square\s+root)\s*(?:of|\()?\s*(\d+)/i);
    if (sqrtMatch) target = Number(sqrtMatch[1]);
  }

  return { array, target };
}

function buildCodeSnippet(variant, language) {
  const lang = String(language || 'Python');
  if (variant === 'lower_bound' || variant === 'insert_position') {
    if (lang === 'JavaScript') {
      return `function lowerBound(nums, target) {\n  let low = 0, high = nums.length;\n  while (low < high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid;\n  }\n  return low;\n}`;
    }
    if (lang === 'C++') {
      return `int lowerBound(const vector<int>& nums, int target) {\n  int low = 0, high = (int)nums.size();\n  while (low < high) {\n    int mid = low + (high - low) / 2;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid;\n  }\n  return low;\n}`;
    }
    if (lang === 'Java') {
      return `int lowerBound(int[] nums, int target) {\n  int low = 0, high = nums.length;\n  while (low < high) {\n    int mid = low + (high - low) / 2;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid;\n  }\n  return low;\n}`;
    }
    return `def lower_bound(nums: list[int], target: int) -> int:\n    low, high = 0, len(nums)\n    while low < high:\n        mid = low + (high - low) // 2\n        if nums[mid] < target:\n            low = mid + 1\n        else:\n            high = mid\n    return low`;
  }

  if (variant === 'upper_bound') {
    if (lang === 'JavaScript') {
      return `function upperBound(nums, target) {\n  let low = 0, high = nums.length;\n  while (low < high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (nums[mid] <= target) low = mid + 1;\n    else high = mid;\n  }\n  return low;\n}`;
    }
    return `def upper_bound(nums: list[int], target: int) -> int:\n    low, high = 0, len(nums)\n    while low < high:\n        mid = low + (high - low) // 2\n        if nums[mid] <= target:\n            low = mid + 1\n        else:\n            high = mid\n    return low`;
  }

  if (variant === 'rotated_search') {
    if (lang === 'JavaScript') {
      return `function searchRotated(nums, target) {\n  let low = 0, high = nums.length - 1;\n  while (low <= high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[low] <= nums[mid]) {\n      if (nums[low] <= target && target < nums[mid]) high = mid - 1;\n      else low = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[high]) low = mid + 1;\n      else high = mid - 1;\n    }\n  }\n  return -1;\n}`;
    }
    return `def search_rotated(nums: list[int], target: int) -> int:\n    low, high = 0, len(nums) - 1\n    while low <= high:\n        mid = low + (high - low) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[low] <= nums[mid]:\n            if nums[low] <= target < nums[mid]:\n                high = mid - 1\n            else:\n                low = mid + 1\n        else:\n            if nums[mid] < target <= nums[high]:\n                low = mid + 1\n            else:\n                high = mid - 1\n    return -1`;
  }

  if (variant === 'find_min_rotated') {
    if (lang === 'JavaScript') {
      return `function findMin(nums) {\n  let low = 0, high = nums.length - 1;\n  while (low < high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (nums[mid] > nums[high]) low = mid + 1;\n    else high = mid;\n  }\n  return nums[low];\n}`;
    }
    return `def find_min(nums: list[int]) -> int:\n    low, high = 0, len(nums) - 1\n    while low < high:\n        mid = low + (high - low) // 2\n        if nums[mid] > nums[high]:\n            low = mid + 1\n        else:\n            high = mid\n    return nums[low]`;
  }

  if (variant === 'peak_element') {
    if (lang === 'JavaScript') {
      return `function findPeakElement(nums) {\n  let low = 0, high = nums.length - 1;\n  while (low < high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (nums[mid] > nums[mid + 1]) high = mid;\n    else low = mid + 1;\n  }\n  return low;\n}`;
    }
    return `def find_peak_element(nums: list[int]) -> int:\n    low, high = 0, len(nums) - 1\n    while low < high:\n        mid = low + (high - low) // 2\n        if nums[mid] > nums[mid + 1]:\n            high = mid\n        else:\n            low = mid + 1\n    return low`;
  }

  if (variant === 'sqrt_integer') {
    if (lang === 'JavaScript') {
      return `function intSqrt(n) {\n  if (n < 2) return n;\n  let low = 1, high = Math.floor(n / 2), ans = 1;\n  while (low <= high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (mid <= Math.floor(n / mid)) {\n      ans = mid;\n      low = mid + 1;\n    } else {\n      high = mid - 1;\n    }\n  }\n  return ans;\n}`;
    }
    return `def int_sqrt(n: int) -> int:\n    if n < 2:\n        return n\n    low, high, ans = 1, n // 2, 1\n    while low <= high:\n        mid = low + (high - low) // 2\n        if mid * mid <= n:\n            ans = mid\n            low = mid + 1\n        else:\n            high = mid - 1\n    return ans`;
  }

  // Standard binary search
  if (lang === 'JavaScript') {
    return `function binarySearch(nums, target) {\n  let low = 0, high = nums.length - 1;\n  while (low <= high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}`;
  }
  if (lang === 'C++') {
    return `int binarySearch(const vector<int>& nums, int target) {\n  int low = 0, high = (int)nums.size() - 1;\n  while (low <= high) {\n    int mid = low + (high - low) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}`;
  }
  if (lang === 'Java') {
    return `int binarySearch(int[] nums, int target) {\n  int low = 0, high = nums.length - 1;\n  while (low <= high) {\n    int mid = low + (high - low) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}`;
  }
  return `def binary_search(nums: list[int], target: int) -> int:\n    low, high = 0, len(nums) - 1\n    while low <= high:\n        mid = low + (high - low) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1`;
}

export function traceBinarySearchDeterministic({ array = [], target = null, variant = 'standard', language = 'Python' }) {
  if (variant === 'sqrt_integer') {
    const n = Number(target);
    if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
      return null;
    }
    const trace = [];
    if (n < 2) {
      trace.push({ iteration: 1, low: 0, high: n, mid: n, value: n, decision: `Base case: floor(sqrt(${n})) = ${n}` });
      return {
        solvedDeterministically: true,
        variant,
        pattern: 'Binary Search on Answer — Integer Square Root',
        array: [0, 1].slice(0, n + 1),
        target: n,
        foundAtIndex: n,
        answerSummary: `floor(sqrt(${n})) = ${n}`,
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
        traceTable: trace,
        explanation: `For n < 2, the integer square root is ${n} directly.`,
        code: buildCodeSnippet(variant, language),
      };
    }
    let low = 1;
    let high = Math.floor(n / 2);
    let ans = 1;
    let iter = 0;
    while (low <= high) {
      iter += 1;
      const mid = low + Math.floor((high - low) / 2);
      const sq = mid * mid;
      if (sq === n) {
        trace.push({ iteration: iter, low, high, mid, value: `${mid}²=${sq}`, decision: `Exact match: ${sq} == ${n}` });
        ans = mid;
        break;
      }
      if (sq < n) {
        ans = mid;
        trace.push({ iteration: iter, low, high, mid, value: `${mid}²=${sq}`, decision: `${sq} < ${n}: record ans=${mid}, set low = ${mid + 1}` });
        low = mid + 1;
      } else {
        trace.push({ iteration: iter, low, high, mid, value: `${mid}²=${sq}`, decision: `${sq} > ${n}: set high = ${mid - 1}` });
        high = mid - 1;
      }
    }
    return {
      solvedDeterministically: true,
      variant,
      pattern: 'Binary Search on Answer — Integer Square Root',
      array: [],
      target: n,
      foundAtIndex: null,
      answerSummary: `floor(sqrt(${n})) = ${ans} (checked ${trace.length} mid values)`,
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
      traceTable: trace,
      explanation: `Binary searching [1, ${Math.floor(n / 2)}] finds the largest integer mid with mid² ≤ ${n}, which is ${ans}.`,
      code: buildCodeSnippet(variant, language),
    };
  }

  const nums = parseNumberArray(array);
  if (nums.length === 0) return null;

  const trace = [];
  let iter = 0;

  if (variant === 'find_min_rotated') {
    let low = 0;
    let high = nums.length - 1;
    while (low < high) {
      iter += 1;
      const mid = low + Math.floor((high - low) / 2);
      if (nums[mid] > nums[high]) {
        trace.push({
          iteration: iter,
          low,
          high,
          mid,
          value: nums[mid],
          decision: `nums[${mid}]=${nums[mid]} > nums[${high}]=${nums[high]} -> min is right, set low = ${mid + 1}`,
        });
        low = mid + 1;
      } else {
        trace.push({
          iteration: iter,
          low,
          high,
          mid,
          value: nums[mid],
          decision: `nums[${mid}]=${nums[mid]} <= nums[${high}]=${nums[high]} -> min is left/at mid, set high = ${mid}`,
        });
        high = mid;
      }
    }
    trace.push({
      iteration: iter + 1,
      low,
      high,
      mid: low,
      value: nums[low],
      decision: `Converged at index ${low} (minimum value ${nums[low]})`,
    });
    return {
      solvedDeterministically: true,
      variant,
      pattern: 'Minimum in Rotated Sorted Array',
      array: nums,
      target: nums[low],
      foundAtIndex: low,
      answerSummary: `Minimum value is ${nums[low]} at index ${low}`,
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
      traceTable: trace,
      explanation: `Comparing nums[mid] against nums[high] discards the non-minimum half each iteration until low == high at index ${low} (value ${nums[low]}).`,
      code: buildCodeSnippet(variant, language),
    };
  }

  if (variant === 'peak_element') {
    let low = 0;
    let high = nums.length - 1;
    while (low < high) {
      iter += 1;
      const mid = low + Math.floor((high - low) / 2);
      if (nums[mid] > nums[mid + 1]) {
        trace.push({
          iteration: iter,
          low,
          high,
          mid,
          value: nums[mid],
          decision: `nums[${mid}]=${nums[mid]} > nums[${mid + 1}]=${nums[mid + 1]} -> peak at/left of mid, set high = ${mid}`,
        });
        high = mid;
      } else {
        trace.push({
          iteration: iter,
          low,
          high,
          mid,
          value: nums[mid],
          decision: `nums[${mid}]=${nums[mid]} <= nums[${mid + 1}]=${nums[mid + 1]} -> rising slope, set low = ${mid + 1}`,
        });
        low = mid + 1;
      }
    }
    trace.push({
      iteration: iter + 1,
      low,
      high,
      mid: low,
      value: nums[low],
      decision: `Peak converged at index ${low} (value ${nums[low]})`,
    });
    return {
      solvedDeterministically: true,
      variant,
      pattern: 'Find Peak Element',
      array: nums,
      target: nums[low],
      foundAtIndex: low,
      answerSummary: `Peak element ${nums[low]} found at index ${low}`,
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
      traceTable: trace,
      explanation: `Following the rising neighbor guarantees reaching a peak at index ${low} (value ${nums[low]}) in O(log n) steps.`,
      code: buildCodeSnippet(variant, language),
    };
  }

  if (target === null || target === undefined || !Number.isFinite(Number(target))) {
    return null;
  }
  const tgt = Number(target);

  if (variant === 'lower_bound' || variant === 'insert_position') {
    let low = 0;
    let high = nums.length;
    while (low < high) {
      iter += 1;
      const mid = low + Math.floor((high - low) / 2);
      if (nums[mid] < tgt) {
        trace.push({
          iteration: iter,
          low,
          high: Math.min(high, nums.length - 1),
          mid,
          value: nums[mid],
          decision: `${nums[mid]} < ${tgt} -> set low = ${mid + 1}`,
        });
        low = mid + 1;
      } else {
        trace.push({
          iteration: iter,
          low,
          high: Math.min(high, nums.length - 1),
          mid,
          value: nums[mid],
          decision: `${nums[mid]} >= ${tgt} -> candidate at ${mid}, set high = ${mid}`,
        });
        high = mid;
      }
    }
    const foundExact = low < nums.length && nums[low] === tgt;
    const summary =
      variant === 'insert_position'
        ? foundExact
          ? `Target ${tgt} found at index ${low}`
          : `Insert ${tgt} at index ${low} to keep array sorted`
        : foundExact
          ? `First occurrence (lower bound) of ${tgt} is at index ${low}`
          : `${tgt} not present; lower bound (first >= ${tgt}) is index ${low}`;
    return {
      solvedDeterministically: true,
      variant,
      pattern:
        variant === 'insert_position'
          ? 'Search Insert Position'
          : 'Lower Bound (First Index >= Target)',
      array: nums,
      target: tgt,
      foundAtIndex: foundExact ? low : null,
      answerSummary: summary,
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
      traceTable: trace,
      explanation: `${summary}. Checked ${trace.length} middle elements using half-open [low, high) bounds.`,
      code: buildCodeSnippet(variant, language),
    };
  }

  if (variant === 'upper_bound') {
    let low = 0;
    let high = nums.length;
    while (low < high) {
      iter += 1;
      const mid = low + Math.floor((high - low) / 2);
      if (nums[mid] <= tgt) {
        trace.push({
          iteration: iter,
          low,
          high: Math.min(high, nums.length - 1),
          mid,
          value: nums[mid],
          decision: `${nums[mid]} <= ${tgt} -> move right, set low = ${mid + 1}`,
        });
        low = mid + 1;
      } else {
        trace.push({
          iteration: iter,
          low,
          high: Math.min(high, nums.length - 1),
          mid,
          value: nums[mid],
          decision: `${nums[mid]} > ${tgt} -> set high = ${mid}`,
        });
        high = mid;
      }
    }
    const lastOcc = low > 0 && nums[low - 1] === tgt ? low - 1 : null;
    const summary =
      lastOcc !== null
        ? `Upper bound (first > ${tgt}) is index ${low}; last occurrence of ${tgt} is index ${lastOcc}`
        : `${tgt} not present; upper bound (first > ${tgt}) is index ${low}`;
    return {
      solvedDeterministically: true,
      variant,
      pattern: 'Upper Bound & Last Occurrence',
      array: nums,
      target: tgt,
      foundAtIndex: lastOcc,
      answerSummary: summary,
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
      traceTable: trace,
      explanation: `${summary}.`,
      code: buildCodeSnippet(variant, language),
    };
  }

  if (variant === 'rotated_search') {
    let low = 0;
    let high = nums.length - 1;
    let foundAt = -1;
    while (low <= high) {
      iter += 1;
      const mid = low + Math.floor((high - low) / 2);
      if (nums[mid] === tgt) {
        trace.push({ iteration: iter, low, high, mid, value: nums[mid], decision: `Target ${tgt} found at index ${mid}` });
        foundAt = mid;
        break;
      }
      if (nums[low] <= nums[mid]) {
        if (nums[low] <= tgt && tgt < nums[mid]) {
          trace.push({
            iteration: iter,
            low,
            high,
            mid,
            value: nums[mid],
            decision: `Left half [${low}..${mid}] sorted & contains ${tgt} -> set high = ${mid - 1}`,
          });
          high = mid - 1;
        } else {
          trace.push({
            iteration: iter,
            low,
            high,
            mid,
            value: nums[mid],
            decision: `Left half sorted without ${tgt} -> search right, set low = ${mid + 1}`,
          });
          low = mid + 1;
        }
      } else if (nums[mid] < tgt && tgt <= nums[high]) {
        trace.push({
          iteration: iter,
          low,
          high,
          mid,
          value: nums[mid],
          decision: `Right half [${mid}..${high}] sorted & contains ${tgt} -> set low = ${mid + 1}`,
        });
        low = mid + 1;
      } else {
        trace.push({
          iteration: iter,
          low,
          high,
          mid,
          value: nums[mid],
          decision: `Right half sorted without ${tgt} -> search left, set high = ${mid - 1}`,
        });
        high = mid - 1;
      }
    }
    return {
      solvedDeterministically: true,
      variant,
      pattern: 'Search in Rotated Sorted Array',
      array: nums,
      target: tgt,
      foundAtIndex: foundAt >= 0 ? foundAt : null,
      answerSummary:
        foundAt >= 0
          ? `Target ${tgt} found at index ${foundAt} (${trace.length} mid inspections)`
          : `Target ${tgt} not found (returns -1 after ${trace.length} mid inspections)`,
      timeComplexity: 'O(log n)',
      spaceComplexity: 'O(1)',
      traceTable: trace,
      explanation:
        foundAt >= 0
          ? `At each step, at least one half is strictly sorted. Binary search located ${tgt} at index ${foundAt}.`
          : `At each step, the sorted-half check eliminated the impossible range until low > high, so ${tgt} is absent (-1).`,
      code: buildCodeSnippet(variant, language),
    };
  }

  // Standard sorted array binary search
  let low = 0;
  let high = nums.length - 1;
  let foundAt = -1;
  while (low <= high) {
    iter += 1;
    const mid = low + Math.floor((high - low) / 2);
    const val = nums[mid];
    if (val === tgt) {
      trace.push({ iteration: iter, low, high, mid, value: val, decision: `Target ${tgt} found at index ${mid}` });
      foundAt = mid;
      break;
    }
    if (val < tgt) {
      trace.push({ iteration: iter, low, high, mid, value: val, decision: `${tgt} > ${val} -> set low = ${mid + 1}` });
      low = mid + 1;
    } else {
      trace.push({ iteration: iter, low, high, mid, value: val, decision: `${tgt} < ${val} -> set high = ${mid - 1}` });
      high = mid - 1;
    }
  }

  return {
    solvedDeterministically: true,
    variant: 'standard',
    pattern: 'Standard Binary Search',
    array: nums,
    target: tgt,
    foundAtIndex: foundAt >= 0 ? foundAt : null,
    answerSummary:
      foundAt >= 0
        ? `Target ${tgt} found at index ${foundAt} (${trace.length} middle elements inspected)`
        : `Target ${tgt} not found in array (returns -1; search stopped with low=${low} > high=${high})`,
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    traceTable: trace,
    explanation:
      foundAt >= 0
        ? `Starting with low=0 and high=${nums.length - 1}, binary search halved the range across ${trace.length} iteration(s) and found ${tgt} at index ${foundAt}.`
        : `Starting with low=0 and high=${nums.length - 1}, binary search checked ${trace.length} middle element(s) until low (${low}) > high (${high}), confirming ${tgt} is not in the array.`,
    code: buildCodeSnippet('standard', language),
  };
}

export async function solveBinaryQuestion(
  { question = '', variant = 'auto', array = null, target = null, language = 'Python' },
  { client, model = getGeminiModel() } = {}
) {
  const cleanQuestion = stripControlChars(String(question || ''));
  const extracted = extractInputsFromQuestion(cleanQuestion);
  const parsedArray = parseNumberArray(array).length > 0 ? parseNumberArray(array) : extracted.array;
  const parsedTarget =
    target !== null && target !== undefined && target !== '' && Number.isFinite(Number(target))
      ? Number(target)
      : extracted.target;

  const chosenVariant =
    variant && variant !== 'auto'
      ? variant
      : parsedArray.length > 0 || (parsedTarget !== null && /\bsqrt|square\s+root\b/i.test(cleanQuestion))
        ? detectVariantFromQuestion(cleanQuestion)
        : 'word_problem';

  if (chosenVariant !== 'word_problem') {
    const deterministic = traceBinarySearchDeterministic({
      array: parsedArray,
      target: parsedTarget,
      variant: chosenVariant,
      language,
    });
    if (deterministic) {
      return deterministic;
    }
  }

  if (!cleanQuestion) {
    const err = new Error('Enter a binary search question, or provide an array and target.');
    err.code = 'EMPTY_QUESTION';
    err.statusCode = 400;
    throw err;
  }

  const aiClient = client || createDefaultGeminiClient();
  const prompt = `LANGUAGE: ${language}\nPREFERRED VARIANT: ${chosenVariant}\nQUESTION:\n${cleanQuestion}${
    parsedArray.length ? `\nPARSED ARRAY: [${parsedArray.join(', ')}]` : ''
  }${parsedTarget !== null ? `\nPARSED TARGET: ${parsedTarget}` : ''}`;

  let lastError = null;
  let activeModel = model;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await aiClient.models.generateContent({
        model: activeModel,
        contents: prompt,
        config: {
          systemInstruction: AI_BINARY_SOLVE_SYSTEM,
          responseMimeType: 'application/json',
          responseSchema: AI_BINARY_SOLVE_SCHEMA,
          temperature: 0.2,
        },
      });
      const parsed = JSON.parse(extractTextFromResponse(response));
      return {
        solvedDeterministically: false,
        variant: chosenVariant,
        pattern: parsed.pattern || 'Binary Search',
        array: Array.isArray(parsed.array_values) ? parsed.array_values : parsedArray,
        target: parsedTarget,
        foundAtIndex: null,
        answerSummary: parsed.answer_summary,
        timeComplexity: parsed.time_complexity || 'O(log n)',
        spaceComplexity: parsed.space_complexity || 'O(1)',
        traceTable: Array.isArray(parsed.trace_table) ? parsed.trace_table : [],
        explanation: parsed.explanation,
        code: parsed.code || '',
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isModelNotFoundError(err) && activeModel !== MODEL_404_FALLBACK) {
        activeModel = MODEL_404_FALLBACK;
      }
    }
  }

  const failure = new Error(`Could not solve binary question: ${lastError?.message}`);
  failure.code = 'PROVIDER_FAILURE';
  failure.cause = lastError;
  throw failure;
}
