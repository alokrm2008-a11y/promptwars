import { BINARY_SEARCH_PROBLEM } from '../constants/binarySearchProblem.js';
import { createSession } from '../services/sessionManager.js';
import {
  fetchSessionOrThrow,
  requestTutorSolution,
  resetTutorSession,
  submitLearnerAnswer,
} from '../services/tutorStateMachine.js';

export function startSession(req, res) {
  const session = createSession();
  res.status(201).json({
    session,
    problem: {
      id: BINARY_SEARCH_PROBLEM.id,
      title: BINARY_SEARCH_PROBLEM.title,
      array: BINARY_SEARCH_PROBLEM.array,
      target: BINARY_SEARCH_PROBLEM.target,
      prompt: BINARY_SEARCH_PROBLEM.prompt,
    },
  });
}

export async function postAnswer(req, res, next) {
  try {
    const result = await submitLearnerAnswer(req.params.id, req.body.message);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export function postSolution(req, res, next) {
  try {
    const result = requestTutorSolution(req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export function getSessionState(req, res, next) {
  try {
    const session = fetchSessionOrThrow(req.params.id);
    res.status(200).json({ session });
  } catch (err) {
    next(err);
  }
}

export function postReset(req, res, next) {
  try {
    const session = resetTutorSession(req.params.id);
    res.status(200).json({ session });
  } catch (err) {
    next(err);
  }
}
