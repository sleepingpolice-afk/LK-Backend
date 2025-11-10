import { Router } from 'express';
import { getAllAnalyticsHandler, getJobAnalyticsHandler } from '../controllers/analyticsController.js';

const router = Router();

router.get('/', getAllAnalyticsHandler);
router.get('/:jobId', getJobAnalyticsHandler);

export default router;
