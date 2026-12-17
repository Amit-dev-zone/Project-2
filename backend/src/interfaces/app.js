import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { AuthService } from '../application/services/AuthService.js';
import { env } from '../config/env.js';
import { AppError } from '../domain/errors/AppError.js';
import { MongooseUserRepository } from '../infrastructure/repositories/MongooseUserRepository.js';
import { createAuthController } from './controllers/authController.js';
import { createAuthRoutes } from './routes/authRoutes.js';

/**
 * Builds and configures the Express application with wired Clean Architecture dependencies.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'axlero-lms-api' });
  });

  // Composition root: infrastructure -> application -> interfaces
  const userRepository = new MongooseUserRepository();
  const authService = new AuthService(userRepository, {
    secret: env.jwtSecret,
    expiresIn: env.jwtExpiresIn,
  });
  const authController = createAuthController(authService);
  app.use('/api/auth', createAuthRoutes(authController));

  // Centralized error handling for Zod validation and AppError
  app.use((err, _req, res, _next) => {
    if (err instanceof ZodError) {
      return res.status(400).json({
        error: 'Validation failed.',
        details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
      });
    }
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('Unhandled API error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
