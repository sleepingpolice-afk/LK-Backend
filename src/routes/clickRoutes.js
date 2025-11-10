import { Router } from 'express';
import { recordClickHandler } from '../controllers/analyticsController.js';

const router = Router();

router.post('/', recordClickHandler);

export default router;
