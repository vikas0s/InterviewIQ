import { Router } from 'express';
import * as interviewController from '../controllers/interview.controller.js';
import authenticate from '../middleware/authenticate.js';
import validateRequest from '../middleware/validateRequest.js';
import {
  createInterviewSchema,
  submitAnswerSchema,
  runCodeSchema,
  submitCodeSchema,
  followUpReplySchema,
} from '../validators/interview.validator.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Protect all interview routes
router.use(authenticate);

router.post('/', aiLimiter, validateRequest(createInterviewSchema), interviewController.createInterview);
router.get('/', interviewController.getInterviews);
router.get('/:id', interviewController.getInterview);
router.post('/:id/start', interviewController.startInterview);
router.post('/:id/answers', aiLimiter, validateRequest(submitAnswerSchema), interviewController.submitAnswer);
router.post('/:id/run-code', aiLimiter, validateRequest(runCodeSchema), interviewController.runCode);
router.post('/:id/submit-code', aiLimiter, validateRequest(submitCodeSchema), interviewController.submitCode);
router.post('/:id/follow-up', aiLimiter, validateRequest(followUpReplySchema), interviewController.submitFollowUp);
router.post('/:id/next-question', interviewController.getNextQuestion);
router.post('/:id/complete', interviewController.completeInterview);
router.post('/:id/retry', aiLimiter, interviewController.retryInterview);
router.delete('/:id', interviewController.deleteInterview);

export default router;
