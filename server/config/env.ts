import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const rawJwtSecret = process.env.JWT_SECRET?.trim();
const ephemeralFallbackSecret = crypto.randomBytes(32).toString('hex');

if (!rawJwtSecret) {
  console.warn(
    '[Linklytics] JWT_SECRET is not set. Using an ephemeral in-memory secret for this process. Set JWT_SECRET in production so sessions remain valid across restarts.'
  );
}

const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  jwtSecret: rawJwtSecret || ephemeralFallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  appUrl: (process.env.APP_URL?.trim() || '').replace(/\/+$/, ''),
  corsOrigins,
};
