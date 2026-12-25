import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: ReactNode;
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  function GlassInput({ label, error, hint, rightSlot, id, className, ...rest }, ref) {
    const inputId = id ?? rest.name ?? label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
        >
          {label}
        </label>
        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={cn(
              'lg-glass-input h-9 w-full px-3 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40',
              rightSlot ? 'pr-10' : '',
              error ? 'border-[var(--lg-status-danger)] focus:ring-[var(--lg-status-danger)]/40' : '',
              className,
            )}
            {...rest}
          />
          {rightSlot && (
            <div className="absolute right-2.5 flex items-center text-[var(--lg-text-muted)]">
              {rightSlot}
            </div>
          )}
        </div>
        {error ? (
          <p className="text-xs text-[var(--lg-status-danger)]">{error}</p>
        ) : hint ? (
          <p className="text-xs text-[var(--lg-text-muted)]">{hint}</p>
        ) : null}
      </div>
    );
  },
);
