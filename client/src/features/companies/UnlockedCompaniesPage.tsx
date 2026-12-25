import {
  ArrowRight,
  BadgeCheck,
  Building2,
  FileSpreadsheet,
  FileText,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Search,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { loadUnlockedCompanies } from '@/shared/api/companyProfileService';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { PRODUCT_CATEGORIES } from '@/shared/contracts/catalog';
import type { DynamicCompanyProfile } from '@/shared/contracts/company';
import { downloadCompanyExcel, downloadCompanyPdf } from '@/shared/utils/companyExport';

interface UnlockedCompaniesPageProps {
  onNavigate: (to: string) => void;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UnlockedCompaniesPage({ onNavigate }: UnlockedCompaniesPageProps) {
  const [companies, setCompanies] = useState<DynamicCompanyProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  useEffect(() => {
    let active = true;
    loadUnlockedCompanies()
      .then((list) => {
        if (!active) return;
        setCompanies(list);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setCompanies([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies.filter((company) => {
      const matchesCategory =
        categoryFilter === 'ALL' || company.categories.includes(categoryFilter);
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        company.companyId.toLowerCase().includes(q) ||
        company.companyName.toLowerCase().includes(q) ||
        company.country.toLowerCase().includes(q) ||
        company.location.toLowerCase().includes(q) ||
        (company.contactPerson ?? '').toLowerCase().includes(q) ||
        (company.contactEmail ?? '').toLowerCase().includes(q) ||
        company.casNumbers.some((cas) => cas.toLowerCase().includes(q)) ||
        company.categories.some((cat) => cat.toLowerCase().includes(q))
      );
    });
  }, [companies, searchQuery, categoryFilter]);

  return (
    <WorkspaceShell
      activeNav="companies"
      title="Viewed Companies"
      subtitle="All Chemical, API & Pharma partners whose direct contacts you unlocked in Inquiries chat"
      onNavigate={onNavigate}
      headerActions={
        <GlassButton size="sm" variant="glass" onClick={() => onNavigate('/inquiries')}>
          <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Go to Inquiries</span>
        </GlassButton>
      }
    >
      <div className="space-y-4">
        {/* Search & Category Filter Bar */}
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter unlocked companies by category"
                className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
              >
                {(['ALL', ...PRODUCT_CATEGORIES] as const).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategoryFilter(cat)}
                      className={`cursor-pointer rounded-[var(--lg-radius-sm)] px-2.5 py-1 text-xs font-medium transition-all ${
                        active
                          ? 'bg-[var(--lg-accent-primary)] text-white shadow-xs'
                          : 'text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]'
                      }`}
                    >
                      {cat === 'ALL' ? 'All' : cat}
                    </button>
                  );
                })}
              </div>

              <GlassBadge tone="buyer" className="font-mono">
                {companies.length} Unlocked
              </GlassBadge>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, ID, contact, CAS..."
                aria-label="Search unlocked companies"
                className="lg-glass-input h-9 w-full pr-3 pl-8 text-xs placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              />
            </div>
          </div>
        </GlassCard>

        {loading ? (
          <GlassCard className="py-16 text-center text-xs text-[var(--lg-text-muted)]">
            Loading viewed companies...
          </GlassCard>
        ) : companies.length === 0 ? (
          <GlassCard className="space-y-3 py-14 text-center" data-empty-unlocked-companies="true">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 to-sky-600/20 text-cyan-500">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
                No company contacts viewed yet
              </p>
              <p className="mx-auto max-w-md text-xs text-[var(--lg-text-muted)]">
                Open any partner thread in Inquiries and click &ldquo;View Contact Details&rdquo;
                to add their verified business card, email, and phone here.
              </p>
            </div>
            <div>
              <GlassButton size="sm" variant="primary" onClick={() => onNavigate('/inquiries')}>
                Open Inquiries
              </GlassButton>
            </div>
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard className="py-12 text-center text-xs text-[var(--lg-text-muted)]">
            No unlocked companies match your current search or category filter.
          </GlassCard>
        ) : (
          <GlassCard
            className="overflow-hidden p-0"
            data-unlocked-companies-list="true"
          >
            {/* Desktop List Column Header */}
            <div className="hidden border-b border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/75 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--lg-text-muted)] lg:grid lg:grid-cols-12 lg:gap-4">
              <div className="lg:col-span-4">Company &amp; ID</div>
              <div className="lg:col-span-3">Viewed Contact Details</div>
              <div className="lg:col-span-3">Categories &amp; Compliance</div>
              <div className="text-right lg:col-span-2">Actions</div>
            </div>

            <div className="divide-y divide-[var(--lg-border-subtle)]">
              {filtered.map((company, idx) => (
                <div
                  key={company.companyId}
                  data-unlocked-company-row={company.companyId}
                  className={`grid grid-cols-1 items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[var(--lg-surface-card-hover)]/65 lg:grid-cols-12 lg:gap-4 ${
                    idx % 2 === 0 ? 'bg-[var(--lg-row-even)]' : 'bg-[var(--lg-row-odd)]'
                  }`}
                >
                  {/* Column 1: Company Identity & Origin */}
                  <div className="flex min-w-0 items-center gap-3 lg:col-span-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-indigo-500 to-emerald-500 text-[11px] font-bold text-white shadow-xs">
                      {getInitials(company.companyName)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="truncate text-xs font-semibold text-[var(--lg-text-primary)] sm:text-sm">
                          {company.companyName}
                        </h2>
                        {company.verified && (
                          <BadgeCheck
                            className="h-3.5 w-3.5 shrink-0 text-[var(--lg-status-success)]"
                            aria-label="Verified partner"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--lg-text-secondary)]">
                        <span
                          data-company-id-badge={company.companyId}
                          className="font-mono text-[10px] text-[var(--lg-text-muted)]"
                        >
                          {company.companyId}
                        </span>
                        <span className="text-[var(--lg-text-muted)]">•</span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0 text-cyan-500" aria-hidden="true" />
                          <span className="truncate">{company.location}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Unlocked Direct Contact */}
                  <div
                    data-unlocked-contacts-box={company.companyId}
                    className="min-w-0 space-y-1 text-xs lg:col-span-3"
                  >
                    {company.contactPerson && (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <User className="h-3 w-3 shrink-0 text-fuchsia-500" aria-hidden="true" />
                        <span className="truncate font-medium text-[var(--lg-text-primary)]">
                          {company.contactPerson}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--lg-text-secondary)]">
                      {company.contactEmail && (
                        <a
                          href={`mailto:${company.contactEmail}`}
                          className="inline-flex min-w-0 items-center gap-1 hover:text-[var(--lg-accent-primary)]"
                        >
                          <Mail className="h-3 w-3 shrink-0 text-sky-500" aria-hidden="true" />
                          <span className="truncate">{company.contactEmail}</span>
                        </a>
                      )}
                      {company.contactPhone && (
                        <a
                          href={`tel:${company.contactPhone.replace(/\s+/g, '')}`}
                          className="lg-tabular inline-flex items-center gap-1 font-mono hover:text-[var(--lg-accent-primary)]"
                        >
                          <Phone className="h-3 w-3 shrink-0 text-emerald-500" aria-hidden="true" />
                          <span>{company.contactPhone}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Column 3: Categories & Standards */}
                  <div className="flex flex-wrap items-center gap-1.5 lg:col-span-3">
                    {company.categories.map((cat) => (
                      <GlassBadge key={`${company.companyId}-${cat}`} tone="buyer">
                        {cat}
                      </GlassBadge>
                    ))}
                    {company.regulatoryTags.slice(0, 2).map((tag) => (
                      <GlassBadge key={`${company.companyId}-tag-${tag}`} tone="neutral">
                        {tag}
                      </GlassBadge>
                    ))}
                    {company.incoterms.slice(0, 1).map((term) => (
                      <GlassBadge
                        key={`${company.companyId}-inc-${term}`}
                        tone="primary"
                        className="font-mono"
                      >
                        {term}
                      </GlassBadge>
                    ))}
                  </div>

                  {/* Column 4: Exports & View Profile Action */}
                  <div className="flex flex-wrap items-center gap-1.5 lg:col-span-2 lg:justify-end">
                    <button
                      type="button"
                      data-quick-export-xlsx={company.companyId}
                      onClick={() => downloadCompanyExcel(company)}
                      title={`Download ${company.companyName} Excel (.xlsx)`}
                      aria-label={`Download ${company.companyName} Excel`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--lg-radius-sm)] border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-quick-export-pdf={company.companyId}
                      onClick={() => downloadCompanyPdf(company)}
                      title={`Download ${company.companyName} PDF (.pdf)`}
                      aria-label={`Download ${company.companyName} PDF`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--lg-radius-sm)] border border-rose-500/30 bg-rose-500/10 text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <GlassButton
                      size="sm"
                      variant="primary"
                      data-open-company-profile={company.companyId}
                      onClick={() =>
                        onNavigate(`/companies/${encodeURIComponent(company.companyId)}`)
                      }
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <span>View</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </GlassButton>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>
    </WorkspaceShell>
  );
}
