import cors from 'cors';
import express from 'express';
import { getAllowedOrigins } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import apiRouter from './routes/index.js';
import { ApiError } from './utils/ApiError.js';

/**
 * Build and configure the TripNova Express application.
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');

  app.use(
    cors({
      origin(origin, callback) {
        const allowedOrigins = getAllowedOrigins();
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          new ApiError(403, 'CORS_FORBIDDEN', 'Origin not allowed by CORS policy')
        );
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
