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
import { LeadDetailModal } from '@/features/leads/LeadDetailModal';
import { favoritesGateway, normalizeFavoriteCategory } from '@/shared/api/favoritesGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { inquiriesGateway } from '@/shared/api/inquiriesGateway';
import { leadsGateway } from '@/shared/api/leadsGateway';
import { createBottomNotice, type BottomNoticeState } from '@/shared/components/bottomNotice';
import { BottomToastBanner } from '@/shared/components/BottomToastBanner';
import { ConnectActionWithTooltip } from '@/shared/components/ConnectActionWithTooltip';
import { FavoriteToggleButton } from '@/shared/components/FavoriteToggleButton';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { PublicHeader } from '@/shared/components/PublicHeader';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { PRODUCT_CATEGORIES } from '@/shared/contracts/catalog';
import { APP_CONFIG } from '@/shared/contracts/common';
import type { LeadKind, TradeLeadItem } from '@/shared/contracts/leads';
import { cn } from '@/shared/utils/cn';

interface LeadsPageProps {
  onNavigate: (to: string) => void;
}

const SENT_LEADS_STORAGE_KEY = 'sofons_connected_leads_v1';

function readStoredSentLeads(): string[] {
  try {
    const raw = window.localStorage.getItem(SENT_LEADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function LeadsPage({ onNavigate }: LeadsPageProps) {
  const { isAuthenticated, user, refreshUser } = useAuth();
  const [leads, setLeads] = useState<TradeLeadItem[]>([]);
  const [filterKind, setFilterKind] = useState<LeadKind>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [selectedLead, setSelectedLead] = useState<TradeLeadItem | null>(null);
  const [confirmConnectLeadId, setConfirmConnectLeadId] = useState<string | null>(null);
  const [sendingLeadId, setSendingLeadId] = useState<string | null>(null);
  const [sentLeadIds, setSentLeadIds] = useState<Set<string>>(() => new Set(readStoredSentLeads()));
  const [favoriteLeadIds, setFavoriteLeadIds] = useState<Set<string>>(() => new Set());
  const [favoriteBusyId, setFavoriteBusyId] = useState<string | null>(null);
  const [bottomNotice, setBottomNotice] = useState<BottomNoticeState | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    leadsGateway
      .listLeads({ kind: 'ALL', category: 'ALL', q: '' }, isAuthenticated)
      .then((rows) => {
        if (!active) return;
        setLeads(rows);
        const alreadySent = rows.filter((r) => r.alreadyConnected).map((r) => r.id);
        if (alreadySent.length > 0) {
          setSentLeadIds((prev) => new Set([...prev, ...alreadySent]));
        }
      })
      .catch(() => {
        // Keep current list on transient error
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    favoritesGateway
      .listFavorites()
      .then((rows) => {
        if (!active) return;
        setFavoriteLeadIds(
          new Set(rows.filter((r) => r.sourceType === 'LEAD_DIRECTORY').map((r) => r.itemId)),
        );
      })
      .catch(() => {
        // Non-blocking sync
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const activeFavoriteLeadIds = useMemo(
    () => (isAuthenticated ? favoriteLeadIds : new Set<string>()),
    [isAuthenticated, favoriteLeadIds],
  );

  const handleToggleFavorite = async (lead: TradeLeadItem) => {
    if (!isAuthenticated) {
      onNavigate('/login');
      return;
    }
    if (favoriteBusyId === lead.id) {
      return;
    }
    setFavoriteBusyId(lead.id);
    const currentlyFavorite = activeFavoriteLeadIds.has(lead.id);
    try {
      if (currentlyFavorite) {
        await favoritesGateway.removeFavorite(lead.id);
        if (!mountedRef.current) return;
        setFavoriteLeadIds((prev) => {
          const next = new Set(prev);
          next.delete(lead.id);
          return next;
        });
        setBottomNotice(
          createBottomNotice({
            tone: 'info',
            title: 'Removed from Favorites',
            message: `${lead.title} was removed from your saved favorites.`,
          }),
        );
      } else {
        await favoritesGateway.addFavorite({
          sourceType: 'LEAD_DIRECTORY',
          itemId: lead.id,
          itemKind: lead.kind,
          title: lead.title,
          category: normalizeFavoriteCategory(lead.category),
          casNumber: lead.casNumber,
          gradeOrFiling: lead.gradeOrFiling,
          quantityLabel: lead.quantityLabel,
          location: lead.location,
          incoterms: lead.incoterms,
          timeline: lead.timeline,
          verified: lead.verified,
          summary: lead.summary,
          highlights: lead.highlights,
          partnerUserId: lead.partnerUserId,
          partnerCompanyId: lead.partnerCompanyId,
          partnerCompany: lead.partnerCompany,
          partnerContact: lead.partnerContact,
        });
        if (!mountedRef.current) return;
        setFavoriteLeadIds((prev) => {
          const next = new Set(prev);
          next.add(lead.id);
          return next;
        });
        setBottomNotice(
          createBottomNotice({
            tone: 'success',
            title: 'Added to Favorites',
            message: `${lead.title} saved to your Favorites list.`,
            actionLabel: 'View Favorites',
            actionRoute: '/favorites',
          }),
        );
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setBottomNotice(
        createBottomNotice({
          tone: 'info',
          title: 'Unable to update Favorites',
          message: error instanceof Error ? error.message : 'Please try again shortly.',
        }),
      );
    } finally {
      if (mountedRef.current) {
        setFavoriteBusyId(null);
      }
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    inquiriesGateway
      .listInquiries()
      .then((rows) => {
        if (!active) return;
        const linkedIds = rows
          .map((row) => row.sourceLeadId)
          .filter((id): id is string => Boolean(id));
        if (linkedIds.length > 0) {
          setSentLeadIds((prev) => new Set([...prev, ...linkedIds]));
        }
      })
      .catch(() => {
        // Non-blocking sync
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleRequestConnect = (lead: TradeLeadItem) => {
    if (!isAuthenticated) {
      onNavigate('/login');
      return;
    }
    if (sentLeadIds.has(lead.id) || sendingLeadId === lead.id) {
      return;
    }
    setConfirmConnectLeadId((prev) => (prev === lead.id ? null : lead.id));
  };

  const handleCancelConnect = (lead: TradeLeadItem) => {
    setConfirmConnectLeadId(null);
    setBottomNotice(
      createBottomNotice({
        tone: 'info',
        title: 'Connection cancelled',
        message: `You chose not to contact ${lead.partnerCompany}. No inquiry was sent.`,
      }),
    );
  };

  const handleConfirmConnect = async (targetLead: TradeLeadItem) => {
    setConfirmConnectLeadId(null);
    setSendingLeadId(targetLead.id);

    const minAnimDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 450);
    });

    try {
      await Promise.all([
        inquiriesGateway.createInquiry({
          leadId: targetLead.id,
          sourceType: 'LEAD_DIRECTORY',
          subject: targetLead.title,
          casNumber: targetLead.casNumber,
          category: targetLead.category,
          counterpartyUserId: targetLead.partnerUserId,
          counterpartyCompanyId: targetLead.partnerCompanyId,
          counterpartyCompany: targetLead.partnerCompany,
          counterpartyContact: targetLead.partnerContact,
          counterpartyLocation: targetLead.location,
          counterpartyVerified: targetLead.verified,
          quantityLabel: targetLead.quantityLabel,
          incoterms: targetLead.incoterms,
          initialMessage: `Connected via Sofons Trade Leads for ${targetLead.title} (${targetLead.quantityLabel}, ${targetLead.incoterms}, ${targetLead.timeline}).`,
        }),
        minAnimDelay,
      ]);

      if (!mountedRef.current) return;
      setSendingLeadId(null);
      void refreshUser();
      setSentLeadIds((prev) => {
        const next = new Set(prev);
        next.add(targetLead.id);
        try {
          window.localStorage.setItem(SENT_LEADS_STORAGE_KEY, JSON.stringify(Array.from(next)));
        } catch {
          // Ignore storage restrictions
        }
        return next;
      });
      setBottomNotice(
        createBottomNotice({
          tone: 'success',
          title: `${targetLead.partnerCompany} contacted successfully`,
          message: 'Now you can check the details in Inquiry.',
          actionLabel: 'Go to Inquiry',
          actionRoute: '/inquiries',
        }),
      );
    } catch (err) {
      if (!mountedRef.current) return;
      setSendingLeadId(null);
      if (err instanceof ApiRequestError && err.code === 'QUOTA_EXCEEDED') {
        setSelectedLead(null);
        setUpgradeModalOpen(true);
      } else {
        setBottomNotice(
          createBottomNotice({
            tone: 'info',
            title: 'Unable to contact company',
            message: err instanceof Error ? err.message : 'Please try again shortly.',
          }),
        );
      }
    }
  };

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

  const visibleLeads = useMemo(() => {
    if (!isAuthenticated || !user?.companyId) {
      return leads;
    }
    return leads.filter((item) => item.partnerCompanyId !== user.companyId);
  }, [leads, isAuthenticated, user]);

  const counts = useMemo(
    () => ({
      all: visibleLeads.length,
      needs: visibleLeads.filter((l) => l.kind === 'BUYER_NEED').length,
      offers: visibleLeads.filter((l) => l.kind === 'SUPPLIER_OFFER').length,
    }),
    [visibleLeads],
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
    return visibleLeads.filter((item) => {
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
  }, [visibleLeads, effectiveQuery, hasSearchQuery, filterKind, categoryFilter]);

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
                  className={cn(
                    'group flex flex-col justify-between p-5',
                    confirmConnectLeadId === lead.id && 'relative z-20',
                  )}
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
                        <FavoriteToggleButton
                          isFavorite={activeFavoriteLeadIds.has(lead.id)}
                          busy={favoriteBusyId === lead.id}
                          size="sm"
                          onToggle={() => void handleToggleFavorite(lead)}
                        />
                        <GlassButton
                          size="sm"
                          variant="glass"
                          onClick={() => setSelectedLead(lead)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Details</span>
                        </GlassButton>
                        <ConnectActionWithTooltip
                          state={
                            isAuthenticated && sentLeadIds.has(lead.id)
                              ? 'sent'
                              : sendingLeadId === lead.id
                                ? 'sending'
                                : 'connect'
                          }
                          confirmOpen={confirmConnectLeadId === lead.id}
                          confirmTitle="Are you sure you want to contact this company?"
                          confirmDetail={`${lead.partnerCompany} (${lead.location})`}
                          align="right"
                          buttonSize="sm"
                          onTrigger={() => handleRequestConnect(lead)}
                          onConfirmYes={() => void handleConfirmConnect(lead)}
                          onConfirmNo={() => handleCancelConnect(lead)}
                        />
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

  const modal = (
    <>
      {selectedLead && (
        <LeadDetailModal
          lead={selectedLead}
          isAuthenticated={isAuthenticated}
          isSent={isAuthenticated && sentLeadIds.has(selectedLead.id)}
          isSending={sendingLeadId === selectedLead.id}
          isFavorite={activeFavoriteLeadIds.has(selectedLead.id)}
          isFavoriteBusy={favoriteBusyId === selectedLead.id}
          onClose={() => setSelectedLead(null)}
          onRequireAuth={() => onNavigate('/login')}
          onConfirmConnect={handleConfirmConnect}
          onCancelConnect={handleCancelConnect}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      <BottomToastBanner
        notice={bottomNotice}
        onDismiss={() => setBottomNotice(null)}
        onNavigate={onNavigate}
      />

      <UpgradeSubscriptionModal
        open={upgradeModalOpen}
        exhaustedQuota="COMPANY_CONTACT"
        onClose={() => setUpgradeModalOpen(false)}
        onNavigate={onNavigate}
      />
    </>
  );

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
