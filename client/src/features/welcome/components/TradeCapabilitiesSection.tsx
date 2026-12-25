import { CheckCircle2, PackageCheck, ShoppingBag } from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

const supplierPoints = [
  'CAS-indexed API, intermediate & chemical catalogs with COA/DMF tags',
  'Batch Minimum Order Quantity (MOQ) and tiered $/kg or $/L pricing',
  'WHO-GMP, ISO & hazmat/cold-chain dispatch readiness indicators',
  'Direct commercial quotes against live pharma & chemical RFQs',
];

const buyerPoints = [
  'Post RFQs with CAS numbers, assay targets & pharmacopeia grades (USP/EP/IP)',
  'Specify destination port, Incoterms, delivery timeline & target pricing',
  'Side-by-side comparison of CEP/USDMF availability & supplier batches',
  'Verified chemical manufacturers and transparent compatibility scoring',
];

export function TradeCapabilitiesSection() {
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="capabilities"
      ref={setRevealNode}
      className={cn('lg-reveal space-y-6', visible && 'lg-reveal-visible')}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
            Dual-Capability Workspace
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-3xl">
            Everything importers &amp; exporters need in one login
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[var(--lg-text-secondary)] sm:text-sm">
          List products for global buyers and post sourcing requirements for suppliers—without
          switching accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Export & Supply */}
        <GlassCard interactive className="p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-supplier-soft)] text-[var(--lg-accent-supplier)]">
                <PackageCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--lg-text-primary)]">
                  For Exporters &amp; Suppliers
                </h3>
                <p className="text-xs text-[var(--lg-text-muted)]">Showcase products &amp; win RFQs</p>
              </div>
            </div>
            <GlassBadge tone="supplier">Supply</GlassBadge>
          </div>

          <ul className="mt-6 space-y-3 text-sm text-[var(--lg-text-secondary)]">
            {supplierPoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-accent-supplier)]"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </GlassCard>

        {/* Import & Demand */}
        <GlassCard interactive className="p-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-buyer-soft)] text-[var(--lg-accent-buyer)]">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--lg-text-primary)]">
                  For Importers &amp; Buyers
                </h3>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Post needs &amp; compare quotes
                </p>
              </div>
            </div>
            <GlassBadge tone="buyer">Demand</GlassBadge>
          </div>

          <ul className="mt-6 space-y-3 text-sm text-[var(--lg-text-secondary)]">
            {buyerPoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-accent-buyer)]"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </section>
  );
}
