import type { Request, Response, NextFunction } from 'express';
import {
  ensureDatabaseConnection,
  getDatabaseStatus,
  isDatabaseConfigured,
} from '../config/db.ts';

export async function requireDatabase(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isDatabaseConfigured()) {
    res.status(503).json({
      error:
        'Database is not configured. Set MONGODB_URI in your server environment variables to enable accounts, links, and analytics.',
      code: 'DB_NOT_CONFIGURED',
    });
    return;
  }

  const ready = await ensureDatabaseConnection();
  if (!ready) {
    const status = getDatabaseStatus();
    if (status.hint === 'ip_whitelist') {
      res.status(503).json({
        error:
          'MongoDB Atlas blocked this server IP. In Atlas, open Network Access → Add IP Address → Allow Access from Anywhere (0.0.0.0/0), then try again.',
        code: 'DB_IP_NOT_WHITELISTED',
      });
      return;
    }
    if (status.hint === 'auth_failed') {
      res.status(503).json({
        error:
          'MongoDB Atlas authentication failed. Verify the database username and password in MONGODB_URI.',
        code: 'DB_AUTH_FAILED',
      });
      return;
    }
    if (status.hint === 'dns_failed') {
      res.status(503).json({
        error:
          'Could not resolve the MongoDB Atlas cluster hostname. Verify the cluster URL in MONGODB_URI and ensure the cluster is not paused.',
        code: 'DB_DNS_FAILED',
      });
      return;
    }

    res.status(503).json({
      error:
        'Unable to reach MongoDB right now. Verify your MONGODB_URI connection string and MongoDB Atlas Network Access settings.',
      code: 'DB_DISCONNECTED',
    });
    return;
  }

  next();
}
