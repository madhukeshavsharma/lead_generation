import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';

interface GlassTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const GlassTextarea = forwardRef<HTMLTextAreaElement, GlassTextareaProps>(
  function GlassTextarea({ label, error, id, className, ...rest }, ref) {
    const inputId = id ?? rest.name ?? label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
        >
          {label}
        </label>
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={cn(
            'lg-glass-input min-h-20 w-full px-3 py-2 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40',
            error ? 'border-[var(--lg-status-danger)] focus:ring-[var(--lg-status-danger)]/40' : '',
            className,
          )}
          {...rest}
        />
        {error && <p className="text-xs text-[var(--lg-status-danger)]">{error}</p>}
      </div>
    );
  },
);
