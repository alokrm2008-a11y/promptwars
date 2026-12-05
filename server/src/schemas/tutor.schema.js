import { z } from 'zod';

export const MAX_LEARNER_MESSAGE_LENGTH = 2000;

export const sessionIdParamSchema = z.object({
  id: z.string().uuid('Invalid session ID format'),
});

export const submitAnswerSchema = z.object({
  message: z
    .string({
      required_error: 'message is required',
      invalid_type_error: 'message must be a string',
    })
    .max(MAX_LEARNER_MESSAGE_LENGTH, `message must be at most ${MAX_LEARNER_MESSAGE_LENGTH} characters`),
});

export const geminiResponseSchema = z.object({
  classification: z.enum([
    'correct',
    'partial',
    'incorrect',
    'clarification',
    'off_topic',
    'prompt_injection',
  ]),
  gapSummary: z.string().min(1),
  misconception: z.string().min(1),
  assessmentReason: z.string().min(1),
  nextStepRecommendation: z.string().min(1),
  tutorMessage: z.string().min(1),
});

/**
 * Express middleware factory for validating req.params, req.body, or req.query with Zod.
 */
export function validateRequest({ params, body, query }) {
  return (req, res, next) => {
    try {
      if (params) {
        req.params = params.parse(req.params);
      }
      if (body) {
        req.body = body.parse(req.body);
      }
      if (query) {
        req.query = query.parse(req.query);
      }
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          error: 'Validation Error',
          details: err.errors.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        });
      }
      next(err);
    }
  };
}
