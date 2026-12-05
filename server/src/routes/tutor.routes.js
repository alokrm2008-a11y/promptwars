import { Router } from 'express';
import {
  getSessionState,
  postAnswer,
  postReset,
  postSolution,
  startSession,
} from '../controllers/tutor.controller.js';
import {
  sessionIdParamSchema,
  submitAnswerSchema,
  validateRequest,
} from '../schemas/tutor.schema.js';

const router = Router();

router.post('/sessions', startSession);

router.get(
  '/sessions/:id',
  validateRequest({ params: sessionIdParamSchema }),
  getSessionState
);

router.post(
  '/sessions/:id/answer',
  validateRequest({ params: sessionIdParamSchema, body: submitAnswerSchema }),
  postAnswer
);

router.post(
  '/sessions/:id/solution',
  validateRequest({ params: sessionIdParamSchema }),
  postSolution
);

router.post(
  '/sessions/:id/reset',
  validateRequest({ params: sessionIdParamSchema }),
  postReset
);

export default router;
