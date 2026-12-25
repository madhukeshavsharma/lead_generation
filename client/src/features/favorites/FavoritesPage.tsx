import {
  Heart,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import globalTradeBannerImg from '@/assets/global-trade-banner.jpg';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useAuth } from '@/features/auth/useAuth';
import { favoritesGateway } from '@/shared/api/favoritesGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { inquiriesGateway } from '@/shared/api/inquiriesGateway';
import { createBottomNotice, type BottomNoticeState } from '@/shared/components/bottomNotice';
import { BottomToastBanner } from '@/shared/components/BottomToastBanner';
import { ConfirmDeleteTooltipButton } from '@/shared/components/ConfirmDeleteTooltipButton';
import { ConnectActionWithTooltip } from '@/shared/components/ConnectActionWithTooltip';
import { QuotaBadgePill } from '@/shared/components/QuotaBadgePill';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { PRODUCT_CATEGORIES } from '@/shared/contracts/catalog';
import type { FavoriteLeadItem, FavoriteSourceType } from '@/shared/contracts/favorites';
import { cn } from '@/shared/utils/cn';

interface FavoritesPageProps {
  onNavigate: (to: string) => void;
}

export function FavoritesPage({ onNavigate }: FavoritesPageProps) {
  const { user, refreshUser } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteLeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<'ALL' | FavoriteSourceType>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmConnectId, setConfirmConnectId] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [connectedIds, setConnectedIds] = useState<Set<string>>(new Set());
  const [bottomNotice, setBottomNotice] = useState<BottomNoticeState | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    favoritesGateway
      .listFavorites()
      .then((rows) => {
        if (!active) return;
        setFavorites(rows);
        setConnectedIds(
          new Set(rows.filter((item) => item.alreadyConnected).map((item) => item.itemId)),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return favorites.filter((item) => {
      if (sourceFilter !== 'ALL' && item.sourceType !== sourceFilter) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.casNumber} ${item.gradeOrFiling} ${item.location} ${item.summary}`
        .toLowerCase()
        .includes(q);
    });
  }, [favorites, sourceFilter, categoryFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: favorites.length,
      leads: favorites.filter((f) => f.sourceType === 'LEAD_DIRECTORY').length,
      matches: favorites.filter((f) => f.sourceType === 'SMART_MATCH').length,
    }),
    [favorites],
  );

  const handleRemoveFavorite = async (fav: FavoriteLeadItem) => {
    await favoritesGateway.removeFavorite(fav.id);
    if (!mountedRef.current) return;
    setFavorites((prev) => prev.filter((item) => item.id !== fav.id));
    setBottomNotice(
      createBottomNotice({
        tone: 'info',
        title: 'Removed from Favorites',
        message: `"${fav.title}" was removed from your Favorites list.`,
      }),
    );
  };

  const handleConfirmConnect = async (fav: FavoriteLeadItem) => {
    setConfirmConnectId(null);
    setSendingId(fav.id);

    const minDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 450);
    });

    try {
      await Promise.all([
        inquiriesGateway.createInquiry({
          leadId: fav.itemId,
          sourceType: fav.sourceType,
          subject: fav.title,
          casNumber: fav.casNumber,
          category: fav.category,
          counterpartyUserId: fav.partnerUserId,
          counterpartyCompanyId: fav.partnerCompanyId,
          counterpartyCompany: fav.partnerCompany,
          counterpartyContact: fav.partnerContact,
          counterpartyLocation: fav.location,
          counterpartyVerified: fav.verified,
          quantityLabel: fav.quantityLabel || 'Standard Batch',
          incoterms: fav.incoterms || 'CIF',
          initialMessage: `Connected from Favorites for ${fav.title} (${fav.quantityLabel || 'Standard Batch'}, ${fav.incoterms || 'CIF'}).`,
        }),
        minDelay,
      ]);
      if (!mountedRef.current) return;
      setConnectedIds((prev) => new Set([...prev, fav.itemId]));
      void refreshUser();
      setBottomNotice(
        createBottomNotice({
          tone: 'success',
          title: `${fav.partnerCompany} contacted successfully`,
          message: 'Now you can check the details in Inquiry.',
          actionLabel: 'Go to Inquiry',
          actionRoute: '/inquiries',
        }),
      );
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'QUOTA_EXCEEDED') {
        setUpgradeModalOpen(true);
      } else {
        setBottomNotice(
          createBottomNotice({
            tone: 'info',
            title: 'Unable to contact company',
            message: err instanceof Error ? err.message : 'Please try again.',
          }),
        );
      }
    } finally {
      if (mountedRef.current) {
        setSendingId(null);
      }
    }
  };

  const handleCancelConnect = (fav: FavoriteLeadItem) => {
    setConfirmConnectId(null);
    setBottomNotice(
      createBottomNotice({
        tone: 'info',
        title: 'Connection cancelled',
        message: `You chose not to contact ${fav.partnerCompany}. No inquiry was sent.`,
      }),
    );
  };

  const contactQuota = user?.subscription?.companyContacts;

  return (
    <WorkspaceShell
      activeNav="favorites"
      title="Saved Favorites"
      subtitle="Shortlisted Trade Leads and Smart Matches ready for outreach"
      onNavigate={onNavigate}
      headerActions={
        contactQuota ? (
          <QuotaBadgePill
            label="Company Contacts"
            remaining={contactQuota.remaining}
            limit={contactQuota.limit}
            onUpgrade={() => setUpgradeModalOpen(true)}
          />
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* Banner */}
        <section
          aria-label="Saved Favorites Banner"
          className="relative overflow-hidden rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)]"
        >
          <img
            src={globalTradeBannerImg}
            alt="Global Chemical, API and Pharma trade shortlist banner"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#060a14]/95 via-[#081022]/85 to-[#081022]/45"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-rose-200 backdrop-blur-md">
                <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" aria-hidden="true" />
                <span>Saved Shortlist</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Favorite Chemical, API &amp; Pharma Opportunities
              </h2>
              <p className="text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                Compare your bookmarked Buyer RFQs, Supplier Offers, and Smart Matches before
                initiating inquiries.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="rounded-[var(--lg-radius-md)] border border-white/20 bg-slate-950/60 px-4 py-2.5 text-center backdrop-blur-md">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">Saved</p>
                <p className="lg-tabular font-mono text-lg font-bold text-white">{counts.all}</p>
              </div>
              <div className="rounded-[var(--lg-radius-md)] border border-white/20 bg-slate-950/60 px-4 py-2.5 text-center backdrop-blur-md">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">Leads</p>
                <p className="lg-tabular font-mono text-lg font-bold text-sky-300">
                  {counts.leads}
                </p>
              </div>
              <div className="rounded-[var(--lg-radius-md)] border border-white/20 bg-slate-950/60 px-4 py-2.5 text-center backdrop-blur-md">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">Matches</p>
                <p className="lg-tabular font-mono text-lg font-bold text-amber-300">
                  {counts.matches}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Filter Toolbar */}
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter favorites by source"
                className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
              >
                {(
                  [
                    { id: 'ALL', label: `All (${counts.all})` },
                    { id: 'LEAD_DIRECTORY', label: `From Leads (${counts.leads})` },
                    { id: 'SMART_MATCH', label: `From Smart Matches (${counts.matches})` },
                  ] as const
                ).map((tab) => {
                  const active = sourceFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSourceFilter(tab.id)}
                      className={cn(
                        'cursor-pointer rounded-[var(--lg-radius-sm)] px-2.5 py-1 text-xs font-medium transition-all',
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
                aria-label="Filter favorites by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="lg-glass-input h-9 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                <option value="ALL">All Categories</option>
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex w-full items-center lg:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Search title, CAS, country..."
                aria-label="Search favorites"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="lg-glass-input h-9 w-full pr-8 pl-8.5 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 cursor-pointer rounded p-0.5 text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Favorites Grid */}
        {loading ? (
          <GlassCard className="p-8 text-center text-sm text-[var(--lg-text-secondary)]">
            Loading your saved favorites...
          </GlassCard>
        ) : filtered.length === 0 ? (
          <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
            <Heart className="h-10 w-10 text-[var(--lg-text-muted)]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[var(--lg-text-primary)]">
              No saved favorites yet
            </h3>
            <p className="mt-1 max-w-md text-xs text-[var(--lg-text-secondary)]">
              Click the heart icon on any Trade Lead or Smart Match to bookmark it here for quick
              comparison and outreach.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <GlassButton size="sm" variant="primary" onClick={() => onNavigate('/leads')}>
                Explore Leads
              </GlassButton>
              <GlassButton size="sm" variant="glass" onClick={() => onNavigate('/matches')}>
                Open Smart Matches
              </GlassButton>
            </div>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((fav) => {
              const isFromMatch = fav.sourceType === 'SMART_MATCH';
              const isBuyerNeed =
                fav.itemKind === 'BUYER_NEED' || fav.itemKind === 'FOR_BUYER';
              const isSent = connectedIds.has(fav.itemId);

              return (
                <GlassCard
                  key={fav.id}
                  interactive
                  className={cn(
                    'flex flex-col justify-between p-5',
                    confirmConnectId === fav.id && 'relative z-20',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <GlassBadge tone={isFromMatch ? 'primary' : isBuyerNeed ? 'buyer' : 'supplier'}>
                          {isFromMatch ? (
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                          ) : isBuyerNeed ? (
                            <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <PackageCheck className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {isFromMatch
                              ? 'Smart Match'
                              : isBuyerNeed
                                ? 'Buyer Need'
                                : 'Supplier Offer'}
                          </span>
                        </GlassBadge>
                        {fav.matchScore !== null && (
                          <span className="lg-tabular rounded-full border border-[var(--lg-accent-primary)]/25 bg-[var(--lg-accent-primary-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--lg-accent-primary)]">
                            {fav.matchScore}% Fit
                          </span>
                        )}
                      </div>

                      {fav.casNumber && (
                        <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                          CAS {fav.casNumber}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 line-clamp-1 text-[15px] font-semibold tracking-tight text-[var(--lg-text-primary)]">
                      {fav.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[var(--lg-text-muted)]">
                      {fav.category}
                      {fav.gradeOrFiling ? ` · ${fav.gradeOrFiling}` : ''}
                    </p>
                    {fav.summary && (
                      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--lg-text-secondary)]">
                        {fav.summary}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 space-y-3">
                    <div className="grid grid-cols-3 gap-2 rounded-[var(--lg-radius-md)] bg-[var(--lg-surface-input)]/65 px-3 py-2.5 text-xs">
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Volume</p>
                        <p className="lg-tabular mt-0.5 truncate font-mono font-semibold text-[var(--lg-text-primary)]">
                          {fav.quantityLabel || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Timeline</p>
                        <p className="mt-0.5 truncate font-medium text-[var(--lg-text-primary)]">
                          {fav.timeline || '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Terms</p>
                        <p className="mt-0.5 truncate font-mono font-semibold text-[var(--lg-text-primary)]">
                          {fav.incoterms || 'CIF'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                      <span className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--lg-text-muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{fav.location || 'Global Corridor'}</span>
                        {fav.verified && (
                          <ShieldCheck
                            className="h-3.5 w-3.5 shrink-0 text-[var(--lg-status-success)]"
                            aria-hidden="true"
                          />
                        )}
                      </span>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <ConfirmDeleteTooltipButton
                          ariaLabel="Remove from favorites"
                          title="Remove from favorites"
                          confirmTitle="Remove from Favorites?"
                          confirmDetail={fav.title}
                          confirmLabel="Yes, Remove"
                          pendingLabel="Removing..."
                          onConfirm={() => handleRemoveFavorite(fav)}
                        />
                        <ConnectActionWithTooltip
                          state={isSent ? 'sent' : sendingId === fav.id ? 'sending' : 'connect'}
                          confirmOpen={confirmConnectId === fav.id}
                          confirmTitle="Are you sure you want to contact this company?"
                          confirmDetail={`${fav.partnerCompany} (${fav.location})`}
                          align="right"
                          buttonSize="sm"
                          onTrigger={() =>
                            setConfirmConnectId((prev) => (prev === fav.id ? null : fav.id))
                          }
                          onConfirmYes={() => void handleConfirmConnect(fav)}
                          onConfirmNo={() => handleCancelConnect(fav)}
                        />
                      </div>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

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
    </WorkspaceShell>
  );
}
