import {
  Bell,
  CheckCheck,
  LifeBuoy,
  MessageSquareText,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { useAuth } from '@/features/auth/useAuth';
import { eventsGateway } from '@/shared/api/eventsGateway';
import type {
  NotificationItem,
  NotificationKind,
  SseConnectionState,
} from '@/shared/contracts/events';
import { cn } from '@/shared/utils/cn';

interface NotificationsBellProps {
  onNavigate: (to: string) => void;
}

const KIND_STYLES: Record<
  NotificationKind,
  { icon: typeof Bell; iconClass: string }
> = {
  INQUIRY_NEW: {
    icon: MessageSquareText,
    iconClass: 'bg-sky-500/15 text-sky-500',
  },
  INQUIRY_REPLY: {
    icon: MessageSquareText,
    iconClass: 'bg-emerald-500/15 text-emerald-500',
  },
  SMART_MATCH: {
    icon: Sparkles,
    iconClass: 'bg-amber-500/15 text-amber-500',
  },
  SUPPORT_UPDATE: {
    icon: LifeBuoy,
    iconClass: 'bg-rose-500/15 text-rose-500',
  },
  KYC_VERIFIED: {
    icon: ShieldCheck,
    iconClass: 'bg-indigo-500/15 text-indigo-500',
  },
};

function formatTimeAgo(isoDate: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - Date.parse(isoDate)) / 60_000));
  if (Number.isNaN(diffMin)) return '';
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

export function NotificationsBell({ onNavigate }: NotificationsBellProps) {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sseState, setSseState] = useState<SseConnectionState>('disconnected');
  const [markingAll, setMarkingAll] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let active = true;
    const unsubscribe = eventsGateway.subscribeEvents({
      onStateChange: (state) => {
        if (active) setSseState(state);
      },
      onSync: (payload) => {
        if (!active) return;
        setNotifications(payload.data);
        setUnreadCount(payload.unreadCount);
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (!isAuthenticated) {
    return null;
  }

  const handleOpenItem = async (item: NotificationItem) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await eventsGateway.markNotificationRead(item.id);
      } catch {
        // Keep optimistic UI state
      }
    }
    setOpen(false);
    onNavigate(item.targetRoute || '/profile');
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await eventsGateway.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleManualSync = async () => {
    if (syncingNow) return;
    setSyncingNow(true);
    try {
      const payload = await eventsGateway.pollEvents();
      setNotifications(payload.data);
      setUnreadCount(payload.unreadCount);
      setSseState('connected');
    } catch {
      setSseState('disconnected');
    } finally {
      setSyncingNow(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Open notifications"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className="lg-glass-input relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--lg-radius-sm)] text-[var(--lg-text-primary)] transition-colors hover:border-[var(--lg-accent-primary)]"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="lg-tabular absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--lg-accent-primary)] px-1 text-[10px] font-bold text-white shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
        <span
          aria-hidden="true"
          title={`Event sync (every 10m): ${sseState}`}
          className={cn(
            'absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full',
            sseState === 'connected'
              ? 'bg-[var(--lg-status-success)]'
              : sseState === 'connecting'
                ? 'bg-[var(--lg-status-warning)]'
                : 'bg-[var(--lg-text-muted)]',
          )}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Workspace Notifications"
          className="lg-glass-elevated absolute right-0 z-50 mt-2 w-80 overflow-hidden sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-[var(--lg-text-primary)]">Notifications</p>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                  sseState === 'connected'
                    ? 'bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
                    : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-muted)]',
                )}
              >
                <Radio className="h-2.5 w-2.5" aria-hidden="true" />
                <span>{sseState === 'connecting' ? 'Syncing' : '10m Sync'}</span>
              </span>
            </div>

            <div className="flex items-center gap-1">
              <GlassButton
                size="sm"
                variant="ghost"
                aria-label="Sync notifications now"
                disabled={syncingNow}
                onClick={() => void handleManualSync()}
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5', syncingNow && 'animate-spin')}
                  aria-hidden="true"
                />
              </GlassButton>
              <GlassButton
                size="sm"
                variant="ghost"
                disabled={unreadCount === 0 || markingAll}
                onClick={() => void handleMarkAllRead()}
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark all read</span>
              </GlassButton>
            </div>
          </div>

          <div className="max-h-80 divide-y divide-[var(--lg-border-subtle)] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[var(--lg-text-muted)]">
                You are all caught up. No notifications yet.
              </div>
            ) : (
              notifications.map((item) => {
                const style = KIND_STYLES[item.kind] ?? KIND_STYLES.INQUIRY_NEW;
                const Icon = style.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleOpenItem(item)}
                    className={cn(
                      'flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--lg-surface-input)]',
                      !item.isRead && 'bg-[var(--lg-accent-primary-soft)]/35',
                    )}
                  >
                    <div
                      className={cn(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        style.iconClass,
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--lg-accent-primary)]" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--lg-text-secondary)]">
                        {item.body}
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--lg-text-muted)]">
                        {formatTimeAgo(item.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/60 px-4 py-2.5">
            <span className="text-[11px] text-[var(--lg-text-muted)]">
              {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('/settings');
              }}
              className="cursor-pointer text-[11px] font-medium text-[var(--lg-accent-primary)] hover:underline"
            >
              View Audit Logs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
