import { ArrowUpRight, Atom, FlaskConical, Pill } from 'lucide-react';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

interface IndustrySectorsSectionProps {
  onSelectSector: () => void;
}

const sectors = [
  {
    name: 'Chemical',
    summary: 'Fine & specialty chemicals, HPLC solvents, process reagents & catalysts',
    icon: FlaskConical,
  },
  {
    name: 'APIs',
    summary: 'USP, EP & IP grade Active Pharmaceutical Ingredients with USDMF & CEP dossiers',
    icon: Pill,
  },
  {
    name: 'Pharma',
    summary: 'Pharma intermediates, KSMs, IPEC-GMP excipients & formulation inputs',
    icon: Atom,
  },
];

export function IndustrySectorsSection({ onSelectSector }: IndustrySectorsSectionProps) {
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="sectors"
      ref={setRevealNode}
      className={cn('lg-reveal space-y-6', visible && 'lg-reveal-visible')}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
            Chemical &amp; Pharma Verticals
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-3xl">
            Dedicated categories for Chemical, API &amp; Pharma trade
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[var(--lg-text-secondary)] sm:text-sm">
          Structured schemas for CAS numbers, pharmacopeia grades, regulatory filings, and bulk
          batch MOQs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {sectors.map((sector) => {
          const Icon = sector.icon;
          return (
            <GlassCard key={sector.name} interactive className="p-5">
              <button
                type="button"
                onClick={onSelectSector}
                className="group flex w-full cursor-pointer items-start justify-between gap-4 text-left"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      {sector.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                      {sector.summary}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--lg-accent-primary)]"
                  aria-hidden="true"
                />
              </button>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
