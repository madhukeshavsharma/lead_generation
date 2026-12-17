import { CheckCircle2, Gauge, Layers, Timer } from 'lucide-react';
import { useState } from 'react';
import businessCollaborationImg from '@/assets/business-collaboration.jpg';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

interface PreviewMetric {
  name: string;
  hint: string;
  value: number;
  icon: typeof Layers;
  gradient: string;
}

interface PreviewMode {
  id: string;
  label: string;
  headline: string;
  detail: string;
  compositeScore: number;
  metrics: PreviewMetric[];
}

const previewModes: PreviewMode[] = [
  {
    id: 'supply',
    label: 'Supplier Lists API / Chem',
    headline: 'Structured chemical & API catalogs built for qualified discovery',
    detail:
      'Publish APIs, intermediates, and solvents with CAS numbers, pharmacopeia grades, tiered $/kg pricing, and batch lead times.',
    compositeScore: 95,
    metrics: [
      {
        name: 'Catalog & COA Readiness',
        hint: 'CAS, USP/EP grade, assay % & DMF tags',
        value: 98,
        icon: Layers,
        gradient: 'from-[var(--lg-accent-supplier)] to-[var(--lg-accent-primary)]',
      },
      {
        name: 'Regulatory Spec Indexing',
        hint: 'Instant CAS & pharmacopeia normalization',
        value: 95,
        icon: Gauge,
        gradient: 'from-[var(--lg-accent-primary)] to-[var(--lg-accent-buyer)]',
      },
      {
        name: 'Global Pharma Reach',
        hint: 'Cross-border formulation & chemical visibility',
        value: 92,
        icon: CheckCircle2,
        gradient: 'from-[var(--lg-accent-buyer)] to-[var(--lg-status-success)]',
      },
    ],
  },
  {
    id: 'demand',
    label: 'Buyer Posts Pharma RFQ',
    headline: 'Turn active molecule & chemical RFQs into vetted supplier leads',
    detail:
      'Define target purity, regulatory filings (CEP/USDMF), drum/kg volume, and Incoterms—Sofons routes demand automatically.',
    compositeScore: 94,
    metrics: [
      {
        name: 'Specification Clarity',
        hint: 'Assay tolerances, CAS, Incoterms & shelf life',
        value: 96,
        icon: Layers,
        gradient: 'from-[var(--lg-accent-buyer)] to-[var(--lg-accent-primary)]',
      },
      {
        name: 'GMP Manufacturer Coverage',
        hint: 'Verified API & chemical match depth',
        value: 91,
        icon: CheckCircle2,
        gradient: 'from-[var(--lg-accent-primary)] to-[var(--lg-accent-supplier)]',
      },
      {
        name: 'COA & Quote Turnaround',
        hint: 'Rapid sample & batch quotation readiness',
        value: 94,
        icon: Timer,
        gradient: 'from-[var(--lg-accent-buyer)] to-[var(--lg-status-success)]',
      },
    ],
  },
  {
    id: 'match',
    label: 'Smart Match Engine',
    headline: 'Transparent, weighted matching across chemical & pharma specs',
    detail:
      'Every match explains why an API or chemical fits a requirement across purity/regulatory status, batch MOQ, and dispatch SLA.',
    compositeScore: 96,
    metrics: [
      {
        name: 'Purity & Regulatory Fit',
        hint: '45% weight • CAS, USP/EP grade & DMF/CEP match',
        value: 96,
        icon: Layers,
        gradient: 'from-[var(--lg-accent-primary)] to-[var(--lg-accent-buyer)]',
      },
      {
        name: 'Batch MOQ & Price Fit',
        hint: '30% weight • kg/drum volume within target tiers',
        value: 92,
        icon: Gauge,
        gradient: 'from-[var(--lg-accent-supplier)] to-[var(--lg-accent-primary)]',
      },
      {
        name: 'Cold-Chain & Lead SLA',
        hint: '25% weight • Hazmat/dispatch meets arrival date',
        value: 98,
        icon: Timer,
        gradient: 'from-[var(--lg-accent-buyer)] to-[var(--lg-status-success)]',
      },
    ],
  },
];

export function MatchingShowcaseSection() {
  const [activePreviewId, setActivePreviewId] = useState<string>('match');
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  const activePreview =
    previewModes.find((item) => item.id === activePreviewId) ?? previewModes[2]!;

  return (
    <section
      id="matching"
      ref={setRevealNode}
      className={cn('lg-reveal', visible && 'lg-reveal-visible')}
    >
      <GlassCard variant="elevated" className="p-6 sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <div className="group overflow-hidden rounded-[var(--lg-radius-md)] border border-[var(--lg-border-glass)]">
              <img
                src={businessCollaborationImg}
                alt="Two B2B business partners collaborating over supply and demand insights"
                className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <GlassBadge tone="buyer">Automated Compatibility Preview</GlassBadge>
              <GlassBadge tone="success">
                <span className="lg-tabular font-mono">
                  Composite Score: {activePreview.compositeScore}%
                </span>
              </GlassBadge>
            </div>

            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-3xl">
                {activePreview.headline}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                {activePreview.detail}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Sofons matching preview"
              className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
            >
              {previewModes.map((tab) => {
                const selected = tab.id === activePreview.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActivePreviewId(tab.id)}
                    className={cn(
                      'cursor-pointer rounded-[var(--lg-radius-sm)] px-3 py-1.5 text-xs font-medium transition-all',
                      selected
                        ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                        : 'text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3">
              {activePreview.metrics.map((metric) => {
                const Icon = metric.icon;
                const displayWidth = visible ? metric.value : 0;
                return (
                  <div
                    key={metric.name}
                    className="lg-glass-input rounded-[var(--lg-radius-md)] p-3.5 transition-colors hover:bg-[var(--lg-surface-card-hover)]"
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                            {metric.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                            {metric.hint}
                          </p>
                        </div>
                      </div>

                      <span className="lg-tabular shrink-0 rounded-full bg-[var(--lg-accent-primary-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--lg-accent-primary)]">
                        {metric.value}%
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label={metric.name}
                      aria-valuenow={metric.value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2.5 w-full overflow-hidden rounded-full border border-[var(--lg-border-subtle)] bg-[var(--lg-canvas-bg)]/60 p-[1px]"
                    >
                      <div
                        className={cn(
                          'lg-progress-fill h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out',
                          metric.gradient,
                        )}
                        style={{ width: `${displayWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </GlassCard>
    </section>
  );
}
