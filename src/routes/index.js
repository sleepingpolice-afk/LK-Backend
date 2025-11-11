import { Router } from 'express';
import analyticsRoutes from './analyticsRoutes.js';
import clickRoutes from './clickRoutes.js';
import clickEventsRoutes from './clickEventsRoutes.js';
import jobRoutes from './jobRoutes.js';
import authRoutes from './auth.js';

const router = Router();

router.use('/jobs', jobRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/click', clickRoutes);
router.use('/clicks', clickEventsRoutes);
router.use('/auth', authRoutes);

export default router;
