import { Layers, LogIn, UserPlus } from 'lucide-react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { UserMenuDropdown } from '@/design-system/primitives/UserMenuDropdown';
import { useAuth } from '@/features/auth/useAuth';
import { clientEnv } from '@/shared/config/env';
import { APP_CONFIG } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

export type PublicRouteKey = 'home' | 'leads' | 'contact' | 'legal';

interface PublicHeaderProps {
  activeRoute: PublicRouteKey;
  onNavigate: (to: string) => void;
}

const navItems: Array<{ key: Exclude<PublicRouteKey, 'legal'>; label: string; to: string }> = [
  { key: 'home', label: 'Home', to: '/' },
  { key: 'leads', label: 'Leads', to: '/leads' },
  { key: 'contact', label: 'Contact Us', to: '/contact' },
];

export function PublicHeader({ activeRoute, onNavigate }: PublicHeaderProps) {
  const { isAuthenticated } = useAuth();

  return (
    <header className="lg-glass-chrome sticky top-3 z-30 w-full rounded-[var(--lg-radius-lg)] px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex cursor-pointer items-center gap-3 text-left"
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

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 text-xs font-medium md:flex">
            {navItems.map((item) => {
              const active = activeRoute === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onNavigate(item.to)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    active
                      ? 'font-semibold text-[var(--lg-accent-primary)]'
                      : 'text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAuthenticated ? (
            <UserMenuDropdown onNavigate={onNavigate} />
          ) : (
            <>
              <ThemeToggle />
              <GlassButton variant="glass" size="sm" onClick={() => onNavigate('/login')}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </GlassButton>
              <GlassButton
                variant="primary"
                size="sm"
                className="lg-glass-shine"
                onClick={() => onNavigate('/signup')}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>Get Started</span>
              </GlassButton>
            </>
          )}
        </div>
      </div>

      {/* Compact Mobile Navigation Strip */}
      <nav
        aria-label="Mobile primary navigation"
        className="mt-2.5 flex items-center gap-4 border-t border-[var(--lg-border-subtle)] pt-2.5 text-xs font-medium md:hidden"
      >
        {navItems.map((item) => {
          const active = activeRoute === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.to)}
              className={cn(
                'cursor-pointer transition-colors',
                active
                  ? 'font-semibold text-[var(--lg-accent-primary)]'
                  : 'text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
