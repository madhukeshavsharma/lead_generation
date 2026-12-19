import { ArrowRight, CheckCircle2, PackageCheck, ShoppingBag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { leadsGateway } from '@/shared/api/leadsGateway';
import type { ActivityFeedEvent, ActivityKind } from '@/shared/contracts/leads';
import { cn } from '@/shared/utils/cn';

const fallbackActivityFeed: ActivityFeedEvent[] = [
  {
    id: 'act-1',
    kind: 'DEAL_CLOSED',
    badge: 'Deal Closed',
    title: '1,500 kg Metformin HCl API (USP/EP)',
    detail: 'Hyderabad → Hamburg · CIF · WHO-GMP verified batch',
    timeAgo: 'Just now',
    targetRoute: '/leads',
  },
];

const kindConfig: Record<
  ActivityKind,
  {
    icon: typeof CheckCircle2;
    iconWrapClass: string;
    badgeTextClass: string;
    dotClass: string;
  }
> = {
  DEAL_CLOSED: {
    icon: CheckCircle2,
    iconWrapClass: 'bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]',
    badgeTextClass: 'text-[var(--lg-status-success)]',
    dotClass: 'bg-[var(--lg-status-success)]',
  },
  BUYER_LEAD: {
    icon: ShoppingBag,
    iconWrapClass: 'bg-[var(--lg-accent-buyer-soft)] text-[var(--lg-accent-buyer)]',
    badgeTextClass: 'text-[var(--lg-accent-buyer)]',
    dotClass: 'bg-[var(--lg-accent-buyer)]',
  },
  SUPPLIER_LEAD: {
    icon: PackageCheck,
    iconWrapClass: 'bg-[var(--lg-accent-supplier-soft)] text-[var(--lg-accent-supplier)]',
    badgeTextClass: 'text-[var(--lg-accent-supplier)]',
    dotClass: 'bg-[var(--lg-accent-supplier)]',
  },
};

interface GuestActivityToastProps {
  onNavigate: (to: string) => void;
  initialDelayMs?: number;
  visibleDurationMs?: number;
  pauseDurationMs?: number;
}

/**
 * Periodic bottom-right live trade activity toast shown only to signed-out visitors.
 */
export function GuestActivityToast({
  onNavigate,
  initialDelayMs = 3000,
  visibleDurationMs = 6000,
  pauseDurationMs = 8000,
}: GuestActivityToastProps) {
  const [activityFeed, setActivityFeed] = useState<ActivityFeedEvent[]>(fallbackActivityFeed);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    leadsGateway
      .listActivityFeed()
      .then((events) => {
        if (!active || events.length === 0) return;
        setActivityFeed(events);
      })
      .catch(() => {
        // Keep graceful fallback feed
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paused || activityFeed.length === 0) {
      return;
    }

    const delay = visible ? visibleDurationMs : index === 0 ? initialDelayMs : pauseDurationMs;

    timerRef.current = window.setTimeout(() => {
      if (visible) {
        setVisible(false);
        setIndex((prev) => (prev + 1) % activityFeed.length);
      } else {
        setVisible(true);
      }
    }, delay);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [visible, index, paused, activityFeed.length, initialDelayMs, visibleDurationMs, pauseDurationMs]);

  if (!visible) {
    return null;
  }

  const event = activityFeed[index] ?? activityFeed[0]!;
  const config = kindConfig[event.kind];
  const Icon = config.icon;

  const handleDismiss = () => {
    setVisible(false);
    setPaused(false);
    setIndex((prev) => (prev + 1) % activityFeed.length);
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Live Chemical, API and Pharma trade activity"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="lg-glass-elevated lg-animate-fade-up fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] max-w-sm p-4 sm:right-6 sm:bottom-6"
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)]',
            config.iconWrapClass,
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-semibold', config.badgeTextClass)}>
              <span className={cn('h-1.5 w-1.5 animate-pulse rounded-full', config.dotClass)} aria-hidden="true" />
              <span>{event.badge}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-[var(--lg-text-muted)]">{event.timeAgo}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={handleDismiss}
                className="cursor-pointer rounded p-0.5 text-[var(--lg-text-muted)] transition-colors hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="mt-1 truncate text-xs font-semibold text-[var(--lg-text-primary)]">
            {event.title}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--lg-text-secondary)]">
            {event.detail}
          </p>

          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--lg-border-subtle)] pt-2">
            <button
              type="button"
              onClick={() => onNavigate(event.targetRoute)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--lg-accent-primary)] hover:underline"
            >
              <span>View trade leads</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="cursor-pointer text-[11px] font-medium text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)] hover:underline"
            >
              Join Sofons
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
