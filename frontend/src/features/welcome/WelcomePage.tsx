import { Mail, Phone } from 'lucide-react';
import { SocialConnect } from '@/design-system/primitives/SocialConnect';
import { useAuth } from '@/features/auth/useAuth';
import { IndustrySectorsSection } from '@/features/welcome/components/IndustrySectorsSection';
import { MatchingShowcaseSection } from '@/features/welcome/components/MatchingShowcaseSection';
import { PlatformVisualSection } from '@/features/welcome/components/PlatformVisualSection';
import { TradeCapabilitiesSection } from '@/features/welcome/components/TradeCapabilitiesSection';
import { WelcomeBanner } from '@/features/welcome/components/WelcomeBanner';
import { WelcomeCtaBanner } from '@/features/welcome/components/WelcomeCtaBanner';
import { WorkflowSection } from '@/features/welcome/components/WorkflowSection';
import { PublicHeader } from '@/shared/components/PublicHeader';
import { TestimonialsSection } from '@/shared/components/TestimonialsSection';
import { APP_CONFIG } from '@/shared/contracts/common';

interface WelcomePageProps {
  onNavigate: (to: string) => void;
}

export function WelcomePage({ onNavigate }: WelcomePageProps) {
  const { isAuthenticated } = useAuth();

  return (
    <div className="lg-ambient-canvas relative flex min-h-screen flex-col justify-between overflow-x-hidden p-4 sm:p-6">
      {/* Subtle Ambient Background Depth */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="lg-orb-drift absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[var(--lg-accent-primary-soft)] blur-3xl" />
      </div>

      <PublicHeader activeRoute="home" onNavigate={onNavigate} />

      {/* Modular Component-Driven Page Content */}
      <main className="relative z-10 w-full flex-1 space-y-16 py-6 sm:space-y-20 sm:py-8">
        <WelcomeBanner isAuthenticated={isAuthenticated} onNavigate={onNavigate} />
        <TradeCapabilitiesSection />
        <WorkflowSection />
        <MatchingShowcaseSection />
        <IndustrySectorsSection
          onSelectSector={() => onNavigate(isAuthenticated ? '/profile' : '/signup')}
        />
        <PlatformVisualSection isAuthenticated={isAuthenticated} onNavigate={onNavigate} />
        <TestimonialsSection />
        <WelcomeCtaBanner isAuthenticated={isAuthenticated} onNavigate={onNavigate} />
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex w-full flex-wrap items-center justify-between gap-4 border-t border-[var(--lg-border-subtle)] pt-5 text-xs text-[var(--lg-text-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-medium text-[var(--lg-text-secondary)]">
            {APP_CONFIG.NAME} • {APP_CONFIG.COMPANY.NAME}
          </span>
          <span>{APP_CONFIG.COMPANY.ADDRESS}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="lg-tabular font-mono">{APP_CONFIG.COMPANY.MOBILE}</span>
          </span>
          <a
            href={`mailto:${APP_CONFIG.COMPANY.INFO_EMAIL}`}
            className="inline-flex items-center gap-1.5 hover:text-[var(--lg-text-primary)]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{APP_CONFIG.COMPANY.INFO_EMAIL}</span>
          </a>
          <a
            href={`mailto:${APP_CONFIG.COMPANY.SALES_EMAIL}`}
            className="font-mono hover:text-[var(--lg-text-primary)]"
          >
            {APP_CONFIG.COMPANY.SALES_EMAIL}
          </a>
          <button
            type="button"
            onClick={() => onNavigate('/terms')}
            className="cursor-pointer hover:text-[var(--lg-text-primary)] hover:underline"
          >
            Terms &amp; Conditions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/privacy')}
            className="cursor-pointer hover:text-[var(--lg-text-primary)] hover:underline"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="cursor-pointer font-medium text-[var(--lg-accent-primary)] hover:underline"
          >
            Contact Us
          </button>
          <SocialConnect variant="compact" />
        </div>
      </footer>
    </div>
  );
}
