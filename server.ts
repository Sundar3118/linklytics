import { env } from './server/config/env.ts';
import { connectDatabase, disconnectDatabase } from './server/config/db.ts';
import { createExpressApp } from './server/app.ts';
import { startBackgroundJobs, stopBackgroundJobs } from './server/jobs/cron.ts';

async function bootstrap(): Promise<void> {
  const app = await createExpressApp();

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[Linklytics] Server listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  void connectDatabase();

  startBackgroundJobs();

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`[Linklytics] Received ${signal}. Shutting down gracefully...`);
    stopBackgroundJobs();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[Linklytics] Fatal startup error:', err);
  process.exit(1);
});
