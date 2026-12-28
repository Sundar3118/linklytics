import { Clock, PauseCircle, Link2Off, ServerOff, ArrowLeft } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { useRouter } from '../context/RouterContext';
import { useAuth } from '../context/AuthContext';

export function LinkErrorPage() {
  const { search, navigate } = useRouter();
  const { isAuthenticated } = useAuth();
  const params = new URLSearchParams(search);
  const reason = params.get('reason') || 'not_found';
  const code = params.get('code') || '';

  const contentMap = {
    expired: {
      icon: Clock,
      heading: 'This short link has expired',
      message:
        'The expiration date set by the link owner has passed. Contact the sender if you need an updated URL.',
      accent: 'text-red-600 dark:text-red-400',
    },
    inactive: {
      icon: PauseCircle,
      heading: 'This short link is paused',
      message:
        'The link owner has temporarily deactivated this URL. Please check back later or contact the sender.',
      accent: 'text-amber-600 dark:text-amber-400',
    },
    invalid: {
      icon: Link2Off,
      heading: 'This destination URL is invalid',
      message:
        'Linklytics blocked redirection because the destination did not pass safety validation.',
      accent: 'text-red-600 dark:text-red-400',
    },
    unavailable: {
      icon: ServerOff,
      heading: 'Redirect service temporarily unavailable',
      message:
        'The link database could not be reached right now. Please try opening this link again shortly.',
      accent: 'text-slate-600 dark:text-slate-300',
    },
    not_found: {
      icon: Link2Off,
      heading: 'Short link not found',
      message:
        'We could not find a shortened link matching this code. Check the URL for typos or ask the sender for a new link.',
      accent: 'text-slate-600 dark:text-slate-300',
    },
  };

  const config =
    contentMap[reason as keyof typeof contentMap] || contentMap.not_found;
  const Icon = config.icon;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1523] p-8 sm:p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
            <Icon className={`h-6 w-6 ${config.accent}`} />
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {config.heading}
          </h1>

          {code && (
            <p className="mt-3 font-mono text-sm text-slate-500 dark:text-slate-400">
              Code: <span className="text-slate-900 dark:text-slate-100">/{code}</span>
            </p>
          )}

          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {config.message}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Go home</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:hover:bg-blue-500 transition-colors cursor-pointer"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Create a Link'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
