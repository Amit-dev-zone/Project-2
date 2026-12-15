import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from '../config/env.js';

/**
 * Builds and configures the Express application.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'axlero-lms-api' });
  });

  return app;
}
