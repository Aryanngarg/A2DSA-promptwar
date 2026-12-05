export const PROBLEM = Object.freeze({
  array: Object.freeze([3, 8, 12, 17, 23, 31, 38, 42, 56]),
  target: 31,
  initialLow: 0,
  initialHigh: 8,
  expectedIndex: 5,
  expectedMids: Object.freeze([4, 6, 5]),
  midsInspected: 3,
});

export const REFERENCE_STEPS = Object.freeze([
  Object.freeze({
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    value: 23,
    decision: '31 is greater. Set low = 5',
  }),
  Object.freeze({
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    value: 38,
    decision: '31 is smaller. Set high = 5',
  }),
  Object.freeze({
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    value: 31,
    decision: 'Target found',
  }),
]);

export const NEXT_STEP_EXTENSION =
  'Trace Binary Search when the target is absent—for example, searching for 6 in [1, 4, 7, 10, 13]—to see how low becomes greater than high and search terminates.';

export const CONCEPT_CARD_PUBLIC_TEXT = `Concept Card — Binary Search

A. Learning objective
By the end of the learning interaction, the learner should be able to explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.

B. Learning notes
What is Binary Search?
Binary Search is an efficient searching algorithm used to find an element in a sorted collection.
Instead of checking every element one by one, it repeatedly divides the search range into two halves.

How does it work?
For an array sorted in ascending order:
1. Initialise low to the first index and high to the last index.
2. Calculate the middle index: mid = floor((low + high) / 2)
3. Compare the middle element with the target:
   - If the middle element equals the target, the element has been found.
   - If the middle element is smaller than the target, continue searching the right half by updating low = mid + 1.
   - If the middle element is greater than the target, continue searching the left half by updating high = mid - 1.
4. Repeat while low <= high.
5. If low > high, the target is not present.

Important points
- The input must be sorted in ascending order.
- Array indexing starts from zero.
- Each iteration eliminates approximately half of the remaining search range.
- Time complexity: O(log n).
- Auxiliary space for the iterative approach: O(1).
- This card assumes that all array elements are distinct.

C. Practice problem
Sorted array: [3, 8, 12, 17, 23, 31, 38, 42, 56]
Target element: 31
Learner task: Explain how Binary Search locates the target, including:
1. Initial values of low and high.
2. The mid index and corresponding array element in every iteration.
3. How low or high changes after each comparison.
4. The final index at which the target is found.
5. The number of middle elements inspected.

Evaluation checkpoints
- Why Binary Search requires sorted input.
- How the middle index is calculated: mid = floor((low + high) / 2).
- Why one half of the search range can be discarded.
- How low and high are updated (low = mid + 1 or high = mid - 1).
- Why the algorithm terminates when the target is found or low > high.

Suggested hint progression
- Hint 1: Guide the learner to calculate the first middle index and compare its value with the target.
- Hint 2: Help the learner narrow the remaining search range based on the first comparison, without directly revealing the final answer.`;

export const CONCEPT_CARD_FULL_TEXT = `${CONCEPT_CARD_PUBLIC_TEXT}

D. Reference answer
Iteration 1: low = 0, high = 8, mid = 4, Array[4] = 23 -> 31 is greater. Set low = 5.
Iteration 2: low = 5, high = 8, mid = 6, Array[6] = 38 -> 31 is smaller. Set high = 5.
Iteration 3: low = 5, high = 5, mid = 5, Array[5] = 31 -> Target found.
Final result:
- Target element: 31
- Found at index: 5
- Middle elements inspected: 3
- Search successful: Yes
An answer is correct when it gives the mid sequence 4, 6, 5, the correct low/high updates (low=0, high=8 -> low=5 -> high=5), the final index 5, and 3 middle elements inspected. Equivalent prose explanations or tables are accepted. Partial answers count as incorrect for flow purposes.`;
