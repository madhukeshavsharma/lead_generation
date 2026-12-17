import {
  ArrowRight,
  Eye,
  FlaskConical,
  Globe2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import leadsBannerImg from '@/assets/leads-banner.jpg';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { SocialConnect } from '@/design-system/primitives/SocialConnect';
import { useAuth } from '@/features/auth/useAuth';
import { LeadDetailModal, type TradeLeadItem } from '@/features/leads/LeadDetailModal';
import { PublicHeader } from '@/shared/components/PublicHeader';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { PRODUCT_CATEGORIES } from '@/shared/contracts/catalog';
import { APP_CONFIG } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

interface LeadsPageProps {
  onNavigate: (to: string) => void;
}

type LeadKind = 'ALL' | 'BUYER_NEED' | 'SUPPLIER_OFFER';

const sampleLeads: TradeLeadItem[] = [
  {
    id: 'lead-1',
    kind: 'BUYER_NEED',
    title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
    category: 'Active Pharma Ingredients (APIs)',
    casNumber: '344423-98-9',
    gradeOrFiling: 'EP / USDMF / WHO-GMP',
    quantityLabel: '1,200 kg',
    location: 'Basel / Lörrach, Germany',
    incoterms: 'CIF',
    timeline: 'Within 30d',
    verified: true,
    summary:
      'Quarterly supply contract for micronized Atorvastatin Calcium Trihydrate with valid CEP/USDMF, stability data, and full batch COA.',
    highlights: [
      'Valid CEP or active USDMF with Letter of Access required',
      'Particle size distribution d90 <= 20 microns',
      '25 kg double-polyethylene lined HDPE fiber drums',
    ],
  },
  {
    id: 'lead-2',
    kind: 'SUPPLIER_OFFER',
    title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
    category: 'Industrial Solvents & Reagents',
    casNumber: '75-05-8',
    gradeOrFiling: 'HPLC Gradient / ISO 9001',
    quantityLabel: 'MOQ 2,000 L',
    location: 'Ankleshwar, India',
    incoterms: 'FOB / CIF',
    timeline: '7d dispatch',
    verified: true,
    summary:
      'Analytical gradient HPLC solvent engineered for QC labs and API synthesis, supplied in UN Class 3 approved 200 L drums.',
    highlights: [
      'Purity >= 99.9% (GC) with KF water content < 0.02%',
      'UV absorbance < 0.01 AU at 254 nm',
      'Full batch COA and UN hazmat sea-freight documentation',
    ],
  },
  {
    id: 'lead-3',
    kind: 'BUYER_NEED',
    title: 'Microcrystalline Cellulose (MCC PH-102 Excipient)',
    category: 'Excipients & Formulations',
    casNumber: '9004-34-6',
    gradeOrFiling: 'USP-NF / Ph. Eur. / IPEC-GMP',
    quantityLabel: '10 Tons',
    location: 'Milan, Italy',
    incoterms: 'FOB / CIF',
    timeline: 'Within 45d',
    verified: true,
    summary:
      'Directly compressible pharmaceutical-grade MCC PH-102 powder in 25 kg multi-wall lined bags with EXCiPACT certification.',
    highlights: [
      'Loss on drying (LOD) <= 5.0% and bulk density 0.28–0.33 g/cm³',
      'EXCiPACT or IPEC-GMP third-party audit certificate',
      'Nitrosamine & elemental impurity (ICH Q3D) statement',
    ],
  },
  {
    id: 'lead-4',
    kind: 'SUPPLIER_OFFER',
    title: 'Metformin Hydrochloride API (USP / EP Grade)',
    category: 'Active Pharma Ingredients (APIs)',
    casNumber: '1115-70-4',
    gradeOrFiling: 'CEP / WHO-GMP / USP',
    quantityLabel: 'MOQ 500 kg',
    location: 'Hyderabad, India',
    incoterms: 'FOB / CIF',
    timeline: '14d dispatch',
    verified: true,
    summary:
      'WHO-GMP and CEP-certified crystalline API with nitrosamine < 0.03 ppm analytical report and 25 kg export drum packaging.',
    highlights: [
      'Assay 99.5% – 100.5% on dried basis (USP / EP compliant)',
      'NDMA impurity < 0.03 ppm verified by LC-MS/MS',
      'Immediate container & air-freight dispatch capacity',
    ],
  },
  {
    id: 'lead-5',
    kind: 'BUYER_NEED',
    title: 'Sitagliptin Phosphate Chiral Intermediate (KSM)',
    category: 'Pharma Intermediates & KSMs',
    casNumber: '486460-32-6',
    gradeOrFiling: 'DMF Technical Package',
    quantityLabel: '300 kg',
    location: 'Dubai, UAE',
    incoterms: 'CIF',
    timeline: 'Within 25d',
    verified: false,
    summary:
      'Seeking >= 99.6% ee chiral purity intermediate manufactured in ISO 9001 reactors with single impurity under 0.1%.',
    highlights: [
      'Chiral purity >= 99.6% ee (Chiral HPLC)',
      'Residual solvents within ICH Q3C limits',
      'Sample 100 g COA qualification batch prior to commercial PO',
    ],
  },
  {
    id: 'lead-6',
    kind: 'SUPPLIER_OFFER',
    title: 'L-Glutamine Fermentation Grade (Biotech / USP)',
    category: 'Biotech & Nutraceuticals',
    casNumber: '56-85-9',
    gradeOrFiling: 'USP / Kosher / Non-GMO',
    quantityLabel: 'MOQ 250 kg',
    location: 'Bengaluru, India',
    incoterms: 'FOB / DDP',
    timeline: '10d dispatch',
    verified: true,
    summary:
      'Non-GMO microbial fermentation L-Glutamine with bacterial endotoxin testing, heavy metals COA, and temperature-controlled shipping.',
    highlights: [
      'Assay 98.5% – 101.5% with specific rotation +6.3° to +7.3°',
      'Endotoxin < 0.5 EU/mg for bioprocess & media applications',
      '25 kg vacuum-sealed aluminum foil bags inside fiber drums',
    ],
  },
];

export function LeadsPage({ onNavigate }: LeadsPageProps) {
  const { isAuthenticated } = useAuth();
  const [filterKind, setFilterKind] = useState<LeadKind>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [selectedLead, setSelectedLead] = useState<TradeLeadItem | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      if (!isAuthenticated) {
        onNavigate('/login');
        return;
      }
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthenticated, onNavigate]);

  const counts = useMemo(
    () => ({
      all: sampleLeads.length,
      needs: sampleLeads.filter((l) => l.kind === 'BUYER_NEED').length,
      offers: sampleLeads.filter((l) => l.kind === 'SUPPLIER_OFFER').length,
    }),
    [],
  );

  const effectiveQuery = isAuthenticated ? query : '';
  const hasSearchQuery = effectiveQuery.trim().length > 0;

  const clearSearchAndFilters = () => {
    setQuery('');
    setFilterKind('ALL');
    setCategoryFilter('ALL');
  };

  const filteredLeads = useMemo(() => {
    const q = effectiveQuery.trim().toLowerCase();
    return sampleLeads.filter((item) => {
      const matchesKind = !hasSearchQuery || filterKind === 'ALL' || item.kind === filterKind;
      const matchesCategory =
        !hasSearchQuery || categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchesText =
        q.length === 0 ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.casNumber.toLowerCase().includes(q) ||
        item.gradeOrFiling.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      return matchesKind && matchesCategory && matchesText;
    });
  }, [effectiveQuery, hasSearchQuery, filterKind, categoryFilter]);

  const leadsContent = (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section
        aria-label="Chemical, API and Pharma Trade Leads Banner"
        className="lg-animate-fade-up group relative flex min-h-[300px] items-center overflow-hidden rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)] sm:min-h-[340px]"
      >
        <img
          src={leadsBannerImg}
          alt="Pharmaceutical and fine chemical laboratory and global trade corridor"
          className="absolute inset-0 h-full w-full object-cover object-right transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060a14]/96 via-[#070d1b]/84 to-[#070d1b]/25"
        />

        <div className="relative z-10 w-full max-w-3xl space-y-5 p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-sky-200 backdrop-blur-md">
            <Globe2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>Chemical, API &amp; Pharma Trade Directory</span>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl xl:leading-[1.12]">
              Live Buyer RFQs &amp;{' '}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                Verified API Supply
              </span>
              .
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-200/90">
              Discover CAS-indexed pharmaceutical ingredients, intermediates, excipients, and
              solvents across compliant global trade corridors.
            </p>
          </div>

          {/* Embedded Banner Search */}
          <div className="pt-1">
            <label htmlFor="leads-search-input" className="sr-only">
              Search leads by API, CAS number, grade, or city
            </label>
            <div className="flex items-center gap-2 rounded-[var(--lg-radius-md)] border border-white/25 bg-slate-950/65 p-1.5 shadow-xl backdrop-blur-xl transition-all focus-within:border-cyan-300/80 focus-within:ring-2 focus-within:ring-cyan-400/30">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-blue-500 text-white shadow-xs"
                aria-hidden="true"
              >
                <Search className="h-4 w-4" />
              </div>

              <input
                ref={searchInputRef}
                id="leads-search-input"
                type="search"
                aria-label="Search leads by API, CAS number, category, grade, or city"
                placeholder={
                  isAuthenticated
                    ? 'Search API, chemical name, CAS (e.g. 1115-70-4), USP/EP grade, or city...'
                    : 'Sign in to search API, chemical name, CAS number, or city...'
                }
                value={effectiveQuery}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setQuery(nextVal);
                  if (!isAuthenticated) {
                    e.currentTarget.blur();
                    onNavigate('/login');
                  }
                }}
                onKeyDown={(e) => {
                  if (!isAuthenticated && e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onNavigate('/login');
                  }
                }}
                className="h-8 w-full bg-transparent px-1 text-[13px] font-medium text-white placeholder:font-normal placeholder:text-slate-300/75 focus:outline-none"
              />

              {hasSearchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={clearSearchAndFilters}
                  className="mr-0.5 inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--lg-radius-sm)] bg-white/15 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/25"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              ) : (
                <kbd className="mr-1.5 hidden shrink-0 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-200 sm:inline-block">
                  /
                </kbd>
              )}
            </div>
          </div>
        </div>
      </section>

        {/* Lead Type & Vertical Filters (revealed once user enters a search query) */}
        {hasSearchQuery && (
          <GlassCard className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label="Lead type filter"
                  className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
                >
                  {(
                    [
                      { id: 'ALL', label: `All Leads (${counts.all})` },
                      { id: 'BUYER_NEED', label: `Buyer Needs (${counts.needs})` },
                      { id: 'SUPPLIER_OFFER', label: `Supplier Offers (${counts.offers})` },
                    ] as const
                  ).map((tab) => {
                    const active = filterKind === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilterKind(tab.id)}
                        className={cn(
                          'cursor-pointer rounded-[var(--lg-radius-sm)] px-3 py-1 text-xs font-medium transition-all',
                          active
                            ? 'bg-[var(--lg-accent-primary)] text-white shadow-xs'
                            : 'text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <select
                  aria-label="Filter leads by chemical or pharma category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="lg-glass-input h-9 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                >
                  <option value="ALL">All Verticals</option>
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <span className="lg-tabular text-xs font-medium text-[var(--lg-text-secondary)]">
                  {filteredLeads.length} of {counts.all} matching leads
                </span>
                <GlassButton size="sm" variant="ghost" onClick={clearSearchAndFilters}>
                  Reset Filters
                </GlassButton>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Leads Grid */}
        {filteredLeads.length === 0 ? (
          <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
            <FlaskConical className="h-9 w-9 text-[var(--lg-text-muted)]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[var(--lg-text-primary)]">
              No matching chemical or pharma leads
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--lg-text-secondary)]">
              Try clearing your CAS/keyword search or switching vertical filters to view all active
              trade leads.
            </p>
            <GlassButton
              size="sm"
              variant="glass"
              className="mt-4"
              onClick={() => {
                setFilterKind('ALL');
                setCategoryFilter('ALL');
                setQuery('');
              }}
            >
              Reset Filters
            </GlassButton>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredLeads.map((lead) => {
              const isBuyerNeed = lead.kind === 'BUYER_NEED';
              return (
                <GlassCard
                  key={lead.id}
                  interactive
                  className="group flex flex-col justify-between p-5"
                >
                  <div className="cursor-pointer" onClick={() => setSelectedLead(lead)}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--lg-text-secondary)]">
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              isBuyerNeed
                                ? 'bg-[var(--lg-accent-buyer)]'
                                : 'bg-[var(--lg-accent-supplier)]',
                            )}
                            aria-hidden="true"
                          />
                          <span>{isBuyerNeed ? 'Buyer Need' : 'Supplier Offer'}</span>
                        </span>
                        {lead.verified && (
                          <span className="inline-flex items-center gap-1 text-[var(--lg-status-success)]">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                        CAS {lead.casNumber}
                      </span>
                    </div>

                    <h2 className="mt-3 line-clamp-1 text-[15px] font-semibold tracking-tight text-[var(--lg-text-primary)] transition-colors group-hover:text-[var(--lg-accent-primary)]">
                      {lead.title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-[var(--lg-text-muted)]">
                      {lead.category} · {lead.gradeOrFiling}
                    </p>
                    <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--lg-text-secondary)]">
                      {lead.summary}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3.5">
                    <div className="grid grid-cols-3 gap-2 rounded-[var(--lg-radius-md)] bg-[var(--lg-surface-input)]/65 px-3 py-2.5 text-xs">
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Volume</p>
                        <p className="lg-tabular mt-0.5 truncate font-mono font-semibold text-[var(--lg-text-primary)]">
                          {lead.quantityLabel}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Timeline</p>
                        <p className="mt-0.5 truncate font-medium text-[var(--lg-text-primary)]">
                          {lead.timeline}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Terms</p>
                        <p className="mt-0.5 truncate font-mono font-semibold text-[var(--lg-text-primary)]">
                          {lead.incoterms}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                      <span className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--lg-text-muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{lead.location}</span>
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <GlassButton
                          size="sm"
                          variant="glass"
                          onClick={() => setSelectedLead(lead)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Details</span>
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            onNavigate(
                              isAuthenticated
                                ? isBuyerNeed
                                  ? '/catalog'
                                  : '/matches'
                                : '/signup',
                            )
                          }
                        >
                          <span>Connect</span>
                        </GlassButton>
                      </div>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}

        {/* Bottom Workspace Conversion Card */}
        <GlassCard
          variant="elevated"
          className="flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center sm:p-8"
        >
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
              Unified Chemical &amp; Pharma Workspace
            </p>
            <h2 className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
              Ready to publish your API catalog or post bulk sourcing RFQs?
            </h2>
            <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)] sm:text-sm">
              Every Sofons account supports both selling APIs &amp; chemicals and sourcing bulk raw
              materials with automated compliance matching.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <GlassButton
              variant="primary"
              className="lg-glass-shine"
              onClick={() => onNavigate(isAuthenticated ? '/buyer-catalog' : '/signup')}
            >
              <span>{isAuthenticated ? 'Post Buy Need' : 'Create Free Account'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </GlassButton>
            <GlassButton variant="glass" onClick={() => onNavigate('/contact')}>
              <span>Contact Trade Desk</span>
            </GlassButton>
          </div>
        </GlassCard>
    </div>
  );

  const modal = selectedLead ? (
    <LeadDetailModal
      lead={selectedLead}
      isAuthenticated={isAuthenticated}
      onClose={() => setSelectedLead(null)}
      onNavigate={onNavigate}
    />
  ) : null;

  if (isAuthenticated) {
    return (
      <WorkspaceShell
        activeNav="leads"
        title="Trade Leads Directory"
        subtitle="Browse active Chemical, API & Pharma buyer RFQs and verified supplier offers"
        onNavigate={onNavigate}
        headerActions={
          <GlassButton
            variant="primary"
            size="sm"
            className="lg-glass-shine"
            onClick={() => onNavigate('/buyer-catalog')}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register Buy Need</span>
          </GlassButton>
        }
      >
        {leadsContent}
        {modal}
      </WorkspaceShell>
    );
  }

  return (
    <div className="lg-ambient-canvas relative flex min-h-screen flex-col justify-between overflow-x-hidden p-4 sm:p-6">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="lg-orb-drift absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[var(--lg-accent-primary-soft)] blur-3xl" />
        <div className="lg-orb-drift-slow absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-[var(--lg-accent-supplier-soft)] blur-3xl" />
      </div>

      <PublicHeader activeRoute="leads" onNavigate={onNavigate} />

      <main className="relative z-10 w-full flex-1 py-8">{leadsContent}</main>

      <footer className="relative z-10 flex w-full flex-wrap items-center justify-between gap-4 border-t border-[var(--lg-border-subtle)] pt-5 text-xs text-[var(--lg-text-muted)]">
        <span>
          {APP_CONFIG.NAME} ({APP_CONFIG.DOMAIN}) • {APP_CONFIG.COMPANY.NAME}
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
          <SocialConnect variant="compact" />
        </div>
      </footer>

      {modal}
    </div>
  );
}
