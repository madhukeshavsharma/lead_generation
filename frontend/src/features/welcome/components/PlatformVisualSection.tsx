import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import heroSupplyHubImg from '@/assets/hero-supply-hub.jpg';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

interface PlatformVisualSectionProps {
  isAuthenticated: boolean;
  onNavigate: (to: string) => void;
}

export function PlatformVisualSection({
  isAuthenticated,
  onNavigate,
}: PlatformVisualSectionProps) {
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  return (
    <section
      id="platform"
      ref={setRevealNode}
      className={cn('lg-reveal', visible && 'lg-reveal-visible')}
    >
      <GlassCard variant="elevated" className="p-6 sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
              Liquid Glass Architecture
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-3xl">
              Precision sourcing for chemical, API &amp; pharma supply chains
            </h2>
            <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
              Manage CAS-indexed product catalogs, bulk API sourcing requirements, and regulatory
              credentials in an adaptable Light and Dark Liquid Glass workspace.
            </p>

            <div className="space-y-3 pt-1 text-sm text-[var(--lg-text-secondary)]">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--lg-status-success)]" />
                <span>Verified GMP/ISO company profiles with strict compliance validation</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--lg-accent-primary)]" />
                <span>CAS, pharmacopeia grade, batch MOQ &amp; lead-time alignment</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <GlassButton
                variant="primary"
                className="lg-glass-shine px-5"
                onClick={() => onNavigate(isAuthenticated ? '/profile' : '/signup')}
              >
                <span>{isAuthenticated ? 'Go to My Profile' : 'Create Free Account'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlassButton>
              {!isAuthenticated && (
                <GlassButton
                  variant="glass"
                  className="px-4"
                  onClick={() => onNavigate('/login')}
                >
                  <span>Sign In</span>
                </GlassButton>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="group overflow-hidden rounded-[var(--lg-radius-md)] border border-[var(--lg-border-glass)]">
              <img
                src={heroSupplyHubImg}
                alt="Sofons modular B2B supply and demand workspace"
                className="aspect-video w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
            </div>
          </div>
        </div>
      </GlassCard>
    </section>
  );
}
