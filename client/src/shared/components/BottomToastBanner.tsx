import { ArrowRight, CheckCircle2, Info, X } from 'lucide-react';
import { useEffect } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import type { BottomNoticeState } from '@/shared/components/bottomNotice';
import { cn } from '@/shared/utils/cn';

interface BottomToastBannerProps {
  notice: BottomNoticeState | null;
  onDismiss: () => void;
  onNavigate: (to: string) => void;
  durationMs?: number;
}

export function BottomToastBanner({
  notice,
  onDismiss,
  onNavigate,
  durationMs = 6000,
}: BottomToastBannerProps) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [notice, durationMs, onDismiss]);

  if (!notice) {
    return null;
  }

  const isSuccess = notice.tone === 'success';

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center sm:inset-x-6">
      <div
        role="status"
        aria-live="polite"
        className={cn(
          'lg-glass-elevated lg-animate-fade-up pointer-events-auto flex w-full max-w-lg items-center justify-between gap-3 border px-4 py-3 shadow-[var(--lg-shadow-xl)]',
          isSuccess
            ? 'border-[var(--lg-status-success)]/45'
            : 'border-[var(--lg-border-glass)]',
        )}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <div
            className={cn(
              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
              isSuccess
                ? 'bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
                : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)]',
            )}
          >
            {isSuccess ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Info className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--lg-text-primary)]">{notice.title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--lg-text-secondary)]">
              {notice.message}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {notice.actionLabel && notice.actionRoute && (
            <GlassButton
              size="sm"
              variant="primary"
              onClick={() => {
                onDismiss();
                onNavigate(notice.actionRoute!);
              }}
              className="!h-7 !px-2.5 !text-[11px]"
            >
              <span>{notice.actionLabel}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </GlassButton>
          )}
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={onDismiss}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--lg-radius-sm)] text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
