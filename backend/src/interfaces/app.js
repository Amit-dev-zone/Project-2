import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { AnalyticsService } from '../application/services/AnalyticsService.js';
import { AuthService } from '../application/services/AuthService.js';
import { CourseService } from '../application/services/CourseService.js';
import { EnrollmentService } from '../application/services/EnrollmentService.js';
import { env } from '../config/env.js';
import { AppError } from '../domain/errors/AppError.js';
import { MongooseCourseRepository } from '../infrastructure/repositories/MongooseCourseRepository.js';
import { MongooseEnrollmentRepository } from '../infrastructure/repositories/MongooseEnrollmentRepository.js';
import { MongooseUserRepository } from '../infrastructure/repositories/MongooseUserRepository.js';
import { createAuthController } from './controllers/authController.js';
import { createCourseController } from './controllers/courseController.js';
import { createEnrollmentController } from './controllers/enrollmentController.js';
import { createInstructorCourseController } from './controllers/instructorCourseController.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createCourseRoutes } from './routes/courseRoutes.js';
import { createEnrollmentRoutes } from './routes/enrollmentRoutes.js';
import { createInstructorRoutes } from './routes/instructorRoutes.js';

/**
 * Builds and configures the Express application with wired Clean Architecture dependencies.
 * Accepts optional repository overrides for testing.
 */
export function createApp(deps = {}) {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'axlero-lms-api' });
  });

  // Composition root: infrastructure -> application -> interfaces
  const userRepository = deps.userRepository || new MongooseUserRepository();
  const courseRepository = deps.courseRepository || new MongooseCourseRepository();
  const enrollmentRepository = deps.enrollmentRepository || new MongooseEnrollmentRepository();

  const authService = new AuthService(userRepository, {
    secret: env.jwtSecret,
    expiresIn: env.jwtExpiresIn,
  });
  const courseService = new CourseService(courseRepository);
  const enrollmentService = new EnrollmentService(enrollmentRepository, courseRepository);
  const analyticsService = new AnalyticsService(
    courseRepository,
    enrollmentRepository,
    userRepository
  );

  const authController = createAuthController(authService);
  const courseController = createCourseController(courseService);
  const enrollmentController = createEnrollmentController(enrollmentService);
  const instructorCourseController = createInstructorCourseController(
    courseService,
    analyticsService
  );

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/courses', createCourseRoutes(courseController, enrollmentController));
  app.use('/api/enrollments', createEnrollmentRoutes(enrollmentController));
  app.use('/api/instructor', createInstructorRoutes(instructorCourseController));

  // Centralized error handling for Zod validation, CastError, and AppError
  app.use((err, _req, res, _next) => {
    if (err instanceof ZodError) {
      return res.status(400).json({
        error: 'Validation failed.',
        details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
      });
    }
    if (err?.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid resource identifier.' });
    }
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('Unhandled API error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
