import { useCallback, useEffect, useState } from 'react';
import { ThemeProvider } from '@/design-system/ThemeProvider';
import { AccountApprovalsPage } from '@/features/approvals/AccountApprovalsPage';
import { AuditLogsPage } from '@/features/audit/AuditLogsPage';
import { AdminLoginPage } from '@/features/auth/AdminLoginPage';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { useAuth } from '@/features/auth/useAuth';
import { CompaniesSubscriptionsPage } from '@/features/companies/CompaniesSubscriptionsPage';
import { CatalogModerationPage } from '@/features/listings/CatalogModerationPage';
import { ReportedInquiriesPage } from '@/features/moderation/ReportedInquiriesPage';
import { AdminOverviewPage } from '@/features/overview/AdminOverviewPage';
import { AdminSettingsPage } from '@/features/settings/AdminSettingsPage';
import { SupportDeskPage } from '@/features/support/SupportDeskPage';

function normalizePath(path: string): string {
  const cleaned = path.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

function getHashPath(): string {
  const rawHash = window.location.hash;
  if (rawHash.startsWith('#/')) {
    const parsed = new URL(rawHash.slice(1), window.location.origin);
    return normalizePath(parsed.pathname);
  }
  return normalizePath(window.location.pathname || '/');
}

function AdminRoutes() {
  const { isLoading, isAuthenticated } = useAuth();
  const [pathname, setPathname] = useState<string>(getHashPath);

  useEffect(() => {
    if (!window.location.hash.startsWith('#/')) {
      const targetHash = `#${getHashPath()}`;
      const nextUrl =
        window.location.pathname && window.location.pathname !== '/'
          ? `/${targetHash}`
          : targetHash;
      window.history.replaceState(null, '', nextUrl);
    }
    const onHashChange = () => {
      setPathname(getHashPath());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: string) => {
    const cleaned = to.startsWith('#') ? to.slice(1) : to;
    const next = normalizePath(cleaned);
    const targetHash = `#${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setPathname(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (isLoading) {
    return (
      <div className="lg-ambient-canvas flex min-h-screen items-center justify-center p-6">
        <div className="lg-glass-elevated px-6 py-4 text-sm text-[var(--lg-text-secondary)]">
          Verifying administrator session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginPage />;
  }

  if (pathname === '/approvals') return <AccountApprovalsPage onNavigate={navigate} />;
  if (pathname === '/companies') return <CompaniesSubscriptionsPage onNavigate={navigate} />;
  if (pathname === '/listings') return <CatalogModerationPage onNavigate={navigate} />;
  if (pathname === '/moderation') return <ReportedInquiriesPage onNavigate={navigate} />;
  if (pathname === '/support') return <SupportDeskPage onNavigate={navigate} />;
  if (pathname === '/audit-logs') return <AuditLogsPage onNavigate={navigate} />;
  if (pathname === '/settings') return <AdminSettingsPage onNavigate={navigate} />;

  return <AdminOverviewPage onNavigate={navigate} />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AdminRoutes />
      </AuthProvider>
    </ThemeProvider>
  );
}
