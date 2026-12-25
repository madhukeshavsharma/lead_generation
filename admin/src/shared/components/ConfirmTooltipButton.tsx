import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { cn } from '@/shared/utils/cn';

interface ConfirmTooltipButtonProps {
  label: string;
  confirmTitle: string;
  confirmDetail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'glass';
  confirmTone?: 'primary' | 'danger';
  size?: 'sm' | 'md';
  disabled?: boolean;
  icon?: ReactNode;
  onConfirm: () => Promise<void> | void;
}

export function ConfirmTooltipButton({
  label,
  confirmTitle,
  confirmDetail,
  confirmLabel = 'Yes, Confirm',
  cancelLabel = 'No',
  variant = 'glass',
  confirmTone = 'primary',
  size = 'sm',
  disabled = false,
  icon,
  onConfirm,
}: ConfirmTooltipButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = 264;
      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      const top = Math.min(rect.bottom + 8, window.innerHeight - 150);
      setCoords({ top, left });
    };
    updatePosition();

    const handleClickOutside = (e: MouseEvent) => {
      if (
        !triggerRef.current?.contains(e.target as Node) &&
        !popoverRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', updatePosition);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={triggerRef} className="relative inline-block">
      <GlassButton
        size={size}
        variant={variant}
        disabled={disabled || busy}
        onClick={() => setOpen((prev) => !prev)}
      >
        {icon}
        <span>{label}</span>
      </GlassButton>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="alertdialog"
            style={{ top: coords.top, left: coords.left, width: 264 }}
            className="fixed z-50 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)] p-3.5 shadow-[var(--lg-shadow-lg)] backdrop-blur-xl"
          >
            <p className="text-xs font-semibold text-[var(--lg-text-primary)]">{confirmTitle}</p>
            {confirmDetail && (
              <p className="mt-1 line-clamp-2 text-[11px] text-[var(--lg-text-secondary)]">
                {confirmDetail}
              </p>
            )}
            <div className="mt-3 flex items-center justify-end gap-2">
              <GlassButton
                size="sm"
                variant="glass"
                disabled={busy}
                onClick={() => setOpen(false)}
                className="!h-7 !px-3 !text-[11px]"
              >
                {cancelLabel}
              </GlassButton>
              <GlassButton
                size="sm"
                variant={confirmTone === 'danger' ? 'danger' : 'primary'}
                disabled={busy}
                onClick={() => void handleConfirm()}
                className={cn('!h-7 !px-3 !text-[11px]')}
              >
                {busy ? 'Working...' : confirmLabel}
              </GlassButton>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
