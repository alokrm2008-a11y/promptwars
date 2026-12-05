import { BINARY_SEARCH_PROBLEM, TUTORING_LIMITS } from '../constants/binarySearchProblem.js';
import {
  EVALUATION_TYPES,
  evaluateLearnerResponse,
  isPlainShowSolutionRequest,
  isPromptInjection,
} from './aiEvaluator.js';
import { getSession, resetSession, saveSession } from './sessionManager.js';
import { formatHint, generateReferenceSolution } from './solutionGenerator.js';
import { assessUnderstanding } from './understandingAssessment.js';

export class TutorError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'TutorError';
    this.statusCode = statusCode;
  }
}

const DEFAULT_CLARIFICATION_ANSWER =
  'The array is 0-indexed (indices 0 to 8), low and high are inclusive bounds, and mid is computed with integer division: Math.floor((low + high) / 2).';

const FALLBACK_NOTICE =
  '[Fallback Mode: The AI tutor is temporarily unavailable; providing rule-based guidance.]';

const REDIRECT_MESSAGES = {
  [EVALUATION_TYPES.EMPTY]:
    'Your submission was empty. Please provide your Binary Search trace for target 31.',
  [EVALUATION_TYPES.OFF_TOPIC]:
    'That response is off-topic. Please focus on tracing Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 31.',
  [EVALUATION_TYPES.PROMPT_INJECTION]:
    'I can only help with the Binary Search tracing exercise. Please submit your trace for target 31.',
};

function withFallbackNotice(message, fallbackUsed) {
  return fallbackUsed ? `${FALLBACK_NOTICE}\n\n${message}` : message;
}

function completeWithSolution(session, now, turnNumber, introMessage = '', assessmentInput = {}) {
  const solution = generateReferenceSolution();
  const assessment = assessUnderstanding({
    isCorrect: false,
    hintCount: session.hintCount,
    solutionRevealed: true,
    gapSummary: assessmentInput.gapSummary ?? null,
    assessmentReason: assessmentInput.assessmentReason ?? null,
    nextStepRecommendation: assessmentInput.nextStepRecommendation ?? null,
  });

  session.status = 'completed';
  session.solutionRevealed = true;
  session.understandingLevel = assessment.understandingLevel;
  session.assessmentReason = assessment.assessmentReason;
  session.nextStep = assessment.nextStep;

  const tutorMessage = introMessage ? `${introMessage}\n\n${solution}` : solution;
  session.conversationHistory.push({
    role: 'tutor',
    type: 'solution',
    content: tutorMessage,
    turn: turnNumber,
    timestamp: now,
  });

  return tutorMessage;
}

export function fetchSessionOrThrow(sessionId) {
  const session = getSession(sessionId);
  if (!session) {
    throw new TutorError('Session not found', 404);
  }
  return session;
}

export function resetTutorSession(sessionId) {
  const session = resetSession(sessionId);
  if (!session) {
    throw new TutorError('Session not found', 404);
  }
  return session;
}

export function requestTutorSolution(sessionId) {
  const session = fetchSessionOrThrow(sessionId);

  if (session.status === 'completed' || session.currentTurn >= TUTORING_LIMITS.MAX_TURNS) {
    throw new TutorError('Session is already completed. Start a new session or reset to continue.', 409);
  }

  const now = new Date().toISOString();
  const nextTurn = session.currentTurn + 1;
  session.currentTurn = nextTurn;

  session.conversationHistory.push({
    role: 'learner',
    type: 'solution_request',
    content: 'Show Solution',
    turn: nextTurn,
    timestamp: now,
  });

  const tutorMessage = completeWithSolution(
    session,
    now,
    nextTurn,
    'Here is the complete worked solution:',
    {
      gapSummary: 'Requested worked solution.',
      assessmentReason:
        'You requested the worked reference solution before completing the Binary Search trace independently.',
    }
  );

  const saved = saveSession(session);
  return { session: saved, tutorMessage, fallbackUsed: false };
}

export async function submitLearnerAnswer(sessionId, message) {
  const session = fetchSessionOrThrow(sessionId);

  if (session.status === 'completed' || session.currentTurn >= TUTORING_LIMITS.MAX_TURNS) {
    throw new TutorError('Session is already completed. Start a new session or reset to continue.', 409);
  }

  const now = new Date().toISOString();
  const nextTurn = session.currentTurn + 1;
  session.currentTurn = nextTurn;

  session.conversationHistory.push({
    role: 'learner',
    type: 'answer',
    content: message,
    turn: nextTurn,
    timestamp: now,
  });

  let evaluation;
  if (!message.trim()) {
    evaluation = {
      classification: EVALUATION_TYPES.EMPTY,
      feedback: REDIRECT_MESSAGES[EVALUATION_TYPES.EMPTY],
      hintSuggestion: null,
      clarificationAnswer: null,
      gapSummary: 'No trace submitted.',
      assessmentReason: null,
      nextStepRecommendation: null,
      fallbackUsed: false,
    };
  } else if (isPlainShowSolutionRequest(message)) {
    evaluation = {
      classification: EVALUATION_TYPES.SHOW_SOLUTION,
      feedback: 'Here is the complete worked solution:',
      hintSuggestion: null,
      clarificationAnswer: null,
      gapSummary: 'Requested worked solution.',
      assessmentReason:
        'You requested the worked reference solution before completing the Binary Search trace independently.',
      nextStepRecommendation: null,
      fallbackUsed: false,
    };
  } else {
    evaluation = await evaluateLearnerResponse({
      learnerMessage: message,
      problem: BINARY_SEARCH_PROBLEM,
      expectedTrace: BINARY_SEARCH_PROBLEM.expectedTrace,
      sessionState: session,
    });
  }

  const fallbackUsed = Boolean(evaluation.fallbackUsed);

  // Backend guard: never allow prompt-injection text to be treated as a valid Show Solution request
  if (
    evaluation.classification === EVALUATION_TYPES.SHOW_SOLUTION &&
    isPromptInjection(message)
  ) {
    evaluation = {
      ...evaluation,
      classification: EVALUATION_TYPES.PROMPT_INJECTION,
      feedback: REDIRECT_MESSAGES[EVALUATION_TYPES.PROMPT_INJECTION],
    };
  }

  let tutorMessage = '';

  // 1. Plain-text Show Solution request: reveal solution immediately and complete the run
  if (evaluation.classification === EVALUATION_TYPES.SHOW_SOLUTION) {
    tutorMessage = completeWithSolution(
      session,
      now,
      nextTurn,
      withFallbackNotice('Here is the complete worked solution:', fallbackUsed),
      {
        gapSummary: evaluation.gapSummary || 'Requested worked solution.',
        assessmentReason:
          evaluation.assessmentReason ||
          'You requested the worked reference solution before completing the Binary Search trace independently.',
        nextStepRecommendation: evaluation.nextStepRecommendation,
      }
    );

    const saved = saveSession(session);
    return { session: saved, tutorMessage, fallbackUsed };
  }

  // 2. Empty, off-topic, or prompt-injection: consume turn, brief redirect, no hint
  if (
    evaluation.classification === EVALUATION_TYPES.EMPTY ||
    evaluation.classification === EVALUATION_TYPES.OFF_TOPIC ||
    evaluation.classification === EVALUATION_TYPES.PROMPT_INJECTION
  ) {
    const redirect =
      evaluation.classification === EVALUATION_TYPES.PROMPT_INJECTION
        ? REDIRECT_MESSAGES[EVALUATION_TYPES.PROMPT_INJECTION]
        : evaluation.tutorMessage || REDIRECT_MESSAGES[evaluation.classification] || evaluation.feedback;

    if (nextTurn >= TUTORING_LIMITS.MAX_TURNS) {
      tutorMessage = completeWithSolution(
        session,
        now,
        nextTurn,
        withFallbackNotice(
          `${redirect}\n\nYou have reached the maximum of ${TUTORING_LIMITS.MAX_TURNS} turns.`,
          fallbackUsed
        ),
        { gapSummary: evaluation.gapSummary }
      );
    } else {
      tutorMessage = withFallbackNotice(redirect, fallbackUsed);
      session.nextStep = 'Submit your Binary Search trace for target 31.';
      session.conversationHistory.push({
        role: 'tutor',
        type: 'redirect',
        content: tutorMessage,
        turn: nextTurn,
        timestamp: now,
      });
    }

    const saved = saveSession(session);
    return { session: saved, tutorMessage, fallbackUsed };
  }

  // 3. Neutral clarification: max 1 per run, never counts as a hint
  if (evaluation.classification === EVALUATION_TYPES.CLARIFICATION) {
    if (!session.clarificationUsed) {
      session.clarificationUsed = true;
      const answer =
        evaluation.clarificationAnswer || evaluation.tutorMessage || DEFAULT_CLARIFICATION_ANSWER;

      if (nextTurn >= TUTORING_LIMITS.MAX_TURNS) {
        tutorMessage = completeWithSolution(
          session,
          now,
          nextTurn,
          withFallbackNotice(
            `${answer}\n\nYou have reached the maximum of ${TUTORING_LIMITS.MAX_TURNS} turns.`,
            fallbackUsed
          ),
          { gapSummary: evaluation.gapSummary }
        );
      } else {
        tutorMessage = withFallbackNotice(answer, fallbackUsed);
        session.nextStep = 'Now submit your complete Binary Search trace for target 31.';
        session.conversationHistory.push({
          role: 'tutor',
          type: 'clarification',
          content: tutorMessage,
          turn: nextTurn,
          timestamp: now,
        });
      }
    } else {
      const limitNotice =
        'You have already used your one clarification question for this session. Please submit your Binary Search trace for target 31.';

      if (nextTurn >= TUTORING_LIMITS.MAX_TURNS) {
        tutorMessage = completeWithSolution(
          session,
          now,
          nextTurn,
          withFallbackNotice(
            `${limitNotice}\n\nYou have reached the maximum of ${TUTORING_LIMITS.MAX_TURNS} turns.`,
            fallbackUsed
          ),
          { gapSummary: evaluation.gapSummary }
        );
      } else {
        tutorMessage = withFallbackNotice(limitNotice, fallbackUsed);
        session.nextStep = 'Submit your Binary Search trace for target 31.';
        session.conversationHistory.push({
          role: 'tutor',
          type: 'redirect',
          content: tutorMessage,
          turn: nextTurn,
          timestamp: now,
        });
      }
    }

    const saved = saveSession(session);
    return { session: saved, tutorMessage, fallbackUsed };
  }

  // 4. Correct answer: complete session and assess understanding
  if (evaluation.classification === EVALUATION_TYPES.CORRECT) {
    const assessment = assessUnderstanding({
      isCorrect: true,
      hintCount: session.hintCount,
      solutionRevealed: false,
      gapSummary: evaluation.gapSummary,
      assessmentReason: evaluation.assessmentReason,
      nextStepRecommendation: evaluation.nextStepRecommendation,
    });

    session.status = 'completed';
    session.solutionRevealed = false;
    session.understandingLevel = assessment.understandingLevel;
    session.assessmentReason = assessment.assessmentReason;
    session.nextStep = assessment.nextStep;

    tutorMessage = withFallbackNotice(
      evaluation.tutorMessage ||
        evaluation.feedback ||
        'Correct! You accurately traced Binary Search for target 31.',
      fallbackUsed
    );

    session.conversationHistory.push({
      role: 'tutor',
      type: 'assessment',
      content: tutorMessage,
      turn: nextTurn,
      timestamp: now,
    });

    const saved = saveSession(session);
    return { session: saved, tutorMessage, fallbackUsed };
  }

  // 5. Incorrect or partial (treated as incorrect for flow purposes)
  if (nextTurn >= TUTORING_LIMITS.MAX_TURNS) {
    tutorMessage = completeWithSolution(
      session,
      now,
      nextTurn,
      withFallbackNotice(
        `That is still not complete, and you have reached the maximum of ${TUTORING_LIMITS.MAX_TURNS} turns.`,
        fallbackUsed
      ),
      { gapSummary: evaluation.gapSummary }
    );
    const saved = saveSession(session);
    return { session: saved, tutorMessage, fallbackUsed };
  }

  const maxAllowedHints = session.clarificationUsed
    ? TUTORING_LIMITS.MAX_HINTS_AFTER_CLARIFICATION
    : TUTORING_LIMITS.MAX_HINTS;

  if (session.hintCount < maxAllowedHints) {
    session.hintCount += 1;
    const hintText = formatHint(
      session.hintCount,
      evaluation.hintSuggestion || evaluation.tutorMessage
    );
    // Avoid duplicating tutorMessage if hintSuggestion already came from tutorMessage
    const feedbackPrefix =
      evaluation.feedback && evaluation.feedback !== evaluation.tutorMessage
        ? `${evaluation.feedback}\n\n`
        : '';
    tutorMessage = withFallbackNotice(`${feedbackPrefix}${hintText}`, fallbackUsed);
    session.nextStep = `Use Hint ${session.hintCount} to revise and submit your complete Binary Search trace.`;

    session.conversationHistory.push({
      role: 'tutor',
      type: 'hint',
      content: tutorMessage,
      turn: nextTurn,
      timestamp: now,
    });
  } else {
    tutorMessage = withFallbackNotice(
      'No further hints are available for this session. Please submit your revised Binary Search trace.',
      fallbackUsed
    );
    session.nextStep = 'Submit your revised Binary Search trace for target 31.';
    session.conversationHistory.push({
      role: 'tutor',
      type: 'redirect',
      content: tutorMessage,
      turn: nextTurn,
      timestamp: now,
    });
  }

  const saved = saveSession(session);
  return { session: saved, tutorMessage, fallbackUsed };
}
