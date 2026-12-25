import { CheckCircle2, Loader2, MessageSquareText } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { cn } from '@/shared/utils/cn';

interface ConnectActionWithTooltipProps {
  state: 'connect' | 'sending' | 'sent';
  confirmOpen: boolean;
  confirmTitle?: string;
  confirmDetail?: string;
  connectLabel?: string;
  showIcon?: boolean;
  align?: 'left' | 'right';
  buttonSize?: 'sm' | 'md';
  stateAttr?: 'data-connect-state' | 'data-match-connect-state';
  onTrigger: () => void;
  onConfirmYes: () => void;
  onConfirmNo: () => void;
}

export function ConnectActionWithTooltip({
  state,
  confirmOpen,
  confirmTitle = 'Are you sure you want to contact?',
  confirmDetail,
  connectLabel = 'Connect',
  showIcon = false,
  align = 'right',
  buttonSize = 'sm',
  stateAttr = 'data-connect-state',
  onTrigger,
  onConfirmYes,
  onConfirmNo,
}: ConnectActionWithTooltipProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!confirmOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        onConfirmNo();
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onConfirmNo();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [confirmOpen, onConfirmNo]);

  if (state === 'sent') {
    const sentProps = { [stateAttr]: 'sent' };
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        {...sentProps}
        className={cn(
          'lg-connect-sent inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-[var(--lg-radius-sm)] font-semibold',
          buttonSize === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-xs',
        )}
      >
        <CheckCircle2 className="lg-tick-pop h-3.5 w-3.5" aria-hidden="true" />
        <span>Sent</span>
      </button>
    );
  }

  if (state === 'sending') {
    const sendingProps = { [stateAttr]: 'sending' };
    return (
      <GlassButton
        size={buttonSize}
        variant="primary"
        disabled
        aria-disabled="true"
        {...sendingProps}
        className="cursor-wait!"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        <span>Sending...</span>
      </GlassButton>
    );
  }

  const idleProps = { [stateAttr]: 'connect' };

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <GlassButton
        size={buttonSize}
        variant="primary"
        aria-expanded={confirmOpen}
        aria-haspopup="dialog"
        {...idleProps}
        onClick={onTrigger}
      >
        {showIcon && <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />}
        <span>{connectLabel}</span>
      </GlassButton>

      {confirmOpen && (
        <div
          role="alertdialog"
          aria-label={confirmTitle}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'lg-animate-fade-up absolute bottom-full z-40 mb-2 w-72 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)] p-3 shadow-[var(--lg-shadow-lg)] backdrop-blur-xl',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'absolute -bottom-1.5 h-3 w-3 rotate-45 border-r border-b border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)]',
              align === 'right' ? 'right-5' : 'left-5',
            )}
          />
          <p className="text-xs font-semibold leading-snug text-[var(--lg-text-primary)]">
            {confirmTitle}
          </p>
          {confirmDetail && (
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--lg-text-secondary)]">
              {confirmDetail}
            </p>
          )}
          <div className="mt-2.5 flex items-center justify-end gap-1.5">
            <GlassButton
              size="sm"
              variant="glass"
              onClick={onConfirmNo}
              className="!h-7 !px-3 !text-[11px]"
            >
              No
            </GlassButton>
            <GlassButton
              size="sm"
              variant="primary"
              onClick={onConfirmYes}
              className="!h-7 !px-3 !text-[11px]"
            >
              Yes
            </GlassButton>
          </div>
        </div>
      )}
    </div>
  );
}
