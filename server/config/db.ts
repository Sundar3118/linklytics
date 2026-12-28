import mongoose from 'mongoose';
import { env } from './env.ts';

export type DatabaseHint =
  | 'not_configured'
  | 'ip_whitelist'
  | 'auth_failed'
  | 'dns_failed'
  | 'network_error'
  | null;

let connectionPromise: Promise<typeof mongoose> | null = null;
let lastConnectionError: string | null = null;
let lastConnectionHint: DatabaseHint = null;
let lastAttemptAt = 0;
let listenersAttached = false;

const RETRY_COOLDOWN_MS = 15_000;

function classifyMongoError(message: string): DatabaseHint {
  const lower = message.toLowerCase();
  if (
    lower.includes('whitelist') ||
    lower.includes('could not connect to any servers') ||
    lower.includes('server selection timed out') ||
    lower.includes('replicasetnoprimary') ||
    lower.includes('tlsv1 alert internal error') ||
    lower.includes('ssl alert number 80')
  ) {
    return 'ip_whitelist';
  }
  if (lower.includes('authentication failed') || lower.includes('bad auth')) {
    return 'auth_failed';
  }
  if (lower.includes('querysrv') || lower.includes('enotfound') || lower.includes('eai_again')) {
    return 'dns_failed';
  }
  return 'network_error';
}

function attachListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('connected', () => {
    lastConnectionError = null;
    lastConnectionHint = null;
    console.log('[Linklytics] Connected to MongoDB.');
  });

  mongoose.connection.on('disconnected', () => {
    if (isDatabaseConfigured()) {
      console.warn('[Linklytics] MongoDB connection closed.');
    }
  });

  mongoose.connection.on('error', (err: unknown) => {
    const message = err instanceof Error ? err.message : 'MongoDB connection error.';
    lastConnectionError = message;
    lastConnectionHint = classifyMongoError(message);
  });
}

export function isDatabaseConfigured(): boolean {
  return Boolean(env.mongoUri);
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDatabaseStatus(): {
  configured: boolean;
  connected: boolean;
  state: string;
  hint: DatabaseHint;
  error: string | null;
} {
  const stateMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const configured = isDatabaseConfigured();
  const connected = isDatabaseConnected();

  return {
    configured,
    connected,
    state: stateMap[mongoose.connection.readyState] || 'unknown',
    hint: !configured ? 'not_configured' : connected ? null : lastConnectionHint,
    error: connected ? null : lastConnectionError,
  };
}

export async function connectDatabase(force = false): Promise<void> {
  if (!env.mongoUri) {
    lastConnectionError = 'MONGODB_URI is not configured.';
    lastConnectionHint = 'not_configured';
    console.warn(
      '[Linklytics] MONGODB_URI is not set. Database-backed routes will return 503 until MongoDB Atlas is configured.'
    );
    return;
  }

  if (isDatabaseConnected()) {
    return;
  }

  if (connectionPromise) {
    await connectionPromise;
    return;
  }

  const now = Date.now();
  if (!force && lastAttemptAt > 0 && now - lastAttemptAt < RETRY_COOLDOWN_MS) {
    return;
  }

  attachListeners();
  mongoose.set('strictQuery', true);
  lastAttemptAt = now;

  connectionPromise = mongoose
    .connect(env.mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
      family: 4,
    })
    .then((instance) => {
      lastConnectionError = null;
      lastConnectionHint = null;
      return instance;
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'Unable to connect to MongoDB.';
      lastConnectionError = message;
      lastConnectionHint = classifyMongoError(message);
      if (lastConnectionHint === 'ip_whitelist') {
        console.warn(
          '[Linklytics] MongoDB Atlas connection blocked (IP whitelist or paused cluster):',
          message
        );
        console.warn(
          '[Linklytics] Fix in MongoDB Atlas: Security -> Network Access -> Add IP Address -> Allow Access from Anywhere (0.0.0.0/0), and confirm the cluster is Active.'
        );
      } else {
        console.error('[Linklytics] MongoDB connection error:', message);
      }
      connectionPromise = null;
      throw err;
    });

  await connectionPromise.catch(() => {
    // Error is recorded in lastConnectionError so the server stays up for diagnostics and retry.
  });
}

export async function ensureDatabaseConnection(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  if (isDatabaseConnected()) return true;
  await connectDatabase(false);
  return isDatabaseConnected();
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    connectionPromise = null;
  }
}
