import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { PublicHeader } from '@/shared/components/PublicHeader';
import { APP_CONFIG } from '@/shared/contracts/common';

interface LegalPageProps {
  docType: 'terms' | 'privacy';
  onNavigate: (to: string) => void;
}

const termsSections = [
  {
    title: '1. Platform Scope & Eligibility',
    body: `Sofons (${APP_CONFIG.DOMAIN}), operated by ${APP_CONFIG.COMPANY.NAME} (${APP_CONFIG.COMPANY.ADDRESS}), provides a B2B trade and sourcing portal enabling registered businesses and authorized representatives to list products, post buying needs, and exchange trade inquiries.`,
  },
  {
    title: '2. Unified Account Responsibility',
    body: 'Every Sofons account may act as both a Buyer and a Supplier. Account holders are responsible for safeguarding credentials, providing accurate business and contact information, and ensuring all product specs, quantities, and trade inquiries comply with applicable laws.',
  },
  {
    title: '3. Acceptable Trade Conduct',
    body: 'Users must not upload misleading product listings, spam inquiries, malicious files, or unauthorized intellectual property. Sofons reserves the right to suspend or restrict accounts that violate platform integrity or compliance rules.',
  },
  {
    title: '4. Governing Law & Contact',
    body: `These terms are governed by the laws of India with jurisdiction in Bengaluru, Karnataka. Questions regarding these Terms & Conditions may be directed to ${APP_CONFIG.COMPANY.INFO_EMAIL} or ${APP_CONFIG.COMPANY.MOBILE}.`,
  },
];

const privacySections = [
  {
    title: '1. Information We Collect',
    body: `We collect account registration details (name, work email, company name, optional phone), profile updates, and public inquiry submissions needed to operate Sofons (${APP_CONFIG.DOMAIN}) for ${APP_CONFIG.COMPANY.NAME}.`,
  },
  {
    title: '2. How We Use Your Data',
    body: 'Your information is used solely to authenticate sessions securely, facilitate buyer-supplier discovery and trade matching, respond to support or sales inquiries, and protect the portal against abuse or unauthorized access.',
  },
  {
    title: '3. Security & Session Protection',
    body: 'Passwords are protected with strong cryptographic hashing, API access tokens are held only in memory, refresh sessions use HttpOnly secure cookies, and sensitive credentials are redacted from server logs.',
  },
  {
    title: '4. Data Requests & Contact',
    body: `You may update your profile details anytime from your workspace or request data access/deletion by contacting ${APP_CONFIG.COMPANY.INFO_EMAIL} (${APP_CONFIG.COMPANY.NAME}, ${APP_CONFIG.COMPANY.ADDRESS}).`,
  },
];

export function LegalPage({ docType, onNavigate }: LegalPageProps) {
  const isTerms = docType === 'terms';
  const sections = isTerms ? termsSections : privacySections;

  return (
    <div className="lg-ambient-canvas flex min-h-screen flex-col justify-between p-4 sm:p-6">
      <PublicHeader activeRoute="legal" onNavigate={onNavigate} />

      <main className="mx-auto w-full max-w-4xl flex-1 py-8">
        <GlassCard variant="elevated" className="p-7 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <GlassBadge tone="primary">
              {isTerms ? (
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isTerms ? 'Terms & Conditions' : 'Privacy Policy'}</span>
            </GlassBadge>
            <span className="text-xs text-[var(--lg-text-muted)]">
              {APP_CONFIG.COMPANY.NAME} • {APP_CONFIG.COMPANY.ADDRESS}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
            {isTerms ? 'Terms & Conditions' : 'Privacy Policy'}
          </h1>
          <p className="mt-2 text-xs text-[var(--lg-text-secondary)]">
            Effective for {APP_CONFIG.NAME} ({APP_CONFIG.DOMAIN}) operated by{' '}
            {APP_CONFIG.COMPANY.NAME}.
          </p>

          <div className="mt-8 space-y-6">
            {sections.map((section) => (
              <section key={section.title} className="space-y-1.5 border-b border-[var(--lg-border-subtle)] pb-5 last:border-b-0 last:pb-0">
                <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
                  {section.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <GlassButton variant="glass" onClick={() => onNavigate('/')}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </GlassButton>
            <GlassButton
              variant="ghost"
              onClick={() => onNavigate(isTerms ? '/privacy' : '/terms')}
            >
              <span>{isTerms ? 'Read Privacy Policy' : 'Read Terms & Conditions'}</span>
            </GlassButton>
          </div>
        </GlassCard>
      </main>

      <footer className="flex w-full flex-wrap items-center justify-between gap-4 border-t border-[var(--lg-border-subtle)] pt-5 text-xs text-[var(--lg-text-muted)]">
        <span>
          © {new Date().getFullYear()} {APP_CONFIG.NAME} ({APP_CONFIG.DOMAIN}) •{' '}
          {APP_CONFIG.COMPANY.NAME}
        </span>
        <div className="flex flex-wrap items-center gap-4">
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
        </div>
      </footer>
    </div>
  );
}
