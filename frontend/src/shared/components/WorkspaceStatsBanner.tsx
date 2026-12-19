import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface WorkspaceBannerMetric {
  label: string;
  value: string | number;
  subtext: string;
  icon: ReactNode;
  iconWrapClass: string;
  valueClass: string;
  barClass: string;
  barPct: number;
}

interface WorkspaceStatsBannerProps {
  ariaLabel: string;
  imageSrc: string;
  imageAlt: string;
  badgeIcon: ReactNode;
  badgeText: string;
  titlePrefix: string;
  titleAccent: string;
  subtitle: string;
  summaryPillLabel?: string;
  summaryPillValue?: string;
  metrics?: WorkspaceBannerMetric[];
  compact?: boolean;
}

/** Shared photographic Liquid Glass hero banner with optional 4-up Quick Analysis metrics. */
export function WorkspaceStatsBanner({
  ariaLabel,
  imageSrc,
  imageAlt,
  badgeIcon,
  badgeText,
  titlePrefix,
  titleAccent,
  subtitle,
  summaryPillLabel,
  summaryPillValue,
  metrics,
  compact = false,
}: WorkspaceStatsBannerProps) {
  const hasMetrics = Boolean(metrics && metrics.length > 0);
  const hasSummaryPill = Boolean(summaryPillLabel && summaryPillValue !== undefined);

  return (
    <section
      aria-label={ariaLabel}
      className="lg-animate-fade-up group relative overflow-hidden rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)]"
    >
      <img
        src={imageSrc}
        alt={imageAlt}
        className="absolute inset-0 h-full w-full object-cover object-right transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#060a14]/96 via-[#070d1b]/88 to-[#070d1b]/60"
      />

      <div
        className={cn(
          'relative z-10',
          compact ? 'space-y-4 px-5 py-4 sm:px-6 sm:py-5' : 'space-y-6 p-6 sm:p-8',
        )}
      >
        {/* Banner Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className={cn('max-w-2xl', compact ? 'space-y-1.5' : 'space-y-2.5')}>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-sky-200 backdrop-blur-md">
              {badgeIcon}
              <span>{badgeText}</span>
            </div>
            <h2
              className={cn(
                'font-semibold tracking-tight text-white',
                compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl',
              )}
            >
              {titlePrefix}{' '}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                {titleAccent}
              </span>
            </h2>
            <p className="text-xs leading-relaxed text-slate-200/85 sm:text-sm">{subtitle}</p>
          </div>

          {hasSummaryPill && (
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-slate-950/60 px-4 py-2 backdrop-blur-xl">
              <span className="text-xs font-medium text-slate-300">{summaryPillLabel}</span>
              <span className="lg-tabular font-mono text-sm font-bold text-cyan-300">
                {summaryPillValue}
              </span>
            </div>
          )}
        </div>

        {/* Optional 4-Up Quick Analysis Grid */}
        {hasMetrics && metrics && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const clampedPct = Math.max(0, Math.min(100, metric.barPct));
              return (
                <div
                  key={metric.label}
                  className="rounded-[var(--lg-radius-md)] border border-white/20 bg-slate-950/60 p-4 backdrop-blur-xl transition-colors hover:border-white/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-300">{metric.label}</span>
                    <span
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-[var(--lg-radius-sm)]',
                        metric.iconWrapClass,
                      )}
                    >
                      {metric.icon}
                    </span>
                  </div>
                  <p className={cn('lg-tabular mt-2 font-mono text-2xl font-semibold', metric.valueClass)}>
                    {metric.value}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300/85">{metric.subtext}</p>
                  <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={cn('h-full rounded-full', metric.barClass)}
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
