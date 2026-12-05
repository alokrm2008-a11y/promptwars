import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import healthRoutes from './routes/health.routes.js';
import tutorRoutes from './routes/tutor.routes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLIENT_DIST = resolve(__dirname, '../..', 'client/dist');

function parseAllowedOrigins() {
  const raw = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function createApp({
  tutorRateLimitMax = Number(process.env.TUTOR_RATE_LIMIT_MAX) || 60,
  serveClient = process.env.NODE_ENV === 'production',
  clientDistPath = DEFAULT_CLIENT_DIST,
} = {}) {
  const app = express();
  const allowedOrigins = parseAllowedOrigins();

  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server requests (no Origin header) or configured origins
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
    })
  );

  app.use(express.json({ limit: '16kb' }));

  const tutorRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: tutorRateLimitMax,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again in a minute.' },
  });

  app.use('/api', healthRoutes);
  app.use('/api/tutor', tutorRateLimiter, tutorRoutes);
  // Ensure unknown /api/* routes always return JSON 404 and never hit SPA fallback
  app.use('/api', notFoundHandler);

  if (serveClient && existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (_req, res) => {
      res.sendFile(join(clientDistPath, 'index.html'));
    });
  } else {
    app.use(notFoundHandler);
  }

  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
