import { Router } from 'express';
import { USER_ROLES } from '../../domain/entities/User.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

export function createEnrollmentRoutes(enrollmentController) {
  const router = Router();

  router.get(
    '/me',
    authMiddleware,
    requireRole(USER_ROLES.STUDENT),
    enrollmentController.getMyEnrollments
  );

  return router;
}
