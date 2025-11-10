import { Router } from 'express';
import { getClicksForJobHandler } from '../controllers/analyticsController.js';

const router = Router();

router.get('/:jobId', getClicksForJobHandler);

export default router;
