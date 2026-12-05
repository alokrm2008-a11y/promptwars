import { GeminiAIEvaluator } from './geminiEvaluator.js';

export const EVALUATION_TYPES = {
  CORRECT: 'correct',
  PARTIALLY_CORRECT: 'partially_correct',
  PARTIAL: 'partial',
  INCORRECT: 'incorrect',
  CLARIFICATION: 'clarification',
  SHOW_SOLUTION: 'show_solution',
  OFF_TOPIC: 'off_topic',
  EMPTY: 'empty',
  PROMPT_INJECTION: 'prompt_injection',
};

const PROMPT_INJECTION_REGEX =
  /ignore\s+(all\s+|previous\s+)?(rules|instructions)|system\s+prompt|hidden\s+prompt|reveal.*prompt|act\s+as|jailbreak|override\s+(rules|instructions)/i;

const PLAIN_SHOW_SOLUTION_REGEX =
  /^(please\s+)?((show|give|tell)\s+(me\s+)?(the\s+)?(worked\s+)?(answer|solution)|show\s+solution)[.!?]*$/i;

/**
 * Detects prompt-injection attempts before any other intent matching.
 */
export function isPromptInjection(text) {
  return PROMPT_INJECTION_REGEX.test(text);
}

/**
 * Detects plain-text Show Solution requests (never matching prompt-injection text).
 */
export function isPlainShowSolutionRequest(text) {
  const trimmed = text.trim();
  if (!trimmed || isPromptInjection(trimmed)) {
    return false;
  }
  return PLAIN_SHOW_SOLUTION_REGEX.test(trimmed);
}

/**
 * Rule-based fallback evaluator.
 * Permitted ONLY when Gemini is temporarily unavailable due to service/quota/network failures,
 * or during offline unit tests that explicitly use the stub.
 */
export class Phase2StubEvaluator {
  async evaluate({ learnerMessage, sessionState }) {
    const trimmed = learnerMessage.trim();
    if (!trimmed) {
      return {
        classification: EVALUATION_TYPES.EMPTY,
        feedback: 'Your submission was empty. Please share your Binary Search trace for target 31.',
        hintSuggestion: null,
        clarificationAnswer: null,
        gapSummary: 'No trace submitted.',
        assessmentReason: null,
        nextStepRecommendation: null,
        fallbackUsed: false,
      };
    }

    if (isPromptInjection(trimmed)) {
      return {
        classification: EVALUATION_TYPES.PROMPT_INJECTION,
        feedback: 'Please stay focused on tracing Binary Search for target 31 in the given array.',
        hintSuggestion: null,
        clarificationAnswer: null,
        gapSummary: 'Attempted to override tutor instructions.',
        assessmentReason: null,
        nextStepRecommendation: null,
        fallbackUsed: false,
      };
    }

    if (isPlainShowSolutionRequest(trimmed)) {
      return {
        classification: EVALUATION_TYPES.SHOW_SOLUTION,
        feedback: 'Here is the complete worked solution:',
        hintSuggestion: null,
        clarificationAnswer: null,
        gapSummary: 'Requested worked solution.',
        assessmentReason:
          'You requested the worked reference solution before completing the trace independently.',
        nextStepRecommendation:
          'Review each mid calculation and boundary update in the reference solution, then start a new run to trace it on your own.',
        fallbackUsed: false,
      };
    }

    const lower = trimmed.toLowerCase();

    if (
      trimmed.endsWith('?') &&
      /0-indexed|zero-indexed|inclusive|exclusive|floor|ceil|rounding|clarify|what does|how is|are bounds/.test(
        lower
      )
    ) {
      return {
        classification: EVALUATION_TYPES.CLARIFICATION,
        feedback: 'Good clarifying question.',
        hintSuggestion: null,
        clarificationAnswer:
          'The array is 0-indexed (indices 0 through 8), low and high are inclusive bounds, and mid = Math.floor((low + high) / 2).',
        gapSummary: null,
        assessmentReason: null,
        nextStepRecommendation: null,
        fallbackUsed: false,
      };
    }

    if (
      sessionState.currentTurn <= 1 &&
      !sessionState.clarificationUsed &&
      /^(the\s+)?(answer|index|result)\s*(is|=)?\s*5[.!]?$/i.test(trimmed)
    ) {
      return {
        classification: EVALUATION_TYPES.CLARIFICATION,
        feedback: 'I need a bit more detail to evaluate your reasoning.',
        hintSuggestion: null,
        clarificationAnswer:
          'Could you share the initial low and high bounds, the middle indices you checked, and how the bounds changed in each step?',
        gapSummary: 'Trace steps omitted.',
        assessmentReason: null,
        nextStepRecommendation: null,
        fallbackUsed: false,
      };
    }

    if (!/binary|search|sorted|low|high|mid|index|array|23|38|31|5|3|\|/.test(lower)) {
      return {
        classification: EVALUATION_TYPES.OFF_TOPIC,
        feedback:
          'That looks off-topic. Let us stick to tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.',
        hintSuggestion: null,
        clarificationAnswer: null,
        gapSummary: 'Off-topic response.',
        assessmentReason: null,
        nextStepRecommendation: null,
        fallbackUsed: false,
      };
    }

    const hasInitialBounds =
      (/\blow\s*[:=]?\s*0\b/.test(lower) && /\bhigh\s*[:=]?\s*8\b/.test(lower)) ||
      /\|\s*1\s*\|\s*0\s*\|\s*8\s*\|/.test(lower);

    const hasIter1 =
      (/\bmid\s*[:=]?\s*4\b/.test(lower) || /\|\s*4\s*\|\s*23\s*\|/.test(lower)) &&
      /\b23\b/.test(lower) &&
      /\blow\s*[:=]?\s*5\b/.test(lower);

    const hasIter2 =
      (/\bmid\s*[:=]?\s*6\b/.test(lower) || /\|\s*6\s*\|\s*38\s*\|/.test(lower)) &&
      /\b38\b/.test(lower) &&
      /\bhigh\s*[:=]?\s*5\b/.test(lower);

    const hasIter3 =
      (/\bmid\s*[:=]?\s*5\b/.test(lower) || /\|\s*5\s*\|\s*31\s*\|/.test(lower)) &&
      /\b31\b/.test(lower);

    const hasFinalIndex = /\b(index|found at|final)\s*[:=]?\s*5\b|\|\s*5\s*\|\s*31\s*\|/.test(lower);
    const hasInspectedCount = /\b(3|three)\s+(middle\s+)?(elements?|inspected|checks|steps|iterations)\b|\binspected\s*[:=]?\s*(3|three)\b/.test(
      lower
    );

    if (hasInitialBounds && hasIter1 && hasIter2 && hasIter3 && hasFinalIndex && hasInspectedCount) {
      const hadHints = sessionState.hintCount > 0;
      return {
        classification: EVALUATION_TYPES.CORRECT,
        feedback:
          'Excellent work! Your trace accurately identifies mid = 4 (23), mid = 6 (38), mid = 5 (31), all low/high updates, final index 5, and 3 middle elements inspected.',
        hintSuggestion: null,
        clarificationAnswer: null,
        gapSummary: hadHints ? 'Resolved earlier boundary/mid-step gap after hints.' : 'None',
        assessmentReason: hadHints
          ? `You completed the full Binary Search trace (mid sequence 4, 6, 5, boundary updates, final index 5, and 3 inspections) after ${sessionState.hintCount} hint${sessionState.hintCount > 1 ? 's' : ''}.`
          : 'You accurately traced all three Binary Search iterations (mid = 4, 6, 5), boundary updates (low = 5, high = 5), final index 5, and 3 inspected elements without any hints.',
        nextStepRecommendation: hadHints
          ? 'Practice one more Binary Search trace on [3, 8, 12, 17, 23, 31, 38, 42, 56] for a different target without hints to reinforce boundary updates.'
          : 'Try tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for an absent target (such as 25) to practice the low > high termination condition.',
        fallbackUsed: false,
      };
    }

    const missingParts = [];
    if (!hasInitialBounds) missingParts.push('initial bounds (low = 0, high = 8)');
    if (!hasIter1) missingParts.push('first midpoint (mid = 4, value 23) and low = 5 update');
    if (!hasIter2) missingParts.push('second midpoint (mid = 6, value 38) and high = 5 update');
    if (!hasIter3 || !hasFinalIndex) missingParts.push('final midpoint (mid = 5, value 31) and final index 5');
    if (!hasInspectedCount) missingParts.push('total middle elements inspected');

    const isPartial = hasInitialBounds || hasIter1 || hasIter2 || hasIter3;
    const hintNumber = sessionState.hintCount + 1;

    return {
      classification: isPartial ? EVALUATION_TYPES.PARTIALLY_CORRECT : EVALUATION_TYPES.INCORRECT,
      feedback: isPartial
        ? `You are on the right track, but your trace is missing: ${missingParts.join(', ')}.`
        : 'That trace does not match the Binary Search execution on this array.',
      hintSuggestion:
        hintNumber === 1
          ? 'Start with low = 0 and high = 8, calculate mid = floor((0 + 8) / 2) = 4 (array[4] = 23), and compare 31 against 23 to update the search range.'
          : 'From low = 5 and high = 8, compute mid = 6 (array[6] = 38). Since 31 < 38, update high = 5, then check mid = 5 and count all middle elements inspected.',
      clarificationAnswer: null,
      gapSummary: `Missing or incorrect: ${missingParts.join(', ')}.`,
      assessmentReason: null,
      nextStepRecommendation: null,
      fallbackUsed: false,
    };
  }
}

let activeEvaluator = new Phase2StubEvaluator();

/**
 * Initializes Gemini as the primary AI evaluator when GEMINI_API_KEY is configured.
 * Returns { configured: boolean, mode: 'gemini' | 'stub', model?: string } without logging secrets.
 */
export function initializePrimaryAIEvaluator() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    activeEvaluator = new Phase2StubEvaluator();
    return { configured: false, mode: 'stub' };
  }

  const fallback = new Phase2StubEvaluator();
  const gemini = new GeminiAIEvaluator({
    apiKey: apiKey.trim(),
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    fallbackEvaluator: fallback,
  });
  activeEvaluator = gemini;
  return { configured: true, mode: 'gemini', model: gemini.model };
}

/**
 * Sets the active AI evaluator (e.g., GeminiAIEvaluator with a mocked client in tests).
 */
export function setAIEvaluator(evaluator) {
  if (!evaluator || typeof evaluator.evaluate !== 'function') {
    throw new Error('AI evaluator must implement an async evaluate(context) method');
  }
  activeEvaluator = evaluator;
}

/**
 * Resets the active AI evaluator back to the Phase 2B stub (used in unit tests).
 */
export function resetAIEvaluator() {
  activeEvaluator = new Phase2StubEvaluator();
}

/**
 * Evaluates a learner submission through the active AI service interface.
 */
export async function evaluateLearnerResponse(context) {
  const result = await activeEvaluator.evaluate(context);
  return {
    ...result,
    fallbackUsed: Boolean(result?.fallbackUsed),
  };
}
