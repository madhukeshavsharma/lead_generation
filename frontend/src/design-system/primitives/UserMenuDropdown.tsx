import {
  Box,
  ChevronDown,
  LogOut,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { useAuth } from '@/features/auth/useAuth';
import { cn } from '@/shared/utils/cn';

interface UserMenuDropdownProps {
  onNavigate: (to: string) => void;
}

export function UserMenuDropdown({ onNavigate }: UserMenuDropdownProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!user) {
    return null;
  }

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleNavigate = (to: string) => {
    setOpen(false);
    onNavigate(to);
  };

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    onNavigate('/login');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="lg-glass-input flex h-9 cursor-pointer items-center gap-2 rounded-full pr-3 pl-1.5 text-xs font-medium text-[var(--lg-text-primary)] transition-colors hover:bg-[var(--lg-surface-card-hover)]"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[var(--lg-accent-primary)] to-[var(--lg-accent-supplier)] text-[10px] font-semibold text-white">
          {initials || 'SF'}
        </span>
        <span className="max-w-36 truncate">{user.fullName}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[var(--lg-text-muted)] transition-transform duration-200',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="User menu"
          className="lg-glass-elevated absolute right-0 z-50 mt-2 w-72 origin-top-right p-2"
        >
          {/* User Identity Header */}
          <div className="border-b border-[var(--lg-border-subtle)] px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-[var(--lg-text-primary)]">
              {user.fullName}
            </p>
            <p className="truncate text-xs text-[var(--lg-text-secondary)]">{user.email}</p>
            <p className="mt-0.5 truncate text-[11px] text-[var(--lg-text-muted)]">
              {user.companyName}
            </p>
          </div>

          {/* Navigation Items */}
          <div className="py-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('/profile')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2 text-xs font-medium text-[var(--lg-text-primary)] transition-colors hover:bg-[var(--lg-surface-input)]"
            >
              <UserCircle2 className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
              <span>Profile</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('/catalog')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2 text-xs font-medium text-[var(--lg-text-primary)] transition-colors hover:bg-[var(--lg-surface-input)]"
            >
              <Box className="h-4 w-4 text-[var(--lg-accent-supplier)]" aria-hidden="true" />
              <span>Supplier Catalog</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('/buyer-catalog')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2 text-xs font-medium text-[var(--lg-text-primary)] transition-colors hover:bg-[var(--lg-surface-input)]"
            >
              <ShoppingBag className="h-4 w-4 text-[var(--lg-accent-buyer)]" aria-hidden="true" />
              <span>Buyer Catalog</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('/matches')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2 text-xs font-medium text-[var(--lg-text-primary)] transition-colors hover:bg-[var(--lg-surface-input)]"
            >
              <Sparkles className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
              <span>Smart Matches</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => handleNavigate('/settings')}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2 text-xs font-medium text-[var(--lg-text-primary)] transition-colors hover:bg-[var(--lg-surface-input)]"
            >
              <Settings className="h-4 w-4 text-[var(--lg-accent-supplier)]" aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>

          {/* Inline Theme Mode Dropdown */}
          <div className="border-y border-[var(--lg-border-subtle)] px-3 py-2.5">
            <p className="mb-2 text-[11px] font-medium tracking-wide text-[var(--lg-text-muted)] uppercase">
              Theme Mode
            </p>
            <ThemeToggle size="sm" className="w-full" />
          </div>

          {/* Sign Out */}
          <div className="pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleLogout()}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-3 py-2 text-xs font-medium text-[var(--lg-status-danger)] transition-colors hover:bg-[var(--lg-status-danger-soft)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
