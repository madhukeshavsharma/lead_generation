import { APP_CONFIG, type HealthResponse } from '@/shared/contracts/common';
import {
  Activity,
  Box,
  Layers,
  Menu,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTheme } from '@/design-system/useTheme';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { fetchApiHealth } from '@/shared/api/health';
import { clientEnv } from '@/shared/config/env';
import { cn } from '@/shared/utils/cn';

interface NavSlot {
  label: string;
  version: string;
  icon: typeof Layers;
  active?: boolean;
}

const navSlots: NavSlot[] = [
  { label: 'Foundation & Theme', version: 'v1', icon: Palette, active: true },
  { label: 'Identity & Organizations', version: 'v2', icon: ShieldCheck },
  { label: 'Supplier Products', version: 'v3', icon: Box },
  { label: 'Buyer Needs (RFQs)', version: 'v4', icon: Layers },
  { label: 'Automated Matching', version: 'v5', icon: Sparkles },
];

export function AppShell() {
  const { mode, resolvedTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const checkHealth = useCallback(async () => {
    setCheckingHealth(true);
    setHealthError(null);
    const controller = new AbortController();
    try {
      const data = await fetchApiHealth(controller.signal);
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setHealthError(err instanceof Error ? err.message : 'Backend unreachable');
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchApiHealth(controller.signal)
      .then((data) => {
        setHealth(data);
        setHealthError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setHealth(null);
        setHealthError(err instanceof Error ? err.message : 'Backend unreachable');
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="lg-ambient-canvas flex min-h-screen flex-col lg:flex-row lg:gap-4 lg:p-4">
      {/* Desktop Sidebar (Layer 1 Chrome) */}
      <aside className="lg-glass-chrome hidden w-72 shrink-0 flex-col justify-between rounded-[var(--lg-radius-lg)] p-4 lg:flex">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary)] text-white shadow-sm">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-tight text-[var(--lg-text-primary)]">
                  {clientEnv.appName}
                </p>
                <p className="text-xs text-[var(--lg-text-muted)]">v1 Foundation Shell</p>
              </div>
            </div>
          </div>

          <nav aria-label="Primary navigation" className="space-y-1.5">
            {navSlots.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={cn(
                    'flex items-center justify-between rounded-[var(--lg-radius-sm)] px-3 py-2.5 text-sm transition-colors',
                    item.active
                      ? 'bg-[var(--lg-accent-primary-soft)] font-medium text-[var(--lg-accent-primary)]'
                      : 'text-[var(--lg-text-muted)] opacity-75',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <GlassBadge tone={item.active ? 'primary' : 'neutral'}>
                    {item.version}
                  </GlassBadge>
                </div>
              );
            })}
          </nav>
        </div>

        <GlassCard className="p-3.5 text-xs">
          <p className="font-medium text-[var(--lg-text-primary)]">Setup Mode Active</p>
          <p className="mt-1 leading-relaxed text-[var(--lg-text-secondary)]">
            Configuration, security headers, and Liquid Glass Light/Dark theming are wired. Feature
            modules unlock iteratively in v2–v10.
          </p>
        </GlassCard>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="lg-glass-elevated relative z-10 m-3 flex w-72 flex-col justify-between p-4">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{clientEnv.appName}</span>
                <GlassButton
                  size="sm"
                  variant="ghost"
                  aria-label="Close navigation"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <X className="h-4 w-4" />
                </GlassButton>
              </div>
              <nav className="space-y-1.5">
                {navSlots.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className={cn(
                        'flex items-center justify-between rounded-[var(--lg-radius-sm)] px-3 py-2 text-sm',
                        item.active
                          ? 'bg-[var(--lg-accent-primary-soft)] font-medium text-[var(--lg-accent-primary)]'
                          : 'text-[var(--lg-text-muted)]',
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      <GlassBadge tone={item.active ? 'primary' : 'neutral'}>
                        {item.version}
                      </GlassBadge>
                    </div>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 lg:p-0">
        {/* Topbar (Layer 1 Chrome) */}
        <header className="lg-glass-chrome flex items-center justify-between gap-4 rounded-[var(--lg-radius-lg)] px-4 py-3">
          <div className="flex items-center gap-3">
            <GlassButton
              size="sm"
              variant="glass"
              className="lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </GlassButton>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[var(--lg-text-primary)]">
                System Configuration & Theme Shell
              </h1>
              <p className="text-xs text-[var(--lg-text-secondary)]">
                Liquid Glass Dashboard Foundation • Version 1 of 10
              </p>
            </div>
          </div>

          <ThemeToggle />
        </header>

        {/* Main Workspace Canvas (Layer 2 Cards) */}
        <main className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* Theme & Design Token Status */}
          <GlassCard interactive>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Theme Engine
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--lg-text-primary)]">
                  Liquid Glass UI
                </h2>
              </div>
              <GlassBadge tone="primary">{resolvedTheme.toUpperCase()} ACTIVE</GlassBadge>
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] pb-2">
                <dt className="text-[var(--lg-text-secondary)]">Selected Mode</dt>
                <dd className="font-mono text-xs text-[var(--lg-text-primary)]">{mode}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] pb-2">
                <dt className="text-[var(--lg-text-secondary)]">Resolved Theme</dt>
                <dd className="font-mono text-xs text-[var(--lg-text-primary)]">{resolvedTheme}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--lg-text-secondary)]">Role Accents</dt>
                <dd className="flex items-center gap-1.5">
                  <GlassBadge tone="buyer">Buyer</GlassBadge>
                  <GlassBadge tone="supplier">Supplier</GlassBadge>
                </dd>
              </div>
            </dl>
          </GlassCard>

          {/* Backend Health Probe */}
          <GlassCard interactive>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Backend API
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--lg-text-primary)]">
                  Fastify Health Probe
                </h2>
              </div>
              <GlassBadge tone={health ? 'success' : 'warning'}>
                <Activity className="h-3 w-3" aria-hidden="true" />
                {health ? 'ONLINE' : 'STANDBY'}
              </GlassBadge>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] pb-2">
                <span className="text-[var(--lg-text-secondary)]">Endpoint</span>
                <code className="font-mono text-xs text-[var(--lg-text-primary)]">
                  {clientEnv.apiBaseUrl}/health
                </code>
              </div>
              {health ? (
                <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] pb-2">
                  <span className="text-[var(--lg-text-secondary)]">Environment</span>
                  <span className="font-mono text-xs text-[var(--lg-text-primary)]">
                    {health.environment} (v{health.version})
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[var(--lg-text-secondary)]">
                  {healthError ?? 'Start backend dev server to test live connectivity.'}
                </p>
              )}
            </div>

            <div className="mt-4">
              <GlassButton
                size="sm"
                variant="glass"
                onClick={() => void checkHealth()}
                disabled={checkingHealth}
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5', checkingHealth && 'animate-spin')}
                  aria-hidden="true"
                />
                <span>{checkingHealth ? 'Checking...' : 'Re-check API'}</span>
              </GlassButton>
            </div>
          </GlassCard>

          {/* Optical Surface Layers Preview */}
          <GlassCard interactive className="md:col-span-2 xl:col-span-1">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Surface Hierarchy
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--lg-text-primary)]">
                  4-Layer Depth Tokens
                </h2>
              </div>
              <GlassBadge tone="neutral">WCAG AA</GlassBadge>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="lg-glass-input flex items-center justify-between px-3 py-2">
                <span className="text-[var(--lg-text-secondary)]">Input / Control Layer</span>
                <span className="lg-tabular font-mono text-[var(--lg-text-primary)]">blur(12px)</span>
              </div>
              <div className="lg-glass-card flex items-center justify-between rounded-[var(--lg-radius-sm)] px-3 py-2 shadow-none">
                <span className="text-[var(--lg-text-secondary)]">Card / Bento Layer</span>
                <span className="lg-tabular font-mono text-[var(--lg-text-primary)]">blur(22px)</span>
              </div>
              <div className="lg-glass-elevated flex items-center justify-between rounded-[var(--lg-radius-sm)] px-3 py-2 shadow-none">
                <span className="text-[var(--lg-text-secondary)]">Overlay / Modal Layer</span>
                <span className="lg-tabular font-mono text-[var(--lg-text-primary)]">blur(34px)</span>
              </div>
            </div>
          </GlassCard>

          {/* Product & Company Identity */}
          <GlassCard interactive className="md:col-span-2 xl:col-span-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Product & Company Identity
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--lg-text-primary)]">
                  {APP_CONFIG.NAME} — {APP_CONFIG.COMPANY.NAME}
                </h2>
              </div>
              <GlassBadge tone="primary">{APP_CONFIG.DOMAIN}</GlassBadge>
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg-glass-input px-3 py-2.5">
                <dt className="text-xs text-[var(--lg-text-muted)]">Address</dt>
                <dd className="mt-0.5 font-medium text-[var(--lg-text-primary)]">
                  {APP_CONFIG.COMPANY.ADDRESS}
                </dd>
              </div>
              <div className="lg-glass-input px-3 py-2.5">
                <dt className="text-xs text-[var(--lg-text-muted)]">Mobile</dt>
                <dd className="lg-tabular mt-0.5 font-mono text-xs text-[var(--lg-text-primary)]">
                  {APP_CONFIG.COMPANY.MOBILE}
                </dd>
              </div>
              <div className="lg-glass-input px-3 py-2.5">
                <dt className="text-xs text-[var(--lg-text-muted)]">General Email</dt>
                <dd className="mt-0.5 font-mono text-xs text-[var(--lg-text-primary)]">
                  {APP_CONFIG.COMPANY.INFO_EMAIL}
                </dd>
              </div>
              <div className="lg-glass-input px-3 py-2.5">
                <dt className="text-xs text-[var(--lg-text-muted)]">Sales Email</dt>
                <dd className="mt-0.5 font-mono text-xs text-[var(--lg-text-primary)]">
                  {APP_CONFIG.COMPANY.SALES_EMAIL}
                </dd>
              </div>
            </dl>
          </GlassCard>
        </main>
      </div>
    </div>
  );
}
