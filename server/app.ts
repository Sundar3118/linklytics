import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import { env } from './config/env.ts';
import { connectDatabase, getDatabaseStatus } from './config/db.ts';
import authRoutes from './routes/auth.ts';
import urlRoutes from './routes/urls.ts';
import analyticsRoutes from './routes/analytics.ts';
import redirectRoutes, { handleShortRedirect } from './routes/redirect.ts';
import { apiLimiter, redirectLimiter } from './middleware/rateLimit.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { Url } from './models/Url.ts';
import { computeLinkStatus, SHORT_CODE_REGEX } from './utils/url.ts';

export async function createExpressApp(): Promise<express.Express> {
  const app = express();

  // Trust reverse proxy headers on Render / Cloud Run for accurate rate limiting & protocol.
  app.set('trust proxy', 1);

  // Security headers with relaxed CSP in development for Vite inline scripts/styles.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  // Strict CORS configuration (never wildcard with credentials on authenticated endpoints).
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (env.corsOrigins.length === 0) {
          // Same-origin / preview host fallback when CORS_ORIGIN is unset.
          callback(null, true);
          return;
        }
        if (env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    })
  );

  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));

  // Health & DB readiness endpoint (never leaks connection string or credentials).
  app.get('/api/health', (_req, res) => {
    const db = getDatabaseStatus();
    res.status(200).json({
      status: 'ok',
      service: 'Linklytics API',
      timestamp: new Date().toISOString(),
      database: {
        configured: db.configured,
        connected: db.connected,
        state: db.state,
        hint: db.hint,
      },
    });
  });

  // Explicit reconnect probe after updating MongoDB Atlas IP whitelist or resuming cluster.
  app.post('/api/health/retry', apiLimiter, async (_req, res) => {
    await connectDatabase(true);
    const db = getDatabaseStatus();
    res.status(200).json({
      status: 'ok',
      service: 'Linklytics API',
      timestamp: new Date().toISOString(),
      database: {
        configured: db.configured,
        connected: db.connected,
        state: db.state,
        hint: db.hint,
      },
    });
  });

  // Public status lookup used by the Expired / Not Found page (never exposes ownerId or private URLs).
  app.get('/api/public/resolve/:code', redirectLimiter, async (req, res) => {
    const code = String(req.params.code || '').trim();
    if (!SHORT_CODE_REGEX.test(code)) {
      res.status(400).json({ code, status: 'invalid' });
      return;
    }

    const db = getDatabaseStatus();
    if (!db.connected) {
      res.status(503).json({ code, status: 'unavailable' });
      return;
    }

    try {
      const link = await Url.findOne({ shortCode: code })
        .select('shortCode isActive expiresAt')
        .lean();

      if (!link) {
        res.status(404).json({ code, status: 'not_found' });
        return;
      }

      const status = computeLinkStatus(link);
      res.json({
        code: link.shortCode,
        status,
        expiresAt: link.expiresAt,
      });
    } catch {
      res.status(500).json({ code, status: 'unavailable' });
    }
  });

  // Mount REST API routes
  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/urls', urlRoutes);
  app.use('/api/analytics', analyticsRoutes);

  // Explicit redirect namespace (/r/:code)
  app.use('/r', redirectRoutes);

  // API 404 handler (before SPA fallback)
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Short-code root redirect handler (skips SPA routes, static files, and Vite assets)
  app.get('/:code', redirectLimiter, (req, res, next) => {
    const code = req.params.code || '';
    if (code.includes('.')) {
      next();
      return;
    }
    void handleShortRedirect(req, res, next);
  });

  // Serve Vite dev middleware in development or static dist/ in production.
  const distDir = path.resolve(process.cwd(), 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltDist) {
    app.use(express.static(distDir, { index: false, maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('*', (_req, res) => {
      res.status(503).send('Production build not found. Run `npm run build` first.');
    });
  }

  app.use(errorHandler);
  return app;
}
