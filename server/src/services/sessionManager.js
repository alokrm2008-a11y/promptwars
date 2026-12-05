import { randomUUID } from 'node:crypto';
import { BINARY_SEARCH_PROBLEM } from '../constants/binarySearchProblem.js';

const sessions = new Map();

function buildInitialSessionState(sessionId) {
  const now = new Date().toISOString();
  return {
    sessionId,
    currentTurn: 0,
    hintCount: 0,
    clarificationUsed: false,
    conversationHistory: [
      {
        role: 'tutor',
        type: 'prompt',
        content: BINARY_SEARCH_PROBLEM.prompt,
        turn: 0,
        timestamp: now,
      },
    ],
    status: 'active',
    understandingLevel: null,
    assessmentReason: null,
    nextStep: 'Submit your Binary Search trace for target 31.',
    solutionRevealed: false,
  };
}

export function createSession() {
  const sessionId = randomUUID();
  const session = buildInitialSessionState(sessionId);
  sessions.set(sessionId, session);
  return structuredClone(session);
}

export function getSession(sessionId) {
  const session = sessions.get(sessionId);
  return session ? structuredClone(session) : null;
}

export function saveSession(session) {
  sessions.set(session.sessionId, structuredClone(session));
  return structuredClone(session);
}

export function resetSession(sessionId) {
  if (!sessions.has(sessionId)) {
    return null;
  }
  const fresh = buildInitialSessionState(sessionId);
  sessions.set(sessionId, fresh);
  return structuredClone(fresh);
}

export function clearAllSessions() {
  sessions.clear();
}
