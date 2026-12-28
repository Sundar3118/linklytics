import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function DatabaseNotice() {
  const { health, refreshHealth } = useAuth();
  const { showToast } = useToast();
  const [retrying, setRetrying] = useState(false);

  if (!health || health.database.connected) {
    return null;
  }

  const { configured, hint } = health.database;

  const handleRetry = async () => {
    setRetrying(true);
    try {
      const updated = await api.retryHealth();
      await refreshHealth();
      if (updated.database.connected) {
        showToast('Connected to MongoDB Atlas.', 'success');
      } else {
        showToast('Still unable to reach MongoDB Atlas. Verify your Atlas settings and retry.', 'error');
      }
    } catch {
      showToast('Could not check database connection.', 'error');
    } finally {
      setRetrying(false);
    }
  };

  let title = 'MongoDB connection unavailable';
  let body =
    'Unable to reach your MongoDB Atlas cluster right now. Check your MONGODB_URI secret and Network Access settings.';

  if (!configured || hint === 'not_configured') {
    title = 'MongoDB is not configured';
    body = 'Set MONGODB_URI in your server environment variables to enable accounts, links, and analytics.';
  } else if (hint === 'ip_whitelist') {
    title = 'MongoDB Atlas IP access blocked';
    body =
      'MONGODB_URI is configured, but Atlas rejected the connection. In MongoDB Atlas, go to Network Access → Add IP Address → Allow Access from Anywhere (0.0.0.0/0), wait a moment, then click Retry.';
  } else if (hint === 'auth_failed') {
    title = 'MongoDB authentication failed';
    body =
      'Check the database username and password in MONGODB_URI (URL-encode special characters in the password).';
  } else if (hint === 'dns_failed') {
    title = 'MongoDB cluster hostname not resolved';
    body =
      'Verify the cluster hostname in MONGODB_URI and make sure your MongoDB Atlas cluster is not paused.';
  }

  return (
    <div
      role="status"
      className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-200/90">{body}</p>
      {configured && (
        <button
          type="button"
          onClick={() => void handleRetry()}
          disabled={retrying}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-amber-300 dark:border-amber-800 bg-white/80 dark:bg-amber-950/60 px-2.5 py-1 text-xs font-medium text-amber-900 dark:text-amber-100 hover:bg-white dark:hover:bg-amber-900/60 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'Checking…' : 'Retry connection'}</span>
        </button>
      )}
    </div>
  );
}
