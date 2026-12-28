import { ArrowLeft } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader';
import { useRouter } from '../context/RouterContext';

export function NotFoundPage() {
  const { navigate, pathname } = useRouter();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center px-6 py-20">
        <div className="w-full max-w-md text-center">
          <p className="font-mono text-sm font-semibold text-blue-600 dark:text-blue-400">404</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Page not found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            We could not find a page at{' '}
            <span className="font-mono text-slate-900 dark:text-slate-200">{pathname}</span>. Check
            the address or return to the homepage.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to homepage</span>
          </button>
        </div>
      </main>
    </div>
  );
}
