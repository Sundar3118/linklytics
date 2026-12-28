import { useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { MyLinksPage } from './pages/MyLinksPage';
import { LinkDetailPage } from './pages/LinkDetailPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LinkErrorPage } from './pages/LinkErrorPage';
import { NotFoundPage } from './pages/NotFoundPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { pathname } = useRouter();
  const { isAuthenticated } = useAuth();

  if (pathname === '/' || pathname === '') {
    return <LandingPage />;
  }

  if (pathname === '/login') {
    if (isAuthenticated) {
      return (
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      );
    }
    return <LoginPage />;
  }

  if (pathname === '/register') {
    if (isAuthenticated) {
      return (
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      );
    }
    return <RegisterPage />;
  }

  if (pathname === '/dashboard') {
    return (
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>
    );
  }

  if (pathname === '/links') {
    return (
      <ProtectedRoute>
        <MyLinksPage />
      </ProtectedRoute>
    );
  }

  if (pathname.startsWith('/links/')) {
    const linkId = pathname.slice('/links/'.length).split('/')[0];
    if (linkId) {
      return (
        <ProtectedRoute>
          <LinkDetailPage linkId={linkId} />
        </ProtectedRoute>
      );
    }
  }

  if (pathname === '/analytics') {
    return (
      <ProtectedRoute>
        <AnalyticsPage />
      </ProtectedRoute>
    );
  }

  if (pathname === '/settings') {
    return (
      <ProtectedRoute>
        <SettingsPage />
      </ProtectedRoute>
    );
  }

  if (pathname === '/link-error' || pathname === '/expired') {
    return <LinkErrorPage />;
  }

  return <NotFoundPage />;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider>
            <AppRoutes />
          </RouterProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
