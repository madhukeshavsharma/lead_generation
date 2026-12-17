import { PackageCheck, ShoppingBag, Sparkles } from 'lucide-react';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

const workflowSteps = [
  {
    step: '01',
    title: 'Register Chemicals, APIs or RFQs',
    desc: 'Publish API, intermediate, and solvent catalogs with CAS & COA specs, or post bulk pharma sourcing needs from the same account.',
    icon: PackageCheck,
  },
  {
    step: '02',
    title: 'Automated Compliance Matching',
    desc: 'Sofons aligns chemical buyers and pharma suppliers by CAS number, pharmacopeia grade, batch MOQ, and dispatch timelines.',
    icon: Sparkles,
  },
  {
    step: '03',
    title: 'COA Review & Trade Execution',
    desc: 'Evaluate matched suppliers side by side and close domestic or export chemical & API contracts with verified partners.',
    icon: ShoppingBag,
  },
];

export function WorkflowSection() {
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="workflow"
      ref={setRevealNode}
      className={cn('lg-reveal space-y-6', visible && 'lg-reveal-visible')}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
            How It Works
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-3xl">
            Built for both sides of global trade
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[var(--lg-text-secondary)] sm:text-sm">
          Every Sofons account lets you supply products and source requirements seamlessly.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {workflowSteps.map((item) => {
          const Icon = item.icon;
          return (
            <GlassCard key={item.step} interactive className="p-7">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="lg-tabular font-mono text-sm font-semibold text-[var(--lg-text-muted)]">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[var(--lg-text-primary)]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                {item.desc}
              </p>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
