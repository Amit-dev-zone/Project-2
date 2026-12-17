import { Router } from 'express';
import { USER_ROLES } from '../../domain/entities/User.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

export function createCourseRoutes(courseController, enrollmentController) {
  const router = Router();

  router.get('/', courseController.listPublished);
  router.get('/:courseId', courseController.getSyllabus);
  router.post(
    '/:courseId/enroll',
    authMiddleware,
    requireRole(USER_ROLES.STUDENT),
    enrollmentController.enroll
  );

  return router;
}
