import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import authenticate from '../middleware/authenticate.js';
import validateRequest from '../middleware/validateRequest.js';
import { registerSchema, loginSchema, changePasswordSchema, firebaseAuthSchema } from '../validators/auth.validator.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', authLimiter, validateRequest(registerSchema), authController.register);
router.post('/login', authLimiter, validateRequest(loginSchema), authController.login);
router.post('/firebase', authLimiter, validateRequest(firebaseAuthSchema), authController.firebaseAuth);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.getMe);
router.patch('/password', authenticate, validateRequest(changePasswordSchema), authController.changePassword);

export default router;
