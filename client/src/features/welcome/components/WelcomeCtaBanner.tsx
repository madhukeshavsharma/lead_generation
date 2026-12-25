import { ArrowRight, MessageSquareText } from 'lucide-react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

interface WelcomeCtaBannerProps {
  isAuthenticated: boolean;
  onNavigate: (to: string) => void;
}

export function WelcomeCtaBanner({ isAuthenticated, onNavigate }: WelcomeCtaBannerProps) {
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  return (
    <section
      ref={setRevealNode}
      className={cn('lg-reveal pb-4', visible && 'lg-reveal-visible')}
    >
      <GlassCard
        variant="elevated"
        className="flex flex-col justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-10"
      >
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
            Get Started on Sofons
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
            Ready to connect with verified chemical, API &amp; pharma partners?
          </h2>
          <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
            Create one unified account to list APIs &amp; specialty chemicals, post pharma RFQs, or
            speak directly with our Bengaluru trade desk.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <GlassButton
            variant="primary"
            className="lg-glass-shine px-5"
            onClick={() => onNavigate(isAuthenticated ? '/profile' : '/signup')}
          >
            <span>{isAuthenticated ? 'Open Workspace' : 'Create Free Account'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </GlassButton>
          <GlassButton
            variant="glass"
            className="px-4"
            onClick={() => onNavigate('/contact')}
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            <span>Contact Us</span>
          </GlassButton>
        </div>
      </GlassCard>
    </section>
  );
}
