import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { cn } from '@/shared/utils/cn';

interface TooltipCoords {
  top: number;
  left?: number;
  right?: number;
  placeBelow: boolean;
}

interface ConfirmDeleteTooltipButtonProps {
  ariaLabel: string;
  title?: string;
  confirmTitle?: string;
  confirmDetail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  confirmVariant?: 'danger' | 'primary';
  buttonLabel?: string;
  buttonSize?: 'sm' | 'md';
  icon?: ReactNode;
  align?: 'left' | 'right';
  onConfirm: () => void | Promise<void>;
  disabled?: boolean;
  appearance?: 'ghost' | 'docIcon';
  dataRemoveDoc?: string;
}

const TOOLTIP_ESTIMATED_HEIGHT = 128;

export function ConfirmDeleteTooltipButton({
  ariaLabel,
  title,
  confirmTitle = 'Are you sure you want to delete?',
  confirmDetail,
  confirmLabel = 'Yes, Delete',
  cancelLabel = 'No',
  pendingLabel = 'Deleting...',
  confirmVariant = 'danger',
  buttonLabel,
  buttonSize = 'sm',
  icon,
  align = 'right',
  onConfirm,
  disabled = false,
  appearance = 'ghost',
  dataRemoveDoc,
}: ConfirmDeleteTooltipButtonProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!confirmOpen) return;

    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        tooltipRef.current?.contains(target)
      ) {
        return;
      }
      if (!deleting) {
        setConfirmOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        setConfirmOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      if (!deleting) {
        setConfirmOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [confirmOpen, deleting]);

  const handleToggle = () => {
    if (disabled || deleting) return;
    if (confirmOpen) {
      setConfirmOpen(false);
      return;
    }

    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const placeBelow = rect.top < TOOLTIP_ESTIMATED_HEIGHT;
      if (align === 'left') {
        const leftOffset = Math.max(12, Math.min(rect.left, window.innerWidth - 268));
        setCoords({
          top: placeBelow ? rect.bottom + 8 : rect.top - 8,
          left: leftOffset,
          placeBelow,
        });
      } else {
        const rightOffset = Math.max(12, window.innerWidth - rect.right);
        setCoords({
          top: placeBelow ? rect.bottom + 8 : rect.top - 8,
          right: rightOffset,
          placeBelow,
        });
      }
    }
    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      {appearance === 'docIcon' ? (
        <button
          ref={triggerRef}
          type="button"
          data-remove-doc={dataRemoveDoc}
          disabled={disabled || deleting}
          onClick={handleToggle}
          title={title ?? ariaLabel}
          aria-label={ariaLabel}
          aria-expanded={confirmOpen}
          aria-haspopup="dialog"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-card)] text-[var(--lg-text-secondary)] transition hover:border-rose-500/40 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      ) : (
        <GlassButton
          ref={triggerRef}
          size={buttonSize}
          variant="ghost"
          disabled={disabled || deleting}
          title={title}
          aria-label={ariaLabel}
          aria-expanded={confirmOpen}
          aria-haspopup="dialog"
          onClick={handleToggle}
        >
          {icon ?? <Trash2 className="h-3.5 w-3.5 text-[var(--lg-status-danger)]" aria-hidden="true" />}
          {buttonLabel && <span>{buttonLabel}</span>}
        </GlassButton>
      )}

      {confirmOpen &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            role="alertdialog"
            aria-label={confirmTitle}
            onClick={(e) => e.stopPropagation()}
            style={{
              top: `${coords.top}px`,
              ...(coords.left !== undefined ? { left: `${coords.left}px` } : {}),
              ...(coords.right !== undefined ? { right: `${coords.right}px` } : {}),
              transform: coords.placeBelow ? 'none' : 'translateY(-100%)',
            }}
            className="lg-animate-fade-up fixed z-[70] w-64 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)] p-3 shadow-[var(--lg-shadow-xl)] backdrop-blur-xl"
          >
            <span
              aria-hidden="true"
              className={cn(
                'absolute h-2.5 w-2.5 rotate-45 border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)]',
                align === 'left' ? 'left-4' : 'right-3',
                coords.placeBelow
                  ? '-top-1.5 border-t border-l'
                  : '-bottom-1.5 border-r border-b',
              )}
            />
            <p className="text-xs font-semibold leading-snug text-[var(--lg-text-primary)]">
              {confirmTitle}
            </p>
            {confirmDetail && (
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--lg-text-secondary)]">
                {confirmDetail}
              </p>
            )}
            <div className="mt-2.5 flex items-center justify-end gap-1.5">
              <GlassButton
                size="sm"
                variant="glass"
                disabled={deleting}
                onClick={() => setConfirmOpen(false)}
                className="!h-7 !px-2.5 !text-[11px]"
              >
                {cancelLabel}
              </GlassButton>
              <GlassButton
                size="sm"
                variant={confirmVariant}
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="!h-7 !px-2.5 !text-[11px]"
              >
                {deleting ? pendingLabel : confirmLabel}
              </GlassButton>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
