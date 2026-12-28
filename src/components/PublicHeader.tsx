import { useRouter } from '../context/RouterContext';
import { useAuth } from '../context/AuthContext';

export function PublicHeader() {
  const { navigate, pathname } = useRouter();
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Linklytics
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => (pathname === '/' ? navigate('#features') : navigate('/#features'))}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => (pathname === '/' ? navigate('#analytics') : navigate('/#analytics'))}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => (pathname === '/' ? navigate('#security') : navigate('/#security'))}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Security
          </button>
          <button
            type="button"
            onClick={() => (pathname === '/' ? navigate('#architecture') : navigate('/#architecture'))}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Architecture
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in
          </button>
        </nav>

        {/* Zone 3: One primary action */}
        <button
          type="button"
          onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isAuthenticated ? 'Open Dashboard' : 'Get Started'}
        </button>
      </div>
    </header>
  );
}
