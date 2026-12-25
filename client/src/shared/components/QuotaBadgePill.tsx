import { Crown } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

interface QuotaBadgePillProps {
  label: string;
  remaining: number;
  limit: number;
  onUpgrade: () => void;
}

export function QuotaBadgePill({ label, remaining, limit, onUpgrade }: QuotaBadgePillProps) {
  const exhausted = remaining <= 0;

  return (
    <button
      type="button"
      onClick={onUpgrade}
      title={
        exhausted
          ? `${label} limit exhausted — click to upgrade subscription`
          : `${remaining} of ${limit} ${label.toLowerCase()} remaining — click to upgrade`
      }
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
        exhausted
          ? 'border-[var(--lg-status-danger)]/45 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)] hover:brightness-105'
          : 'border-[var(--lg-border-glass)] bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)] hover:border-[var(--lg-accent-primary)]/40 hover:text-[var(--lg-text-primary)]',
      )}
    >
      <Crown
        className={cn(
          'h-3.5 w-3.5',
          exhausted ? 'text-[var(--lg-status-danger)]' : 'text-[var(--lg-accent-primary)]',
        )}
        aria-hidden="true"
      />
      <span className="lg-tabular font-mono">
        {label}: {remaining}/{limit} left
      </span>
      {exhausted && <span className="underline">Upgrade</span>}
    </button>
  );
}
