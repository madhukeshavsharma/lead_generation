import { ArrowLeft, Compass, Home, Layers, Mail } from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { APP_CONFIG } from '@/shared/contracts/common';
import { clientEnv } from '@/shared/config/env';

interface NotFoundPageProps {
  requestedPath: string;
  onNavigateHome: () => void;
  onNavigate?: (to: string) => void;
}

export function NotFoundPage({ requestedPath, onNavigateHome, onNavigate }: NotFoundPageProps) {
  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    onNavigateHome();
  };

  return (
    <div className="lg-ambient-canvas flex min-h-screen flex-col justify-between p-4 sm:p-6">
      {/* Top Minimal Chrome */}
      <header className="lg-glass-chrome flex w-full items-center justify-between gap-4 rounded-[var(--lg-radius-lg)] px-4 py-3">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary)] text-white shadow-sm">
            <Layers className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[var(--lg-text-primary)]">
              {clientEnv.appName}
            </p>
            <p className="text-[11px] text-[var(--lg-text-muted)]">{APP_CONFIG.DOMAIN}</p>
          </div>
        </button>

        <ThemeToggle />
      </header>

      {/* Centered Elevated 404 Card (Layer 3) */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center py-8">
        <GlassCard variant="elevated" className="w-full p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <GlassBadge tone="warning">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>HTTP 404 • Route Not Found</span>
            </GlassBadge>
            <span className="lg-tabular font-mono text-xs text-[var(--lg-text-muted)]">
              ERR_NOT_FOUND
            </span>
          </div>

          <div className="mt-6">
            <p
              aria-hidden="true"
              className="lg-tabular bg-gradient-to-br from-[var(--lg-accent-primary)] via-[var(--lg-accent-buyer)] to-[var(--lg-accent-supplier)] bg-clip-text text-6xl font-bold tracking-tight text-transparent sm:text-7xl"
            >
              404
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-3xl">
              We couldn&apos;t find that page
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
              The route you requested does not exist or may have moved as modules are rolled out.
            </p>
          </div>

          <div className="lg-glass-input mt-5 flex items-center justify-between gap-3 px-3.5 py-2.5">
            <span className="text-xs font-medium text-[var(--lg-text-muted)]">Requested path</span>
            <code className="truncate font-mono text-xs text-[var(--lg-text-primary)]">
              {requestedPath}
            </code>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <GlassButton variant="primary" onClick={onNavigateHome}>
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Back to Dashboard</span>
            </GlassButton>
            <GlassButton variant="glass" onClick={handleGoBack}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Go Back</span>
            </GlassButton>
          </div>
        </GlassCard>
      </main>

      {/* Footer */}
      <footer className="flex w-full flex-wrap items-center justify-between gap-2 px-2 text-xs text-[var(--lg-text-muted)]">
        <span>
          {APP_CONFIG.NAME} • {APP_CONFIG.COMPANY.NAME} ({APP_CONFIG.COMPANY.ADDRESS})
        </span>
        <div className="flex flex-wrap items-center gap-4">
          {onNavigate && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="cursor-pointer hover:text-[var(--lg-text-primary)] hover:underline"
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="cursor-pointer hover:text-[var(--lg-text-primary)] hover:underline"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="cursor-pointer hover:text-[var(--lg-text-primary)] hover:underline"
              >
                Contact Us
              </button>
            </>
          )}
          <a
            href={`mailto:${APP_CONFIG.COMPANY.INFO_EMAIL}`}
            className="inline-flex items-center gap-1.5 text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{APP_CONFIG.COMPANY.INFO_EMAIL}</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
