export const UNDERSTANDING_LEVELS = {
  DEMONSTRATED: 'Demonstrated Understanding',
  DEVELOPING: 'Developing',
  GETTING_STARTED: 'Getting Started',
};

const DEFAULT_EXTENSION_NEXT_STEP =
  'Try tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target (such as 25) to practice the low > high termination condition.';

/**
 * Computes final understanding assessment based on session outcome.
 * Clarifications never lower understanding.
 * Always enforces the exact 3 official labels and never allows arbitrary mastery percentages.
 */
export function assessUnderstanding({
  isCorrect,
  hintCount,
  solutionRevealed,
  gapSummary = null,
  assessmentReason = null,
  nextStepRecommendation = null,
}) {
  const cleanReason =
    typeof assessmentReason === 'string' && assessmentReason.trim()
      ? assessmentReason.trim()
      : null;

  const cleanNextStep =
    typeof nextStepRecommendation === 'string' && nextStepRecommendation.trim()
      ? nextStepRecommendation.trim()
      : null;

  if (solutionRevealed || !isCorrect) {
    const gapNote = gapSummary && gapSummary !== 'None' ? ` Observed gap: ${gapSummary}` : '';
    return {
      understandingLevel: UNDERSTANDING_LEVELS.GETTING_STARTED,
      assessmentReason:
        cleanReason ||
        `The worked reference solution was required to complete the Binary Search trace.${gapNote}`,
      nextStep:
        cleanNextStep ||
        'Review how low, high, and mid update across all three iterations in the reference solution, then start a new run to trace it independently.',
    };
  }

  if (hintCount === 0) {
    return {
      understandingLevel: UNDERSTANDING_LEVELS.DEMONSTRATED,
      assessmentReason:
        cleanReason ||
        'Solved the complete Binary Search trace accurately on your own without using any hints.',
      nextStep: cleanNextStep || DEFAULT_EXTENSION_NEXT_STEP,
    };
  }

  return {
    understandingLevel: UNDERSTANDING_LEVELS.DEVELOPING,
    assessmentReason:
      cleanReason ||
      `Completed the Binary Search trace accurately after ${hintCount} hint${hintCount > 1 ? 's' : ''}.`,
    nextStep:
      cleanNextStep ||
      'Practice tracing Binary Search on a different target in the same array without hints to reinforce boundary updates.',
  };
}
