import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

type BadgeTone = 'neutral' | 'primary' | 'buyer' | 'supplier' | 'success' | 'warning' | 'danger';

const toneStyles: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)] border-[var(--lg-border-subtle)]',
  primary: 'bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)] border-transparent',
  buyer: 'bg-[var(--lg-accent-buyer-soft)] text-[var(--lg-accent-buyer)] border-transparent',
  supplier: 'bg-[var(--lg-accent-supplier-soft)] text-[var(--lg-accent-supplier)] border-transparent',
  success: 'bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)] border-transparent',
  warning: 'bg-[var(--lg-status-warning-soft)] text-[var(--lg-status-warning)] border-transparent',
  danger: 'bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)] border-transparent',
};

export function GlassBadge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight',
        toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
