import { validateCard } from './cardSchema.js';

export const BINARY_SEARCH_CARD = validateCard({
  id: 'binary-search-31',
  title: 'Binary Search Trace',
  language: 'Pseudocode',
  difficulty: 'Beginner',
  problem_type: 'explain',
  problem_statement:
    'Consider the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56] (0-based indices). Explain how Binary Search locates the target element 31.',
  learning_objective:
    'Explain how Binary Search works on a sorted array, trace changes to low and high search boundaries, and identify the target position and number of middle elements inspected.',
  notes: [
    'Initialise low to the first index (0) and high to the last index (n - 1).',
    'Calculate the middle index: mid = floor((low + high) / 2).',
    'If array[mid] == target, target is found.',
    'If array[mid] < target, search the right half by setting low = mid + 1.',
    'If array[mid] > target, search the left half by setting high = mid - 1.',
    'Repeat while low <= high. Time complexity: O(log n), iterative space: O(1).',
  ].join('\n'),
  given_data: {
    arrays: [{ label: 'Sorted array', values: [3, 8, 12, 17, 23, 31, 38, 42, 56] }],
    inputs: [{ label: 'Target element', value: '31' }],
    code_snippet: '',
    trace_table: [
      { iteration: 1, low: 0, high: 8, mid: 4, value: 23, decision: '31 is greater. Set low = 5' },
      { iteration: 2, low: 5, high: 8, mid: 6, value: 38, decision: '31 is smaller. Set high = 5' },
      { iteration: 3, low: 5, high: 5, mid: 5, value: 31, decision: 'Target found' },
    ],
    final_result: {
      target: 31,
      foundAtIndex: 5,
      midsInspected: 3,
      searchSuccessful: true,
    },
  },
  rubric: [
    {
      id: 'initial_bounds',
      requirement: 'Initial values of low and high',
      key_facts: ['low = 0', 'high = 8'],
    },
    {
      id: 'mid_values',
      requirement: 'Each mid index and corresponding array element',
      key_facts: ['mid = 4 (23)', 'mid = 6 (38)', 'mid = 5 (31)'],
    },
    {
      id: 'boundary_updates',
      requirement: 'How low or high changes after each comparison',
      key_facts: ['low = 5', 'high = 5'],
    },
    {
      id: 'final_index',
      requirement: 'Final index where the target is found',
      key_facts: ['index 5', 'found at 5'],
    },
    {
      id: 'mids_inspected',
      requirement: 'Number of middle elements inspected',
      key_facts: ['3 middle elements', '3 mids'],
    },
  ],
  reference_answer:
    'Start with low = 0 and high = 8. Iteration 1: mid = floor((0 + 8) / 2) = 4, array[4] = 23; since 31 > 23, set low = 5. Iteration 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38; since 31 < 38, set high = 5. Iteration 3: mid = floor((5 + 5) / 2) = 5, array[5] = 31; target found at index 5. Total middle elements inspected: 3.',
  final_answer_facts: [
    'index 5',
    'found at 5',
    'ends at 5',
    '4, 6, 5',
    '3 middle elements',
    '3 mids',
    'mid = 5',
    'mid is 5',
    'mid = 6',
    'mid is 6',
    'high = 5',
    'array[5]',
    'array[6]',
  ],
  hint_plan: {
    hint1_direction:
      'Guide the learner to start with low = 0 and high = 8, compute the first middle index using mid = floor((low + high) / 2), and compare its value with 31.',
    hint2_direction:
      'Help the learner narrow the remaining search range after the first comparison by updating low = mid + 1 (or high = mid - 1) without revealing the final answer.',
    hint3_direction:
      'Guide the learner through the final narrowing step where the upper half shrinks back toward the target, and remind them to state both the final index and the count of middle elements inspected.',
  },
  common_misconceptions: [
    'linear_scan',
    'wrong_mid_formula',
    'low_equals_mid',
    'high_equals_mid',
    'one_based_indexing',
    'counting_all_elements',
    'missing_boundary_updates',
    'missing_mid_count',
  ],
  extension_next_step:
    'Trace Binary Search when the target is absent—for example, searching for 6 in [1, 4, 7, 10, 13]—to observe how low becomes greater than high and search terminates.',
});

export const PYTHON_REVERSE_STRING_CARD = validateCard({
  id: 'python-reverse-string',
  title: 'Python: Reverse a String',
  language: 'Python',
  difficulty: 'Beginner',
  problem_type: 'code',
  problem_statement:
    'Write a Python function reverse_string(s) that returns the reversed string using an explicit loop or two-pointer swap (without using slicing [::-1] or reversed()), and explain how it handles an empty string.',
  learning_objective:
    'Implement string reversal using iteration or two pointers in Python and reason about edge cases like empty or single-character strings.',
  notes: [
    'Python strings are immutable, so you either build a new string/list or swap characters inside list(s).',
    'Two-pointer approach: left starts at 0, right starts at len(s) - 1; swap while left < right, then join.',
    'Accumulator approach: iterate from the last index down to 0 (or prepend characters) to construct the reversed string.',
    'Edge cases: "" returns "", and a 1-character string returns itself.',
  ].join('\n'),
  given_data: {
    inputs: [
      { label: 'Example 1', value: 'reverse_string("hello") -> "olleh"' },
      { label: 'Example 2', value: 'reverse_string("") -> ""' },
    ],
    code_snippet: 'def reverse_string(s: str) -> str:\n    # Write your loop or two-pointer solution\n    pass',
  },
  rubric: [
    {
      id: 'iteration_logic',
      requirement: 'Uses an explicit loop or two-pointer swap without [::-1] or reversed()',
      key_facts: ['while left < right', 'for loop', 'range(len(s) - 1, -1, -1)'],
    },
    {
      id: 'immutability_handling',
      requirement: 'Handles Python string immutability cleanly (list conversion or accumulator)',
      key_facts: ['list(s)', '"".join', 'result +='],
    },
    {
      id: 'edge_case_empty',
      requirement: 'Explains or handles empty/single-character string safely',
      key_facts: ['empty string', '""', 'len(s)'],
    },
    {
      id: 'returns_result',
      requirement: 'Returns the reversed string',
      key_facts: ['return'],
    },
  ],
  reference_answer: `def reverse_string(s: str) -> str:
    chars = list(s)
    left = 0
    right = len(chars) - 1
    while left < right:
        chars[left], chars[right] = chars[right], chars[left]
        left += 1
        right -= 1
    return "".join(chars)

# Empty string "" has right = -1, so left < right is False immediately
# and the function safely returns "".`,
  final_answer_facts: [
    'chars[left], chars[right] = chars[right], chars[left]',
    'return "".join(chars)',
    'result = char + result',
  ],
  hint_plan: {
    hint1_direction:
      'Remind the learner that Python strings are immutable and ask how they could traverse indices from end to start or convert the string to a mutable list.',
    hint2_direction:
      'Guide the learner to trace the loop bounds or pointer movement (left moving up, right moving down while left < right) without writing the swap code for them.',
    hint3_direction:
      'Ask the learner to join the characters back into a string, return the result, and verify what happens when the input string is empty "".',
  },
  common_misconceptions: [
    'mutating_string_in_place',
    'using_slice_trick',
    'off_by_one_index',
    'missing_return',
  ],
  extension_next_step:
    'Use the same two-pointer pattern to check whether a string is a palindrome in O(1) extra space.',
});

export const CPP_POINTER_BASICS_CARD = validateCard({
  id: 'cpp-pointer-basics',
  title: 'C++: Pointers & Dereferencing',
  language: 'C++',
  difficulty: 'Beginner',
  problem_type: 'predict_output',
  problem_statement:
    'Predict the exact output printed by the C++ program below, and explain why the value of x changes even though x is never directly reassigned.',
  learning_objective:
    'Distinguish between a pointer address (&x) and dereferencing (*p), and trace how modifying *p updates the underlying variable.',
  notes: [
    'int* p = &x stores the memory address of x inside pointer p.',
    '*p accesses (dereferences) the value stored at that address—which is x itself.',
    'Updating *p modifies x directly; assigning int y = *p copies the current value into a separate variable y.',
  ].join('\n'),
  given_data: {
    code_snippet: [
      '#include <iostream>',
      '',
      'int main() {',
      '    int x = 10;',
      '    int* p = &x;',
      '    *p = *p + 5;',
      '    int y = *p;',
      '    std::cout << x << " " << y << "\\n";',
      '    return 0;',
      '}',
    ].join('\n'),
  },
  rubric: [
    {
      id: 'address_binding',
      requirement: 'Explains that p holds the memory address of x (&x)',
      key_facts: ['address of x', '&x'],
    },
    {
      id: 'dereference_update',
      requirement: 'Explains that *p = *p + 5 modifies x through dereferencing',
      key_facts: ['dereference', '*p modifies x', 'x becomes 15'],
    },
    {
      id: 'exact_output',
      requirement: 'States the exact printed output (15 15)',
      key_facts: ['15 15'],
    },
  ],
  reference_answer:
    'The pointer p stores the address of x (&x). Executing *p = *p + 5 dereferences p to read 10 and writes 15 back into x. Then int y = *p reads 15 into y. The program prints "15 15".',
  final_answer_facts: ['15 15', 'prints 15', 'outputs 15', 'x is 15', 'becomes 15'],
  hint_plan: {
    hint1_direction:
      'Ask the learner what &x gives to p on line 5, and what the * operator does when used in *p = *p + 5.',
    hint2_direction:
      'Guide the learner to trace the value stored at the memory location of x after *p = *p + 5.',
    hint3_direction:
      'Ask what value int y = *p copies from that address and what both x and y print side by side.',
  },
  common_misconceptions: [
    'confusing_pointer_with_copy',
    'pointer_arithmetic_on_address',
    'x_stays_10',
  ],
  extension_next_step:
    'Predict what happens if you add y = 99; after int y = *p;—does x change too, and why?',
});

export const JAVA_ARRAY_SUM_CARD = validateCard({
  id: 'java-array-sum',
  title: 'Java: Debug Array Sum Loop',
  language: 'Java',
  difficulty: 'Beginner',
  problem_type: 'debug',
  problem_statement:
    'The Java method sumArray(int[] nums) below has two bugs. Identify both bugs, explain what failure or wrong result each causes, and provide the corrected loop.',
  learning_objective:
    'Identify 0-based array indexing and valid upper loop bounds (< length) in Java to prevent missed elements and ArrayIndexOutOfBoundsException.',
  notes: [
    'Java arrays are 0-indexed: valid indices run from 0 through nums.length - 1.',
    'Starting at i = 1 skips nums[0].',
    'Using i <= nums.length accesses nums[nums.length] on the last iteration, throwing ArrayIndexOutOfBoundsException.',
  ].join('\n'),
  given_data: {
    inputs: [{ label: 'Test case', value: 'sumArray(new int[]{4, 5, 6}) should return 15' }],
    code_snippet: [
      'public static int sumArray(int[] nums) {',
      '    int total = 0;',
      '    for (int i = 1; i <= nums.length; i++) {',
      '        total += nums[i];',
      '    }',
      '    return total;',
      '}',
    ].join('\n'),
  },
  rubric: [
    {
      id: 'start_index_bug',
      requirement: 'Identifies that i = 1 skips the first element nums[0]',
      key_facts: ['i = 0', 'skips index 0', '0-indexed'],
    },
    {
      id: 'bound_bug',
      requirement: 'Identifies that i <= nums.length goes out of bounds (ArrayIndexOutOfBoundsException)',
      key_facts: ['i < nums.length', 'ArrayIndexOutOfBoundsException', 'out of bounds'],
    },
    {
      id: 'corrected_loop',
      requirement: 'Provides the fixed loop condition starting at 0 and ending before nums.length',
      key_facts: ['for (int i = 0; i < nums.length; i++)'],
    },
  ],
  reference_answer: `public static int sumArray(int[] nums) {
    int total = 0;
    for (int i = 0; i < nums.length; i++) {
        total += nums[i];
    }
    return total;
}

// Bug 1: Starting at i = 1 skipped nums[0] (0-based indexing).
// Bug 2: Using i <= nums.length accessed nums[nums.length], throwing ArrayIndexOutOfBoundsException.`,
  final_answer_facts: [
    'for (int i = 0; i < nums.length; i++)',
    'i = 0; i < nums.length',
    'i < nums.length',
  ],
  hint_plan: {
    hint1_direction:
      'Ask the learner to trace the loop on a small 3-element array like {4, 5, 6}: which index does i start at, and does it visit the first element?',
    hint2_direction:
      'Point out that Java valid indices for an array of length n stop at n - 1, and ask what happens on the final iteration when i equals nums.length.',
    hint3_direction:
      'Prompt the learner to combine both fixes into the loop header (start index and strict upper bound comparison) and explain the exception avoided.',
  },
  common_misconceptions: [
    'one_based_indexing',
    'only_fixing_one_bug',
    'off_by_one_upper_bound',
  ],
  extension_next_step:
    'Write an enhanced for-each loop (for (int n : nums)) in Java and compare when an index loop is still needed.',
});

export const SAMPLE_CARDS = Object.freeze([
  BINARY_SEARCH_CARD,
  PYTHON_REVERSE_STRING_CARD,
  CPP_POINTER_BASICS_CARD,
  JAVA_ARRAY_SUM_CARD,
]);

export function getSampleCardById(id) {
  return SAMPLE_CARDS.find((card) => card.id === id) || null;
}
