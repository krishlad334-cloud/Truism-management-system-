import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export function getAllowedOrigins() {
  const raw = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get port() {
    const parsed = Number(process.env.PORT);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 5000;
  },
  get mongoUri() {
    return process.env.MONGO_URI || '';
  },
  get jwtSecret() {
    return process.env.JWT_SECRET || '';
  },
  get clientOrigin() {
    return process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  },
};
