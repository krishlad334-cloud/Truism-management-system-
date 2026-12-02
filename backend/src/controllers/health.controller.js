import mongoose from 'mongoose';
import { sendError, sendSuccess } from '../utils/response.js';

/**
 * Report API and MongoDB connection health.
 * Returns 200 when MongoDB is connected and responds to ping, 503 otherwise.
 */
export async function getHealth(_req, res) {
  const isConnected =
    mongoose.connection.readyState === 1 && Boolean(mongoose.connection.db);

  if (!isConnected) {
    return sendError(res, 503, 'SERVICE_UNAVAILABLE', 'Database is not connected');
  }

  try {
    await mongoose.connection.db.admin().ping();
    return sendSuccess(res, {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return sendError(res, 503, 'SERVICE_UNAVAILABLE', 'Database ping failed');
  }
}
