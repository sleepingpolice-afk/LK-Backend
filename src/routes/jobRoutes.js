import { Router } from 'express';
import { getJobBySlugHandler, getJobsHandler } from '../controllers/jobController.js';

const router = Router();

router.get('/', getJobsHandler);
router.get('/:slug', getJobBySlugHandler);

export default router;
