import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

async function initDatabase() {
  if (!env.mongoUri) {
    console.warn('[TripNova] MONGO_URI is not set; starting without database connection.');
    return;
  }

  try {
    await connectDB(env.mongoUri);
    console.log('[TripNova] Connected to MongoDB.');
  } catch (error) {
    console.warn(`[TripNova] MongoDB connection unavailable: ${error.message}`);
  }
}

async function startServer() {
  await initDatabase();

  const server = app.listen(env.port, () => {
    console.log(`[TripNova] Backend listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[TripNova] Received ${signal}; shutting down gracefully.`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
