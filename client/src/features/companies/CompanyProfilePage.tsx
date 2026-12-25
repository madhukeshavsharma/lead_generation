import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Building2,
  Check,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Globe2,
  Layers,
  Lock,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import businessCollaborationImg from '@/assets/business-collaboration.jpg';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { loadDynamicCompanyProfile } from '@/shared/api/companyProfileService';
import { useAuth } from '@/features/auth/useAuth';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import type { DynamicCompanyProfile } from '@/shared/contracts/company';
import { downloadCompanyExcel, downloadCompanyPdf } from '@/shared/utils/companyExport';

interface CompanyProfilePageProps {
  companyId: string;
  onNavigate: (to: string) => void;
}

const PORTFOLIO_ICON_THEMES = [
  {
    icon: FlaskConical,
    badgeClass: 'from-indigo-500/20 to-violet-600/20 border-indigo-500/30 text-indigo-500',
  },
  {
    icon: PackageCheck,
    badgeClass: 'from-teal-500/20 to-cyan-600/20 border-teal-500/30 text-teal-500',
  },
  {
    icon: Layers,
    badgeClass: 'from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-500',
  },
  {
    icon: Sparkles,
    badgeClass: 'from-fuchsia-500/20 to-pink-600/20 border-fuchsia-500/30 text-fuchsia-500',
  },
];

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function CompanyProfilePage({ companyId, onNavigate }: CompanyProfilePageProps) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<DynamicCompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [downloadedFormat, setDownloadedFormat] = useState<'xlsx' | 'pdf' | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    loadDynamicCompanyProfile(companyId)
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setProfile(null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companyId]);

  useEffect(() => {
    if (!downloadedFormat) return;
    const timer = window.setTimeout(() => {
      setDownloadedFormat(null);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [downloadedFormat]);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(event.target as Node)
      ) {
        setDownloadMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [downloadMenuOpen]);

  const handleExportExcel = () => {
    if (!profile) return;
    downloadCompanyExcel(profile);
    setDownloadMenuOpen(false);
    setDownloadedFormat('xlsx');
  };

  const handleExportPdf = () => {
    if (!profile) return;
    downloadCompanyPdf(profile);
    setDownloadMenuOpen(false);
    setDownloadedFormat('pdf');
  };

  return (
    <WorkspaceShell
      activeNav="companies"
      title={profile?.companyName ?? 'Company Profile'}
      subtitle="Partner capabilities, product lines, compliance credentials, and verified contacts"
      onNavigate={onNavigate}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton size="sm" variant="glass" onClick={() => onNavigate('/companies')}>
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Viewed Companies</span>
          </GlassButton>
          <GlassButton size="sm" variant="glass" onClick={() => onNavigate('/inquiries')}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Inquiries</span>
          </GlassButton>
        </div>
      }
    >
      {loading ? (
        <GlassCard className="py-16 text-center text-xs text-[var(--lg-text-muted)]">
          Loading company profile...
        </GlassCard>
      ) : !profile ? (
        <GlassCard className="space-y-3 py-14 text-center">
          <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
            No company details available for this route.
          </p>
          <p className="text-xs text-[var(--lg-text-muted)]">
            Return to Inquiries and unlock a partner&rsquo;s contact details to view their profile.
          </p>
          <div>
            <GlassButton size="sm" variant="primary" onClick={() => onNavigate('/inquiries')}>
              Return to Inquiries
            </GlassButton>
          </div>
        </GlassCard>
      ) : (
        <div className="space-y-4">
          {/* Multicolor Photographic Hero Banner */}
          <section
            aria-label="Company Overview Banner"
            className="lg-animate-fade-up group relative rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)]"
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[var(--lg-radius-lg)]">
              <img
                src={businessCollaborationImg}
                alt={`${profile.companyName} trade and manufacturing operations`}
                className="h-full w-full object-cover object-right transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#060a14]/96 via-[#081022]/90 to-[#091529]/65"
              />
              <div
                aria-hidden="true"
                className="absolute -top-20 right-16 h-60 w-60 rounded-full bg-cyan-400/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-20 left-24 h-60 w-60 rounded-full bg-indigo-500/20 blur-3xl"
              />
            </div>

            <div className="relative z-10 flex flex-col gap-5 p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-gradient-to-br from-sky-500 via-indigo-500 to-emerald-500 text-lg font-bold text-white shadow-lg">
                    {getInitials(profile.companyName)}
                  </div>

                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-semibold tracking-tight text-white">
                        {profile.companyName}
                      </h2>
                      <span
                        data-company-id-badge={profile.companyId}
                        className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-slate-200 backdrop-blur-md"
                      >
                        {profile.companyId}
                      </span>
                      {profile.verified && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-200 backdrop-blur-md">
                          <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                          <span>Verified Partner</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-200/90">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                        {profile.location}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="inline-flex items-center gap-1.5">
                        <Globe2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        {profile.country}
                      </span>
                    </div>

                    <p className="max-w-2xl text-xs leading-relaxed text-slate-200/85 sm:text-sm">
                      {profile.overviewSummary}
                    </p>
                  </div>
                </div>

                {/* Top-Right Banner Download Action */}
                <div ref={downloadMenuRef} className="relative shrink-0">
                  <button
                    type="button"
                    data-banner-download-trigger="true"
                    aria-haspopup="menu"
                    aria-expanded={downloadMenuOpen}
                    onClick={() => setDownloadMenuOpen((prev) => !prev)}
                    className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-[var(--lg-radius-sm)] border border-white/25 bg-white/12 px-3 text-xs font-medium text-white shadow-sm backdrop-blur-md transition hover:border-cyan-300/60 hover:bg-white/20"
                    title="Download company details as Excel or PDF"
                  >
                    {downloadedFormat ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Download className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    )}
                    <span>
                      {downloadedFormat === 'xlsx'
                        ? 'Excel Saved'
                        : downloadedFormat === 'pdf'
                          ? 'PDF Saved'
                          : 'Download'}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-200 transition-transform ${
                        downloadMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {downloadMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Download company profile format"
                      className="lg-glass-elevated absolute right-0 top-10 z-30 w-56 space-y-1 p-1.5"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        data-export-company="xlsx"
                        onClick={handleExportExcel}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-2.5 py-2 text-left text-xs font-medium text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-accent-primary-soft)]"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-teal-600/20 text-emerald-500">
                          <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">Download Excel</span>
                          <span className="block text-[10px] text-[var(--lg-text-muted)]">
                            Multi-sheet .xlsx workbook
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        data-export-company="pdf"
                        onClick={handleExportPdf}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--lg-radius-sm)] px-2.5 py-2 text-left text-xs font-medium text-[var(--lg-text-primary)] transition hover:bg-[var(--lg-accent-primary-soft)]"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 bg-gradient-to-br from-rose-500/20 to-pink-600/20 text-rose-500">
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">Download PDF</span>
                          <span className="block text-[10px] text-[var(--lg-text-muted)]">
                            Formatted A4 .pdf dossier
                          </span>
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {profile.categories.map((cat) => (
                  <span
                    key={`${profile.companyId}-cat-${cat}`}
                    className="rounded-full border border-sky-400/35 bg-sky-500/20 px-3 py-1 text-xs font-medium text-sky-100 backdrop-blur-md"
                  >
                    {cat}
                  </span>
                ))}
                {profile.regulatoryTags.map((tag) => (
                  <span
                    key={`${profile.companyId}-reg-${tag}`}
                    className="rounded-full border border-violet-400/35 bg-violet-500/20 px-3 py-1 text-xs font-medium text-violet-100 backdrop-blur-md"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 4-Card Multicolor Company Capability Snapshot (Zero Private/Sales Metrics) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <GlassCard className="border-t-2 border-t-sky-500/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Trade Origin
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/30 bg-gradient-to-br from-sky-500/20 to-blue-600/20 text-sky-500">
                  <Globe2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                {profile.country}
              </p>
              <p className="mt-0.5 truncate text-xs text-[var(--lg-text-secondary)]">
                {profile.location}
              </p>
            </GlassCard>

            <GlassCard className="border-t-2 border-t-indigo-500/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Core Domain
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-gradient-to-br from-indigo-500/20 to-violet-600/20 text-indigo-500">
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                {profile.categories[0] ?? 'Chemical & Pharma'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--lg-text-secondary)]">
                {profile.categories.length} focus sector{profile.categories.length === 1 ? '' : 's'}
              </p>
            </GlassCard>

            <GlassCard className="border-t-2 border-t-emerald-500/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Quality &amp; Standards
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-teal-600/20 text-emerald-500">
                  <Award className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                {profile.regulatoryTags.length > 0
                  ? profile.regulatoryTags.slice(0, 3).join(' · ')
                  : 'COA & QC Certified'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--lg-text-secondary)]">
                {profile.verified ? 'Verified trade organization' : 'Registered trade partner'}
              </p>
            </GlassCard>

            <GlassCard className="border-t-2 border-t-amber-500/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Dispatch &amp; Terms
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-500">
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate font-mono text-sm font-semibold text-[var(--lg-text-primary)]">
                {profile.incoterms.length > 0 ? profile.incoterms.join(' / ') : 'CIF / FOB'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--lg-text-secondary)]">
                International export &amp; supply
              </p>
            </GlassCard>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            {/* Left: Public Product Portfolio & Compliance Capabilities */}
            <div className="space-y-4 lg:col-span-7">
              <GlassCard className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-gradient-to-br from-indigo-500/20 to-violet-600/20 text-indigo-500">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      Products &amp; Materials Portfolio
                    </h3>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      Active chemical, API, and pharmaceutical lines associated with {profile.companyName}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {profile.productPortfolio.map((item, idx) => {
                    const theme = PORTFOLIO_ICON_THEMES[idx % PORTFOLIO_ICON_THEMES.length]!;
                    const Icon = theme.icon;
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/75 p-3.5"
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${theme.badgeClass}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                            {item.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--lg-text-secondary)]">
                            <span>{item.category}</span>
                            {item.casNumber && (
                              <>
                                <span className="text-[var(--lg-text-muted)]">•</span>
                                <span className="font-mono text-[var(--lg-text-muted)]">
                                  CAS {item.casNumber}
                                </span>
                              </>
                            )}
                            <span className="text-[var(--lg-text-muted)]">•</span>
                            <span className="font-mono text-[var(--lg-accent-primary)]">
                              {item.incoterms}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>

              <GlassCard className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-teal-600/20 text-emerald-500">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      Key Company Highlights
                    </h3>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      Trade readiness, compliance, and dispatch capabilities
                    </p>
                  </div>
                </div>

                <ul className="space-y-2">
                  {profile.tradeHighlights.map((highlight) => (
                    <li
                      key={highlight.id}
                      className="flex items-center gap-2.5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/65 px-3 py-2.5 text-xs text-[var(--lg-text-primary)]"
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
                      <span>{highlight.text}</span>
                    </li>
                  ))}
                </ul>

                {profile.casNumbers.length > 0 && (
                  <div className="pt-1">
                    <p className="mb-1.5 text-[11px] font-medium text-[var(--lg-text-muted)]">
                      Indexed CAS Numbers
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.casNumbers.map((cas) => (
                        <GlassBadge key={`${profile.companyId}-cas-${cas}`} tone="primary" className="font-mono">
                          CAS {cas}
                        </GlassBadge>
                      ))}
                    </div>
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Right: Direct Business Contacts */}
            <div className="space-y-4 lg:col-span-5">
              <GlassCard className="border-t-2 border-t-cyan-500/70 space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-sky-600/20 text-cyan-500">
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      Direct Business Contacts
                    </h3>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      Verified representative &amp; commercial desk details
                    </p>
                  </div>
                </div>

                {profile.contactUnlocked ? (
                  <div
                    data-company-contacts-unlocked="true"
                    className="space-y-2.5 text-xs text-[var(--lg-text-secondary)]"
                  >
                    {profile.contactPerson && (
                      <div className="flex items-center gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-500/20 to-pink-600/20 text-fuchsia-500">
                          <User className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[11px] text-[var(--lg-text-muted)]">Contact Person</p>
                          <p className="font-semibold text-[var(--lg-text-primary)]">
                            {profile.contactPerson}
                          </p>
                        </div>
                      </div>
                    )}

                    {profile.contactEmail && (
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        className="flex items-center gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5 transition hover:border-sky-500/50"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-gradient-to-br from-sky-500/20 to-blue-600/20 text-sky-500">
                          <Mail className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[11px] text-[var(--lg-text-muted)]">Business Email</p>
                          <p className="font-semibold text-[var(--lg-text-primary)]">
                            {profile.contactEmail}
                          </p>
                        </div>
                      </a>
                    )}

                    {profile.contactPhone && (
                      <a
                        href={`tel:${profile.contactPhone.replace(/\s+/g, '')}`}
                        className="flex items-center gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5 transition hover:border-emerald-500/50"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-green-600/20 text-emerald-500">
                          <Phone className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[11px] text-[var(--lg-text-muted)]">Direct Phone</p>
                          <p className="lg-tabular font-semibold text-[var(--lg-text-primary)]">
                            {profile.contactPhone}
                          </p>
                        </div>
                      </a>
                    )}

                    <div className="flex items-center gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-orange-500/20 text-amber-500">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Registered Hub</p>
                        <p className="font-semibold text-[var(--lg-text-primary)]">
                          {profile.location}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] p-3.5 text-xs text-[var(--lg-text-secondary)]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-status-warning)]" />
                    <div className="space-y-2">
                      <p className="font-medium text-[var(--lg-text-primary)]">
                        Contact details locked
                      </p>
                      <p className="text-[11px] leading-relaxed text-[var(--lg-text-muted)]">
                        Unlock this partner inside Inquiries using &ldquo;View Contact Details&rdquo;
                        to reveal their business email and phone number.
                        {user?.subscription &&
                          ` (${user.subscription.companyViews.remaining} company view credits remaining)`}
                      </p>
                      {(user?.subscription?.companyViews.remaining ?? 0) <= 0 && (
                        <GlassButton
                          size="sm"
                          variant="primary"
                          onClick={() => setUpgradeModalOpen(true)}
                        >
                          Upgrade Subscription
                        </GlassButton>
                      )}
                    </div>
                  </div>
                )}
              </GlassCard>
            </div>
          </div>
        </div>
      )}

      <UpgradeSubscriptionModal
        open={upgradeModalOpen}
        exhaustedQuota="COMPANY_VIEW"
        onClose={() => setUpgradeModalOpen(false)}
        onNavigate={onNavigate}
      />
    </WorkspaceShell>
  );
}
