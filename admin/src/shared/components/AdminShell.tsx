import {
  Activity,
  Box,
  Building2,
  CheckSquare,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { useAuth } from '@/features/auth/useAuth';
import { adminEnv } from '@/shared/config/env';
import { cn } from '@/shared/utils/cn';

export type AdminNavKey =
  | 'overview'
  | 'approvals'
  | 'companies'
  | 'listings'
  | 'moderation'
  | 'support'
  | 'audit-logs'
  | 'settings';

interface NavItem {
  key: AdminNavKey;
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  idleWrap: string;
  activeWrap: string;
}

const primaryNavItems: NavItem[] = [
  {
    key: 'overview',
    label: 'Overview',
    to: '/',
    icon: LayoutDashboard,
    idleWrap: 'from-sky-500/18 to-blue-600/18 border-sky-500/30 text-sky-500',
    activeWrap: 'from-sky-500 to-blue-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'approvals',
    label: 'Account Approvals',
    to: '/approvals',
    icon: CheckSquare,
    idleWrap: 'from-amber-500/18 to-orange-500/18 border-amber-500/30 text-amber-500',
    activeWrap: 'from-amber-500 to-orange-500 border-transparent text-white shadow-sm',
  },
  {
    key: 'companies',
    label: 'Companies & Plans',
    to: '/companies',
    icon: Building2,
    idleWrap: 'from-indigo-500/18 to-violet-600/18 border-indigo-500/30 text-indigo-500',
    activeWrap: 'from-indigo-500 to-violet-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'listings',
    label: 'Catalog Moderation',
    to: '/listings',
    icon: Box,
    idleWrap: 'from-teal-500/18 to-cyan-600/18 border-teal-500/30 text-teal-500',
    activeWrap: 'from-teal-500 to-cyan-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'moderation',
    label: 'Trust & Reports',
    to: '/moderation',
    icon: ShieldAlert,
    idleWrap: 'from-rose-500/18 to-pink-600/18 border-rose-500/30 text-rose-500',
    activeWrap: 'from-rose-500 to-pink-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'support',
    label: 'Support Tickets',
    to: '/support',
    icon: LifeBuoy,
    idleWrap: 'from-emerald-500/18 to-green-600/18 border-emerald-500/30 text-emerald-500',
    activeWrap: 'from-emerald-500 to-green-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'audit-logs',
    label: 'Audit Logs',
    to: '/audit-logs',
    icon: Activity,
    idleWrap: 'from-purple-500/18 to-fuchsia-600/18 border-purple-500/30 text-purple-500',
    activeWrap: 'from-purple-500 to-fuchsia-600 border-transparent text-white shadow-sm',
  },
];

const footerNavItems: NavItem[] = [
  {
    key: 'settings',
    label: 'Settings',
    to: '/settings',
    icon: Settings,
    idleWrap: 'from-slate-500/18 to-slate-600/18 border-slate-400/35 text-slate-400',
    activeWrap: 'from-slate-600 to-slate-700 border-transparent text-white shadow-sm',
  },
];

interface AdminShellProps {
  activeNav: AdminNavKey;
  title: string;
  subtitle: string;
  onNavigate: (to: string) => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function AdminShell({
  activeNav,
  title,
  subtitle,
  onNavigate,
  headerActions,
  children,
}: AdminShellProps) {
  const { adminUser, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = item.key === activeNav;
    return (
      <a
        key={item.key}
        href={`#${item.to}`}
        aria-current={isActive ? 'page' : undefined}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
            return;
          }
          e.preventDefault();
          setMobileOpen(false);
          onNavigate(item.to);
        }}
        className={cn(
          'group flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-2.5 py-2 text-sm transition-all',
          isActive
            ? 'bg-[var(--lg-accent-primary-soft)] font-semibold text-[var(--lg-text-primary)] shadow-xs'
            : 'text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)]',
        )}
      >
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br transition-transform duration-150 group-hover:scale-105',
            isActive ? item.activeWrap : item.idleWrap,
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="truncate">{item.label}</span>
      </a>
    );
  };

  const navBody = (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5 px-2 pt-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 text-white shadow-sm">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--lg-text-primary)]">{adminEnv.appName}</p>
          <p className="text-[11px] text-[var(--lg-text-muted)]">Operations Portal</p>
        </div>
      </div>

      <nav aria-label="Admin navigation" className="space-y-1.5">
        {primaryNavItems.map(renderLink)}
      </nav>
    </div>
  );

  const footerBody = (
    <div className="space-y-2.5 border-t border-[var(--lg-border-subtle)] pt-3">
      <nav aria-label="Admin account navigation" className="space-y-1">
        {footerNavItems.map(renderLink)}
      </nav>
      <GlassButton
        variant="glass"
        className="w-full"
        onClick={() => {
          void logout();
        }}
      >
        <LogOut className="h-4 w-4 text-rose-500" aria-hidden="true" />
        <span>Sign Out</span>
      </GlassButton>
    </div>
  );

  return (
    <div className="lg-ambient-canvas flex min-h-screen flex-col lg:h-screen lg:flex-row lg:gap-4 lg:overflow-hidden lg:p-4">
      <aside className="lg-glass-chrome hidden w-60 shrink-0 flex-col justify-between rounded-[var(--lg-radius-lg)] p-3.5 lg:flex lg:h-full lg:overflow-y-auto">
        {navBody}
        {footerBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="lg-glass-elevated relative z-10 m-3 flex w-64 flex-col justify-between p-3.5">
            <div>
              <div className="mb-3 flex justify-end">
                <GlassButton size="sm" variant="ghost" onClick={() => setMobileOpen(false)}>
                  <X className="h-4 w-4" />
                </GlassButton>
              </div>
              {navBody}
            </div>
            {footerBody}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 lg:h-full lg:min-h-0 lg:p-0">
        <header className="lg-glass-chrome sticky top-3 z-30 flex shrink-0 flex-wrap items-center justify-between gap-4 rounded-[var(--lg-radius-lg)] px-4 py-3 lg:static">
          <div className="flex items-center gap-3">
            <GlassButton
              size="sm"
              variant="glass"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </GlassButton>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[var(--lg-text-primary)]">
                {title}
              </h1>
              <p className="text-xs text-[var(--lg-text-secondary)]">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {headerActions}
            <ThemeToggle size="sm" />
            {adminUser && (
              <div className="lg-glass-input hidden items-center gap-2 px-3 py-1.5 text-xs sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span className="font-medium text-[var(--lg-text-primary)]">
                  {adminUser.fullName}
                </span>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 lg:pb-2">{children}</main>
      </div>
    </div>
  );
}
