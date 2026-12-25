import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

interface GlassButtonProps extends ComponentPropsWithRef<'button'> {
  children: ReactNode;
  variant?: 'primary' | 'glass' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export function GlassButton({
  children,
  className,
  variant = 'glass',
  size = 'md',
  type = 'button',
  ...rest
}: GlassButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        size === 'sm' ? 'h-8 px-2.5 text-xs rounded-[var(--lg-radius-sm)]' : 'h-9 px-3.5 text-[13px] rounded-[var(--lg-radius-sm)]',
        variant === 'primary' &&
          'bg-[var(--lg-accent-primary)] text-white shadow-sm hover:brightness-110 active:scale-[0.99]',
        variant === 'danger' &&
          'bg-[var(--lg-status-danger)] text-white shadow-sm hover:brightness-110 active:scale-[0.99]',
        variant === 'glass' &&
          'lg-glass-input hover:bg-[var(--lg-surface-card-hover)] active:scale-[0.99]',
        variant === 'ghost' &&
          'bg-transparent text-[var(--lg-text-secondary)] hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
