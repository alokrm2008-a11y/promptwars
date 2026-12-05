import { BINARY_SEARCH_PROBLEM } from '../constants/binarySearchProblem.js';

/**
 * Generates the canonical worked reference solution for the Binary Search problem.
 */
export function generateReferenceSolution() {
  const { array, target, expectedTrace } = BINARY_SEARCH_PROBLEM;
  return [
    `Reference Solution for Binary Search (array: [${array.join(', ')}], target: ${target}):`,
    '',
    '1. Why sorted input is required:',
    '   Binary Search compares the target to the middle element to discard half of the remaining range each step. That elimination is only valid when the array is sorted.',
    '',
    '2. Initial bounds:',
    '   low = 0, high = 8',
    '',
    '3. Step-by-step trace:',
    '   - Iteration 1: low = 0, high = 8, mid = 4, array[4] = 23. Since 31 > 23, set low = 5.',
    '   - Iteration 2: low = 5, high = 8, mid = 6, array[6] = 38. Since 31 < 38, set high = 5.',
    '   - Iteration 3: low = 5, high = 5, mid = 5, array[5] = 31. Target found!',
    '',
    `4. Final index: ${expectedTrace.finalIndex}`,
    `5. Middle elements inspected: ${expectedTrace.inspectedCount}`,
  ].join('\n');
}

/**
 * Formats a hint message for the given hint number (1 or 2).
 */
export function formatHint(hintNumber, aiHintSuggestion) {
  const fallbackHints = {
    1: 'Hint 1: First explain why Binary Search requires a sorted array. Then start with low = 0, high = 8, compute mid = 4 (array[4] = 23), and update the lower bound since 31 > 23.',
    2: 'Hint 2: From low = 5, high = 8, check mid = 6 (array[6] = 38). Because 31 < 38, set high = 5, then inspect mid = 5 and state both the final index and total middle elements inspected.',
  };

  if (aiHintSuggestion && typeof aiHintSuggestion === 'string' && aiHintSuggestion.trim()) {
    return `Hint ${hintNumber}: ${aiHintSuggestion.replace(/^Hint\s*\d+:\s*/i, '').trim()}`;
  }

  return fallbackHints[hintNumber] || fallbackHints[1];
}
