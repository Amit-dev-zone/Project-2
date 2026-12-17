import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';

export function createAuthRoutes(authController) {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.get('/me', authMiddleware, authController.me);

  return router;
}
