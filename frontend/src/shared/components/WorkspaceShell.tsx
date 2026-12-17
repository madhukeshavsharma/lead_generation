import {
  Box,
  Globe2,
  Layers,
  LogOut,
  Menu,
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
import { APP_CONFIG } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

export type WorkspaceNavKey = 'profile' | 'catalog' | 'buyer-catalog' | 'matches' | 'leads' | 'settings';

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
}

const primaryNavItems: NavItem[] = [
  { key: 'leads', label: 'Leads', to: '/leads', icon: Globe2 },
  { key: 'catalog', label: 'Supplier Catalog', to: '/catalog', icon: Box },
  { key: 'buyer-catalog', label: 'Buyer Catalog', to: '/buyer-catalog', icon: ShoppingBag },
  { key: 'matches', label: 'Smart Matches', to: '/matches', icon: Sparkles },
];

const accountNavItems: NavItem[] = [
  { key: 'profile', label: 'Profile', to: '/profile', icon: UserCircle2 },
  { key: 'settings', label: 'Settings', to: '/settings', icon: Settings },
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
        href={item.to}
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
          'flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2.5 text-sm transition-colors',
          isActive
            ? 'bg-[var(--lg-accent-primary-soft)] font-medium text-[var(--lg-accent-primary)]'
            : 'text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)]',
        )}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{item.label}</span>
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
        <LogOut className="h-4 w-4" aria-hidden="true" />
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
            <UserMenuDropdown onNavigate={onNavigate} />
          </div>
        </header>

        <main className="flex-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1 lg:pb-2">{children}</main>
      </div>
    </div>
  );
}
