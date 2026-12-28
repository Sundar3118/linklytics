import cron, { type ScheduledTask } from 'node-cron';
import { isDatabaseConnected } from '../config/db.ts';
import { Url } from '../models/Url.ts';

let expiryAuditTask: ScheduledTask | null = null;

export function startBackgroundJobs(): void {
  if (expiryAuditTask) {
    return;
  }

  // Runs every hour to audit expired links that are still flagged active.
  // Historical click events and expired link records are preserved for analytics.
  expiryAuditTask = cron.schedule('0 * * * *', async () => {
    if (!isDatabaseConnected()) {
      return;
    }

    try {
      const now = new Date();
      const result = await Url.updateMany(
        {
          isActive: true,
          expiresAt: { $ne: null, $lte: now },
        },
        {
          $set: { isActive: false },
        }
      );

      if (result.modifiedCount > 0) {
        console.log(
          `[Linklytics Cron] Deactivated ${result.modifiedCount} expired link(s) at ${now.toISOString()}.`
        );
      }
    } catch (err) {
      console.error('[Linklytics Cron] Failed to audit expired links:', err);
    }
  });
}

export function stopBackgroundJobs(): void {
  if (expiryAuditTask) {
    expiryAuditTask.stop();
    expiryAuditTask = null;
  }
}
