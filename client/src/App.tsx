import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from '@/design-system/ThemeProvider';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { AuthModal, type AuthModalMode } from '@/features/auth/AuthModal';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { GuestExploreModal } from '@/features/auth/GuestExploreModal';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { useAuth } from '@/features/auth/useAuth';
import { BuyerCatalogPage } from '@/features/buyerCatalog/BuyerCatalogPage';
import { SupplierCatalogPage } from '@/features/catalog/SupplierCatalogPage';
import { FavoritesPage } from '@/features/favorites/FavoritesPage';
import { CompanyProfilePage } from '@/features/companies/CompanyProfilePage';
import { UnlockedCompaniesPage } from '@/features/companies/UnlockedCompaniesPage';
import { ContactPage } from '@/features/contact/ContactPage';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { InquiriesPage } from '@/features/inquiries/InquiriesPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { LegalPage } from '@/features/legal/LegalPage';
import { SmartMatchesPage } from '@/features/matches/SmartMatchesPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SupportPage } from '@/features/support/SupportPage';
import { WelcomePage } from '@/features/welcome/WelcomePage';
import { GuestActivityToast } from '@/shared/components/GuestActivityToast';

interface RouteLocation {
  pathname: string;
  search: string;
}

const GUEST_NUDGE_DELAY_MS = 15_000;
const GUEST_NUDGE_STORAGE_KEY = 'sofons_guest_signup_prompt_dismissed';

const PROTECTED_ROUTES = new Set([
  '/profile',
  '/catalog',
  '/buyer-catalog',
  '/matches',
  '/favorites',
  '/inquiries',
  '/companies',
  '/settings',
  '/support',
]);

function normalizePath(path: string): string {
  const cleaned = path.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_ROUTES.has(pathname) || pathname.startsWith('/companies/');
}

function getLocationSnapshot(): RouteLocation {
  const rawHash = window.location.hash;
  if (rawHash.startsWith('#/')) {
    const parsed = new URL(rawHash.slice(1), window.location.origin);
    return {
      pathname: normalizePath(parsed.pathname),
      search: parsed.search || '',
    };
  }

  const fallbackPath = normalizePath(window.location.pathname || '/');
  return {
    pathname: fallbackPath,
    search: window.location.search || '',
  };
}

function AppRoutes() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [location, setLocation] = useState<RouteLocation>(getLocationSnapshot);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | null>(null);
  const [showGuestExploreModal, setShowGuestExploreModal] = useState(false);
  const [postAuthRoute, setPostAuthRoute] = useState<string>('/profile');
  const [guestPromptDismissed, setGuestPromptDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(GUEST_NUDGE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!window.location.hash.startsWith('#/')) {
      const initial = getLocationSnapshot();
      const targetHash = `#${initial.pathname}${initial.search}`;
      const nextUrl =
        window.location.pathname && window.location.pathname !== '/'
          ? `/${targetHash}`
          : targetHash;
      window.history.replaceState(null, '', nextUrl);
    }
    const handleHashChange = () => {
      setLocation(getLocationSnapshot());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const commitRoute = useCallback((pathname: string, search = '') => {
    const normalized = normalizePath(pathname);
    const targetHash = `#${normalized}${search}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setLocation({ pathname: normalized, search });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigate = useCallback(
    (to: string) => {
      const cleaned = to.startsWith('#') ? to.slice(1) : to;
      const url = new URL(cleaned, window.location.origin);
      const targetPath = normalizePath(url.pathname);

      if (targetPath === '/login' || targetPath === '/signup') {
        if (isAuthenticated) {
          setAuthModalMode(null);
          commitRoute('/profile');
          return;
        }
        const current = getLocationSnapshot().pathname;
        if (
          isProtectedPath(current) ||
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
        setShowGuestExploreModal(false);
        setAuthModalMode(targetPath === '/signup' ? 'signup' : 'login');
        return;
      }

      if (isProtectedPath(targetPath) && !isAuthenticated) {
        setPostAuthRoute(targetPath);
        commitRoute(targetPath, url.search);
        setShowGuestExploreModal(false);
        setAuthModalMode('login');
        return;
      }

      setShowGuestExploreModal(false);
      setAuthModalMode(null);
      commitRoute(targetPath, url.search);
    },
    [commitRoute, isAuthenticated],
  );

  const { pathname, search } = location;
  const routeRequiresAuth = !isAuthenticated && isProtectedPath(pathname);
  const isDirectAuthUrl = !isAuthenticated && (pathname === '/login' || pathname === '/signup');
  const activeAuthMode: AuthModalMode | null = isAuthenticated
    ? null
    : (authModalMode ??
      (isDirectAuthUrl ? (pathname === '/signup' ? 'signup' : 'login') : routeRequiresAuth ? 'login' : null));

  useEffect(() => {
    const isRecoveryRoute = pathname === '/forgot-password' || pathname === '/reset-password';
    if (
      isLoading ||
      isAuthenticated ||
      activeAuthMode !== null ||
      showGuestExploreModal ||
      guestPromptDismissed ||
      isRecoveryRoute
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setShowGuestExploreModal(true);
    }, GUEST_NUDGE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [activeAuthMode, guestPromptDismissed, isAuthenticated, isLoading, pathname, showGuestExploreModal]);

  const markGuestPromptDismissed = () => {
    setShowGuestExploreModal(false);
    setGuestPromptDismissed(true);
    try {
      window.sessionStorage.setItem(GUEST_NUDGE_STORAGE_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  if (isLoading) {
    return (
      <div className="lg-ambient-canvas flex min-h-screen items-center justify-center p-4">
        <GlassCard variant="elevated" className="px-6 py-4 text-sm text-[var(--lg-text-secondary)]">
          Loading Sofons workspace...
        </GlassCard>
      </div>
    );
  }

  const handleCloseAuthModal = () => {
    setAuthModalMode(null);
    setPostAuthRoute('/profile');
    if (routeRequiresAuth || isDirectAuthUrl) {
      commitRoute('/');
    }
  };

  const handleAuthSuccess = () => {
    const target = routeRequiresAuth ? pathname : postAuthRoute;
    setShowGuestExploreModal(false);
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

    if (pathname === '/favorites') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <FavoritesPage onNavigate={navigate} />;
    }

    if (pathname === '/inquiries') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <InquiriesPage onNavigate={navigate} />;
    }

    if (pathname === '/settings') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <SettingsPage onNavigate={navigate} />;
    }

    if (pathname === '/support') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <SupportPage onNavigate={navigate} />;
    }

    if (pathname === '/companies') {
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <UnlockedCompaniesPage onNavigate={navigate} />;
    }

    if (pathname.startsWith('/companies/')) {
      const companyId = decodeURIComponent(pathname.slice('/companies/'.length));
      if (!isAuthenticated || !user) {
        return <WelcomePage onNavigate={navigate} />;
      }
      return <CompanyProfilePage companyId={companyId} onNavigate={navigate} />;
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
      {!isAuthenticated && !activeAuthMode && showGuestExploreModal && (
        <GuestExploreModal
          onClose={markGuestPromptDismissed}
          onSignup={() => {
            markGuestPromptDismissed();
            setAuthModalMode('signup');
          }}
          onLogin={() => {
            markGuestPromptDismissed();
            setAuthModalMode('login');
          }}
        />
      )}
      {!isAuthenticated && !activeAuthMode && !showGuestExploreModal && (
        <GuestActivityToast onNavigate={navigate} />
      )}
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
