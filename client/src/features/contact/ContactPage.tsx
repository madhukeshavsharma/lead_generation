import {
  ArrowDownRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import contactBannerImg from '@/assets/contact-banner.jpg';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { SocialConnect } from '@/design-system/primitives/SocialConnect';
import { contactGateway } from '@/shared/api/contactGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { PublicHeader } from '@/shared/components/PublicHeader';
import { TestimonialsSection } from '@/shared/components/TestimonialsSection';
import { APP_CONFIG } from '@/shared/contracts/common';
import {
  ContactInquiryRequestSchema,
  type ContactInquiryResponse,
  type ContactTopic,
} from '@/shared/contracts/contact';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

interface ContactPageProps {
  onNavigate: (to: string) => void;
}

const topicOptions: Array<{ value: ContactTopic; label: string }> = [
  { value: 'GENERAL', label: 'General Inquiry' },
  { value: 'SALES', label: 'Sales & Enterprise' },
  { value: 'PARTNERSHIP', label: 'Trade Partnership' },
  { value: 'SUPPORT', label: 'Support' },
];

const faqs = [
  {
    q: 'Do I need to create an account to contact Sofons?',
    a: 'No. Anyone—chemical manufacturers, API exporters, pharma procurement teams, or enterprise partners—can submit inquiries or contact our Bengaluru desk directly without logging in.',
  },
  {
    q: 'Can one Sofons account both supply and buy APIs & chemicals?',
    a: 'Yes. Every Sofons account natively supports listing APIs, intermediates, and specialty chemicals as a supplier and posting pharma/chemical sourcing RFQs as a buyer.',
  },
  {
    q: 'How quickly does the Sofons team respond?',
    a: 'Our support and sales specialists at zcel India LLP respond within 24 business hours (Monday–Saturday, 9:30 AM – 6:30 PM IST).',
  },
];

export function ContactPage({ onNavigate }: ContactPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState<ContactTopic>('GENERAL');
  const [message, setMessage] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<ContactInquiryResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [setFaqNode, faqVisible] = useRevealOnScroll<HTMLElement>();

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = ContactInquiryRequestSchema.safeParse({
      fullName,
      email,
      companyName,
      phone,
      topic,
      message,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await contactGateway.submitInquiry(parsed.data);
      setSubmitted(response);
      setMessage('');
    } catch (err) {
      setFormError(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to submit your inquiry right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lg-ambient-canvas relative flex min-h-screen flex-col justify-between overflow-x-hidden p-4 sm:p-6">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="lg-orb-drift absolute -top-28 -right-24 h-96 w-96 rounded-full bg-[var(--lg-accent-primary-soft)] blur-3xl" />
      </div>

      <PublicHeader activeRoute="contact" onNavigate={onNavigate} />

      {/* Main Content */}
      <main className="relative z-10 w-full flex-1 space-y-14 py-8 sm:space-y-16 sm:py-10">
        {/* Top Contact Banner */}
        <section
          aria-label="Sofons Contact Desk Banner"
          className="lg-animate-fade-up group relative flex min-h-[300px] items-center overflow-hidden rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)] sm:min-h-[340px]"
        >
          <img
            src={contactBannerImg}
            alt="Sofons global support and communication hub"
            className="absolute inset-0 h-full w-full object-cover object-right transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#060a14]/95 via-[#070d1b]/82 to-[#070d1b]/20"
          />

          <div className="relative z-10 w-full max-w-3xl space-y-5 p-7 sm:p-12">
            <div className="lg-animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-sky-200 backdrop-blur-md">
              <MessageSquareText className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              <span>Public Contact Desk • No Login Required</span>
            </div>

            <div className="lg-animate-fade-up lg-animate-delay-1 space-y-2.5">
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                Connect with{' '}
                <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                  Sofons Support &amp; Trade Desk
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
                Have questions about chemical, API, or pharma sourcing, regulatory onboarding, or
                enterprise partnerships? Reach our Bengaluru team directly—no login required.
              </p>
            </div>

            <div className="lg-animate-fade-up lg-animate-delay-2 flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#contact-form"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="lg-glass-shine inline-flex h-9 items-center gap-2 rounded-[var(--lg-radius-sm)] bg-blue-500 px-4 text-[13px] font-medium text-white shadow-md transition-all hover:bg-blue-400"
              >
                <span>Send an Inquiry</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={`tel:${APP_CONFIG.COMPANY.MOBILE.replace(/\s+/g, '')}`}
                className="inline-flex h-9 items-center gap-2 rounded-[var(--lg-radius-sm)] border border-white/20 bg-white/10 px-3.5 text-[13px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/15"
              >
                <Phone className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span className="lg-tabular font-mono">{APP_CONFIG.COMPANY.MOBILE}</span>
              </a>
            </div>
          </div>
        </section>

        <section id="contact-form" className="space-y-7">
          {/* Shared Section Heading */}
          <div className="lg-animate-fade-up flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
                Get in Touch
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-2xl">
                Company details &amp; inquiry desk
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--lg-text-secondary)]">
              Reach our Bengaluru office directly or submit an inquiry—no account required.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Direct Company Contact Info */}
          <section className="lg-animate-fade-up lg-animate-delay-1 space-y-5 lg:col-span-5">
            {/* Company & Hours */}
            <GlassCard interactive className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
                        {APP_CONFIG.COMPANY.NAME}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-[var(--lg-text-secondary)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{APP_CONFIG.COMPANY.ADDRESS}</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-[var(--lg-text-muted)]">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Mon–Sat • 9:30 AM – 6:30 PM IST (&lt;24h SLA)</span>
                      </p>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Phone with 1-Click Copy */}
              <GlassCard interactive className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-buyer-soft)] text-[var(--lg-accent-buyer)]">
                      <Phone className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[var(--lg-text-muted)]">
                        Phone / Mobile
                      </p>
                      <a
                        href={`tel:${APP_CONFIG.COMPANY.MOBILE.replace(/\s+/g, '')}`}
                        className="lg-tabular mt-0.5 block font-mono text-sm font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-primary)]"
                      >
                        {APP_CONFIG.COMPANY.MOBILE}
                      </a>
                    </div>
                  </div>
                  <GlassButton
                    size="sm"
                    variant="glass"
                    aria-label="Copy phone number"
                    onClick={() => void handleCopy('phone', APP_CONFIG.COMPANY.MOBILE)}
                  >
                    {copiedField === 'phone' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </GlassButton>
                </div>
              </GlassCard>

              {/* Emails with 1-Click Copy */}
              <GlassCard interactive className="p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-supplier-soft)] text-[var(--lg-accent-supplier)]">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--lg-text-muted)]">
                          General Inquiries
                        </p>
                        <a
                          href={`mailto:${APP_CONFIG.COMPANY.INFO_EMAIL}`}
                          className="block truncate font-mono text-xs font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-primary)]"
                        >
                          {APP_CONFIG.COMPANY.INFO_EMAIL}
                        </a>
                      </div>
                      <GlassButton
                        size="sm"
                        variant="ghost"
                        aria-label="Copy info email"
                        onClick={() => void handleCopy('info', APP_CONFIG.COMPANY.INFO_EMAIL)}
                      >
                        {copiedField === 'info' ? (
                          <Check className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </GlassButton>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--lg-text-muted)]">
                          Sales &amp; Partnerships
                        </p>
                        <a
                          href={`mailto:${APP_CONFIG.COMPANY.SALES_EMAIL}`}
                          className="block truncate font-mono text-xs font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-primary)]"
                        >
                          {APP_CONFIG.COMPANY.SALES_EMAIL}
                        </a>
                      </div>
                      <GlassButton
                        size="sm"
                        variant="ghost"
                        aria-label="Copy sales email"
                        onClick={() => void handleCopy('sales', APP_CONFIG.COMPANY.SALES_EMAIL)}
                      >
                        {copiedField === 'sales' ? (
                          <Check className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </GlassButton>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Location Map Card */}
              <GlassCard interactive className="overflow-hidden p-4">
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                        {APP_CONFIG.COMPANY.ADDRESS}
                      </p>
                      <p className="text-[11px] text-[var(--lg-text-muted)]">
                        {APP_CONFIG.COMPANY.NAME}
                      </p>
                    </div>
                  </div>

                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Bengaluru%2C+India"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-[var(--lg-radius-sm)] px-2.5 py-1 text-xs font-medium text-[var(--lg-accent-primary)] transition-colors hover:bg-[var(--lg-accent-primary-soft)]"
                  >
                    <span>Open Map</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                <div className="overflow-hidden rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]">
                  <iframe
                    title="zcel India LLP office location in Bengaluru, India"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=77.5199%2C12.9016%2C77.6693%2C13.0416&layer=mapnik&marker=12.9716%2C77.5946"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-52 w-full border-0"
                  />
                </div>
              </GlassCard>
          </section>

          {/* Right Column: Public Contact Form */}
          <section className="lg-animate-fade-up lg-animate-delay-2 lg:col-span-7">
            <GlassCard variant="elevated" className="w-full p-7 sm:p-10">
              <div className="mb-7">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
                  Send us a message
                </h2>
                <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
                  Share your question or trade inquiry below—no login required.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-6 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-4 py-3 text-xs text-[var(--lg-status-danger)]"
                >
                  {formError}
                </div>
              )}

              {submitted ? (
                <div className="space-y-5">
                  <div className="rounded-[var(--lg-radius-md)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] p-5">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--lg-status-success)]" />
                      <div className="space-y-1 text-sm">
                        <p className="font-semibold text-[var(--lg-text-primary)]">
                          Inquiry received
                        </p>
                        <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                          {submitted.message}
                        </p>
                        <p className="pt-1 font-mono text-xs text-[var(--lg-text-primary)]">
                          Reference: <strong>{submitted.referenceId}</strong>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <GlassButton variant="primary" onClick={() => setSubmitted(null)}>
                      Send Another Message
                    </GlassButton>
                    <GlassButton variant="glass" onClick={() => onNavigate('/')}>
                      Back to Home
                    </GlassButton>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6" noValidate>
                  <div className="space-y-2.5">
                    <span className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]">
                      Topic
                    </span>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {topicOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setTopic(option.value)}
                          className={cn(
                            'cursor-pointer rounded-[var(--lg-radius-sm)] border px-3 py-2 text-xs font-medium transition-all',
                            topic === option.value
                              ? 'border-[var(--lg-accent-primary)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]'
                              : 'lg-glass-input text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                          )}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <GlassInput
                      label="Full Name"
                      name="fullName"
                      placeholder="Your name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      error={fieldErrors.fullName}
                    />
                    <GlassInput
                      label="Email Address"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      error={fieldErrors.email}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <GlassInput
                      label="Company Name (Optional)"
                      name="companyName"
                      placeholder="Your company"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      error={fieldErrors.companyName}
                    />
                    <GlassInput
                      label="Phone / Mobile (Optional)"
                      name="phone"
                      type="tel"
                      placeholder="+91 9522990120"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      error={fieldErrors.phone}
                    />
                  </div>

                  <GlassTextarea
                    label="How can we help?"
                    name="message"
                    placeholder="Share your question, trade requirements, or partnership details..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    error={fieldErrors.message}
                    className="min-h-24"
                  />

                  <div className="pt-1">
                    <GlassButton
                      type="submit"
                      variant="primary"
                      className="lg-glass-shine w-full sm:w-auto sm:px-6"
                      disabled={submitting}
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    </GlassButton>
                  </div>
                </form>
              )}
            </GlassCard>
          </section>
          </div>
        </section>

        {/* Reusable Testimonials Component */}
        <TestimonialsSection />

        {/* Clean FAQ Section */}
        <section
          ref={setFaqNode}
          aria-label="Frequently Asked Questions"
          className={cn('lg-reveal space-y-5 pb-4', faqVisible && 'lg-reveal-visible')}
        >
          <h2 className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
            Quick Answers
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <GlassCard key={item.q} className="p-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-start justify-between gap-3 text-left"
                  >
                    <span className="text-xs font-semibold text-[var(--lg-text-primary)]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={cn(
                        'mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-text-muted)] transition-transform duration-200',
                        isOpen && 'rotate-180',
                      )}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                      {item.a}
                    </p>
                  )}
                </GlassCard>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex w-full flex-wrap items-center justify-between gap-4 border-t border-[var(--lg-border-subtle)] pt-5 text-xs text-[var(--lg-text-muted)]">
        <span>
          {APP_CONFIG.NAME} ({APP_CONFIG.DOMAIN}) • {APP_CONFIG.COMPANY.NAME}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span>
            {APP_CONFIG.COMPANY.ADDRESS} • {APP_CONFIG.COMPANY.INFO_EMAIL}
          </span>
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
          <SocialConnect variant="compact" />
        </div>
      </footer>
    </div>
  );
}
