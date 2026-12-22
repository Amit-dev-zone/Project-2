import { Router } from 'express';
import { USER_ROLES } from '../../domain/entities/User.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/requireRole.js';

export function createInstructorRoutes(instructorCourseController) {
  const router = Router();

  router.use(authMiddleware, requireRole(USER_ROLES.INSTRUCTOR));

  router.get('/courses', instructorCourseController.listCourses);
  router.post('/courses', instructorCourseController.createCourse);
  router.get('/courses/:id', instructorCourseController.getCourseById);
  router.put('/courses/:id', instructorCourseController.updateCourse);
  router.get('/courses/:id/analytics', instructorCourseController.getAnalytics);

  return router;
}
