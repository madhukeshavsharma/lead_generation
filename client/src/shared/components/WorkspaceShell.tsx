import {
  Box,
  Building2,
  Globe2,
  Heart,
  Layers,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { UserMenuDropdown } from '@/design-system/primitives/UserMenuDropdown';
import { useAuth } from '@/features/auth/useAuth';
import { clientEnv } from '@/shared/config/env';
import { NotificationsBell } from '@/shared/components/NotificationsBell';
import { APP_CONFIG } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

export type WorkspaceNavKey =
  | 'profile'
  | 'catalog'
  | 'buyer-catalog'
  | 'matches'
  | 'favorites'
  | 'leads'
  | 'inquiries'
  | 'companies'
  | 'settings'
  | 'support';

interface WorkspaceShellProps {
  activeNav: WorkspaceNavKey;
  title: string;
  subtitle: string;
  onNavigate: (to: string) => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

interface NavItem {
  key: WorkspaceNavKey;
  label: string;
  to: string;
  icon: typeof UserCircle2;
  idleIconWrap: string;
  activeIconWrap: string;
}

const primaryNavItems: NavItem[] = [
  {
    key: 'leads',
    label: 'Leads',
    to: '/leads',
    icon: Globe2,
    idleIconWrap: 'from-sky-500/18 to-blue-600/18 border-sky-500/30 text-sky-500',
    activeIconWrap: 'from-sky-500 to-blue-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'catalog',
    label: 'Supplier Catalog',
    to: '/catalog',
    icon: Box,
    idleIconWrap: 'from-indigo-500/18 to-violet-600/18 border-indigo-500/30 text-indigo-500',
    activeIconWrap: 'from-indigo-500 to-violet-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'buyer-catalog',
    label: 'Buyer Catalog',
    to: '/buyer-catalog',
    icon: ShoppingBag,
    idleIconWrap: 'from-teal-500/18 to-cyan-600/18 border-teal-500/30 text-teal-500',
    activeIconWrap: 'from-teal-500 to-cyan-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'matches',
    label: 'Smart Matches',
    to: '/matches',
    icon: Sparkles,
    idleIconWrap: 'from-amber-500/18 to-orange-500/18 border-amber-500/30 text-amber-500',
    activeIconWrap: 'from-amber-500 to-orange-500 border-transparent text-white shadow-sm',
  },
  {
    key: 'favorites',
    label: 'Favorites',
    to: '/favorites',
    icon: Heart,
    idleIconWrap: 'from-rose-500/18 to-pink-500/18 border-rose-500/30 text-rose-500',
    activeIconWrap: 'from-rose-500 to-pink-500 border-transparent text-white shadow-sm',
  },
  {
    key: 'inquiries',
    label: 'Inquiries',
    to: '/inquiries',
    icon: MessageSquareText,
    idleIconWrap: 'from-emerald-500/18 to-green-600/18 border-emerald-500/30 text-emerald-500',
    activeIconWrap: 'from-emerald-500 to-green-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'companies',
    label: 'Viewed Companies',
    to: '/companies',
    icon: Building2,
    idleIconWrap: 'from-cyan-500/18 to-sky-600/18 border-cyan-500/30 text-cyan-500',
    activeIconWrap: 'from-cyan-500 to-sky-600 border-transparent text-white shadow-sm',
  },
];

const accountNavItems: NavItem[] = [
  {
    key: 'profile',
    label: 'Profile',
    to: '/profile',
    icon: UserCircle2,
    idleIconWrap: 'from-fuchsia-500/18 to-pink-600/18 border-fuchsia-500/30 text-fuchsia-500',
    activeIconWrap: 'from-fuchsia-500 to-pink-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'settings',
    label: 'Settings',
    to: '/settings',
    icon: Settings,
    idleIconWrap: 'from-violet-500/18 to-purple-600/18 border-violet-500/30 text-violet-500',
    activeIconWrap: 'from-violet-500 to-purple-600 border-transparent text-white shadow-sm',
  },
  {
    key: 'support',
    label: 'Support',
    to: '/support',
    icon: LifeBuoy,
    idleIconWrap: 'from-rose-500/18 to-orange-500/18 border-rose-500/30 text-rose-500',
    activeIconWrap: 'from-rose-500 to-orange-500 border-transparent text-white shadow-sm',
  },
];

export function WorkspaceShell({
  activeNav,
  title,
  subtitle,
  onNavigate,
  headerActions,
  children,
}: WorkspaceShellProps) {
  const { logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    onNavigate('/login');
  };

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeNav === item.key;
    return (
      <a
        key={item.key}
        href={`#${item.to}`}
        onClick={(event) => {
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            event.button !== 0
          ) {
            return;
          }
          event.preventDefault();
          setMobileNavOpen(false);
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
            isActive ? item.activeIconWrap : item.idleIconWrap,
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <span className="truncate">{item.label}</span>
      </a>
    );
  };

  const navContent = (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="flex cursor-pointer items-center gap-2.5 px-2 pt-1 text-left"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-blue-500 via-indigo-500 to-cyan-500 text-white shadow-sm ring-1 ring-white/25">
          <Layers className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-[var(--lg-text-primary)]">
            {clientEnv.appName}
          </p>
          <p className="text-[11px] text-[var(--lg-text-muted)]">{APP_CONFIG.DOMAIN}</p>
        </div>
      </button>

      <nav aria-label="Workspace navigation" className="space-y-1.5">
        {primaryNavItems.map(renderNavLink)}
      </nav>
    </div>
  );

  const bottomContent = (
    <div className="space-y-2.5 border-t border-[var(--lg-border-subtle)] pt-3">
      <nav aria-label="Account navigation" className="space-y-1">
        {accountNavItems.map(renderNavLink)}
      </nav>
      <GlassButton variant="glass" className="w-full" onClick={() => void handleLogout()}>
        <LogOut className="h-4 w-4 text-rose-500" aria-hidden="true" />
        <span>Sign Out</span>
      </GlassButton>
    </div>
  );

  return (
    <div className="lg-ambient-canvas flex min-h-screen flex-col lg:h-screen lg:flex-row lg:gap-4 lg:overflow-hidden lg:p-4">
      {/* Desktop Sidebar */}
      <aside className="lg-glass-chrome hidden w-56 shrink-0 flex-col justify-between rounded-[var(--lg-radius-lg)] p-3.5 lg:flex lg:h-full lg:overflow-y-auto">
        {navContent}
        {bottomContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="lg-glass-elevated relative z-10 m-3 flex w-60 flex-col justify-between p-3.5">
            <div>
              <div className="mb-3 flex justify-end">
                <GlassButton
                  size="sm"
                  variant="ghost"
                  aria-label="Close navigation"
                  onClick={() => setMobileNavOpen(false)}
                >
                  <X className="h-4 w-4" />
                </GlassButton>
              </div>
              {navContent}
            </div>
            {bottomContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 lg:h-full lg:min-h-0 lg:p-0">
        <header className="lg-glass-chrome sticky top-3 z-30 flex shrink-0 flex-wrap items-center justify-between gap-4 rounded-[var(--lg-radius-lg)] px-4 py-3 lg:static">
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
                {title}
              </h1>
              <p className="text-xs text-[var(--lg-text-secondary)]">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {headerActions}
            <NotificationsBell onNavigate={onNavigate} />
            <UserMenuDropdown onNavigate={onNavigate} />
          </div>
        </header>

        <main className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 lg:pb-2">{children}</main>
      </div>
    </div>
  );
}
