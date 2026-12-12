import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller.js';
import authenticate from '../middleware/authenticate.js';

const router = Router();

router.use(authenticate);

router.get('/overview', analyticsController.getOverview);
router.get('/trends', analyticsController.getTrends);
router.get('/competencies', analyticsController.getCompetencies);
router.get('/roles', analyticsController.getRolePerformance);
router.get('/detailed', analyticsController.getDetailed);

export default router;
