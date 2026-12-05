export const BINARY_SEARCH_PROBLEM = {
  id: 'binary-search-31',
  title: 'Binary Search Trace',
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
  target: 31,
  prompt:
    'Explain how Binary Search locates target 31 in the sorted array [3, 8, 12, 17, 23, 31, 38, 42, 56]. Include: (1) initial values of low and high, (2) the mid index and corresponding array element in every iteration, (3) how low or high changes after each comparison, (4) the final index at which the target is found, and (5) the number of middle elements inspected.',
  expectedTrace: {
    iterations: [
      { iteration: 1, low: 0, high: 8, mid: 4, value: 23, comparison: '31 > 23', nextLow: 5, nextHigh: 8 },
      { iteration: 2, low: 5, high: 8, mid: 6, value: 38, comparison: '31 < 38', nextLow: 5, nextHigh: 5 },
      { iteration: 3, low: 5, high: 5, mid: 5, value: 31, comparison: '31 == 31', found: true },
    ],
    finalIndex: 5,
    inspectedCount: 3,
  },
  requiredCriteria: [
    'Initial low (0) and high (8)',
    'Every mid index and corresponding element',
    'Correct boundary updates',
    'Final index (5)',
    'Number of inspected middle elements (3)',
  ],
};

export const TUTORING_LIMITS = {
  MAX_TURNS: 3,
  MAX_HINTS: 2,
  MAX_HINTS_AFTER_CLARIFICATION: 1,
  MAX_CLARIFICATIONS: 1,
};
