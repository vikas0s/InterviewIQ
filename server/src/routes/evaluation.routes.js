import { Router } from 'express';
import * as evaluationController from '../controllers/evaluation.controller.js';
import authenticate from '../middleware/authenticate.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(authenticate);

// Retry evaluation for a specific answer
router.post('/interviews/:id/answers/:answerId/evaluate', aiLimiter, evaluationController.retryEvaluation);

export default router;
