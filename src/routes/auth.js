import { Router } from 'express'; // Use Router from express
import * as authController from '../controllers/authController.js'; // Ganti Jadi ES Module
import * as profileController from '../controllers/profileController.js';
import * as passwordController from '../controllers/passwordController.js';
import verifyJWT from '../middlewares/verifyJWT.js'; 

const router = Router();

router.post('/register', authController.register);
router.get('/verify', authController.verify);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', verifyJWT, authController.getMe);
router.put('/profile', verifyJWT, profileController.updateProfile);
router.get('/profile', verifyJWT, profileController.getProfile);
router.put('/profile', verifyJWT, profileController.updateProfile);
router.post('/forgot-password', passwordController.requestPasswordReset);
router.post('/reset-password', passwordController.resetPassword);
router.post('/change-password', verifyJWT, passwordController.changePassword);

export default router;