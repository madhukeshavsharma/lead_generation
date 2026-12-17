import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from '@/design-system/ThemeProvider';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { AuthModal, type AuthModalMode } from '@/features/auth/AuthModal';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { useAuth } from '@/features/auth/useAuth';
import { BuyerCatalogPage } from '@/features/buyerCatalog/BuyerCatalogPage';
import { SupplierCatalogPage } from '@/features/catalog/SupplierCatalogPage';
import { ContactPage } from '@/features/contact/ContactPage';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { LegalPage } from '@/features/legal/LegalPage';
import { SmartMatchesPage } from '@/features/matches/SmartMatchesPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { WelcomePage } from '@/features/welcome/WelcomePage';
import { GuestActivityToast } from '@/shared/components/GuestActivityToast';

interface RouteLocation {
  pathname: string;
  search: string;
}

const PROTECTED_ROUTES = new Set([
  '/profile',
  '/catalog',
  '/buyer-catalog',
  '/matches',
  '/settings',
]);

function getLocationSnapshot(): RouteLocation {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

function AppRoutes() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [location, setLocation] = useState<RouteLocation>(getLocationSnapshot);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | null>(null);
  const [postAuthRoute, setPostAuthRoute] = useState<string>('/profile');

  useEffect(() => {
    const handlePopState = () => {
      setLocation(getLocationSnapshot());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const commitRoute = useCallback((pathname: string, search = '') => {
    if (pathname !== window.location.pathname || search !== window.location.search) {
      window.history.pushState(null, '', `${pathname}${search}`);
      setLocation({ pathname, search });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const url = new URL(to, window.location.origin);

      if (url.pathname === '/login' || url.pathname === '/signup') {
        if (isAuthenticated) {
          setAuthModalMode(null);
          commitRoute('/profile');
          return;
        }
        const current = window.location.pathname || '/';
        if (
          PROTECTED_ROUTES.has(current) ||
          current === '/forgot-password' ||
          current === '/reset-password' ||
          current === '/login' ||
          current === '/signup'
        ) {
          commitRoute('/');
          setPostAuthRoute('/profile');
        } else if (current === '/leads' || current === '/contact') {
          setPostAuthRoute(current);
        } else {
          setPostAuthRoute('/profile');
        }
        setAuthModalMode(url.pathname === '/signup' ? 'signup' : 'login');
        return;
      }

      if (PROTECTED_ROUTES.has(url.pathname) && !isAuthenticated) {
        setPostAuthRoute(url.pathname);
        commitRoute(url.pathname, url.search);
        setAuthModalMode('login');
        return;
      }

      setAuthModalMode(null);
      commitRoute(url.pathname, url.search);
    },
    [commitRoute, isAuthenticated],
  );

  if (isLoading) {
    return (
      <div className="lg-ambient-canvas flex min-h-screen items-center justify-center p-4">
        <GlassCard variant="elevated" className="px-6 py-4 text-sm text-[var(--lg-text-secondary)]">
          Loading Sofons workspace...
        </GlassCard>
      </div>
    );
  }

  const { pathname, search } = location;
  const routeRequiresAuth = !isAuthenticated && PROTECTED_ROUTES.has(pathname);
  const isDirectAuthUrl = !isAuthenticated && (pathname === '/login' || pathname === '/signup');
  const activeAuthMode: AuthModalMode | null = isAuthenticated
    ? null
    : (authModalMode ??
      (isDirectAuthUrl ? (pathname === '/signup' ? 'signup' : 'login') : routeRequiresAuth ? 'login' : null));

  const handleCloseAuthModal = () => {
    setAuthModalMode(null);
    setPostAuthRoute('/profile');
    if (routeRequiresAuth || isDirectAuthUrl) {
      commitRoute('/');
    }
  };

  const handleAuthSuccess = () => {
    const target = routeRequiresAuth ? pathname : postAuthRoute;
    setAuthModalMode(null);
    setPostAuthRoute('/profile');
    commitRoute(target);
  };

  const routeElement = (() => {
    if (pathname === '/' || pathname === '' || pathname === '/login' || pathname === '/signup') {
      if (isAuthenticated && user && (pathname === '/login' || pathname === '/signup')) {
        return <ProfilePage key={user.id} onNavigate={navigate} />;
      }
      return <WelcomePage onNavigate={navigate} />;
    }

    if (pathname === '/forgot-password') {
      return <ForgotPasswordPage onNavigate={navigate} />;
    }

    if (pathname === '/reset-password') {
      const params = new URLSearchParams(search);
      const token = params.get('token') ?? '';
      return <ResetPasswordPage initialToken={token} onNavigate={navigate} />;
    }

    if (pathname === '/leads') {
      return <LeadsPage onNavigate={navigate} />;
    }

    if (pathname === '/contact') {
      return <ContactPage onNavigate={navigate} />;
    }

    if (pathname === '/terms') {
      return <LegalPage docType="terms" onNavigate={navigate} />;
    }

    if (pathname === '/privacy') {
      return <LegalPage docType="privacy" onNavigate={navigate} />;
    }

    if (pathname === '/profile') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <ProfilePage key={user.id} onNavigate={navigate} />;
    }

    if (pathname === '/catalog') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <SupplierCatalogPage onNavigate={navigate} />;
    }

    if (pathname === '/buyer-catalog') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <BuyerCatalogPage onNavigate={navigate} />;
    }

    if (pathname === '/matches') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <SmartMatchesPage onNavigate={navigate} />;
    }

    if (pathname === '/settings') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <SettingsPage onNavigate={navigate} />;
    }

    return (
      <NotFoundPage
        requestedPath={pathname}
        onNavigateHome={() => navigate('/')}
        onNavigate={navigate}
      />
    );
  })();

  return (
    <>
      {routeElement}
      {activeAuthMode && (
        <AuthModal
          mode={activeAuthMode}
          notice={
            routeRequiresAuth
              ? 'Please sign in or create an account to access your workspace.'
              : null
          }
          onModeChange={(nextMode) => setAuthModalMode(nextMode)}
          onClose={handleCloseAuthModal}
          onSuccess={handleAuthSuccess}
          onForgotPassword={() => {
            setAuthModalMode(null);
            commitRoute('/forgot-password');
          }}
        />
      )}
      {!isAuthenticated && !activeAuthMode && <GuestActivityToast onNavigate={navigate} />}
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
