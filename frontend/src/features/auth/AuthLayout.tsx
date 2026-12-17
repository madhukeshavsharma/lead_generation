import { Layers, ShieldCheck, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { APP_CONFIG } from '@/shared/contracts/common';
import { clientEnv } from '@/shared/config/env';

interface AuthLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  formSize?: 'md' | 'lg';
  onNavigate: (to: string) => void;
}

export function AuthLayout({
  badge,
  title,
  subtitle,
  children,
  formSize = 'md',
  onNavigate,
}: AuthLayoutProps) {
  return (
    <div className="lg-ambient-canvas flex min-h-screen flex-col justify-between p-4 sm:p-6">
      {/* Topbar */}
      <header className="lg-glass-chrome flex w-full items-center justify-between gap-4 rounded-[var(--lg-radius-lg)] px-4 py-3">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary)] text-white shadow-sm">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[var(--lg-text-primary)]">
              {clientEnv.appName}
            </p>
            <p className="text-[11px] text-[var(--lg-text-muted)]">{APP_CONFIG.DOMAIN}</p>
          </div>
        </button>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />
        </div>
      </header>

      {/* Main Split Content */}
      <main className="grid w-full flex-1 grid-cols-1 items-center gap-10 py-8 lg:grid-cols-12 lg:px-8">
        {/* Left Value Panel */}
        <section
          className={
            formSize === 'lg'
              ? 'hidden max-w-xl space-y-5 lg:col-span-5 lg:block'
              : 'hidden max-w-xl space-y-5 lg:col-span-6 lg:block'
          }
        >
          <GlassBadge tone="primary">{badge}</GlassBadge>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
            {subtitle}
          </p>

          <GlassCard className="space-y-3 p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-accent-buyer)]" />
              <div className="text-xs">
                <p className="font-medium text-[var(--lg-text-primary)]">
                  Dual-Role B2B Network
                </p>
                <p className="mt-0.5 text-[var(--lg-text-secondary)]">
                  Register supplier product catalogs or post buyer sourcing requirements in one portal.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-[var(--lg-border-subtle)] pt-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-accent-supplier)]" />
              <div className="text-xs">
                <p className="font-medium text-[var(--lg-text-primary)]">
                  Enterprise Security Baseline
                </p>
                <p className="mt-0.5 text-[var(--lg-text-secondary)]">
                  In-memory access tokens, HttpOnly refresh rotation, and strict Zod validation.
                </p>
              </div>
            </div>
          </GlassCard>
        </section>

        {/* Right Form Card */}
        <section className={formSize === 'lg' ? 'lg:col-span-7' : 'lg:col-span-6'}>
          <GlassCard
            variant="elevated"
            className={
              formSize === 'lg'
                ? 'mx-auto w-full max-w-2xl p-7 sm:p-10'
                : 'mx-auto w-full max-w-lg p-6 sm:p-8'
            }
          >
            <div className="mb-6 lg:hidden">
              <GlassBadge tone="primary">{badge}</GlassBadge>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
                {title}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                {subtitle}
              </p>
            </div>
            {children}
          </GlassCard>
        </section>
      </main>

      {/* Footer */}
      <footer className="flex w-full flex-wrap items-center justify-between gap-2 px-2 text-xs text-[var(--lg-text-muted)]">
        <span>
          {APP_CONFIG.NAME} • {APP_CONFIG.COMPANY.NAME} ({APP_CONFIG.COMPANY.ADDRESS})
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span>
            {APP_CONFIG.COMPANY.INFO_EMAIL} • {APP_CONFIG.COMPANY.MOBILE}
          </span>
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
            className="cursor-pointer font-medium text-[var(--lg-accent-primary)] hover:underline"
          >
            Contact Us
          </button>
        </div>
      </footer>
    </div>
  );
}
