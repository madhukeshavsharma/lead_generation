import {
  CheckCircle2,
  Eye,
  Layers,
  Loader2,
  MapPin,
  MessageSquareText,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import matchingNetworkImg from '@/assets/matching-network.jpg';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { MatchDetailModal } from '@/features/matches/MatchDetailModal';
import { inquiriesGateway } from '@/shared/api/inquiriesGateway';
import { matchesGateway } from '@/shared/api/matchesGateway';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { WorkspaceStatsBanner } from '@/shared/components/WorkspaceStatsBanner';
import type {
  MatchDirection,
  MatchStatus,
  TradeMatch,
} from '@/shared/contracts/matches';
import { cn } from '@/shared/utils/cn';

interface SmartMatchesPageProps {
  onNavigate: (to: string) => void;
}

const statusMeta: Record<MatchStatus, { label: string; dotClass: string }> = {
  NEW: { label: 'New', dotClass: 'bg-[var(--lg-accent-primary)]' },
  VIEWED: { label: 'Viewed', dotClass: 'bg-[var(--lg-text-muted)]' },
  CONTACTED: { label: 'Contacted', dotClass: 'bg-[var(--lg-status-success)]' },
  DISMISSED: { label: 'Dismissed', dotClass: 'bg-[var(--lg-status-danger)]' },
};

export function SmartMatchesPage({ onNavigate }: SmartMatchesPageProps) {
  const [matches, setMatches] = useState<TradeMatch[]>([]);
  const [loading, setLoading] = useState(true);

  const [directionFilter, setDirectionFilter] = useState<'ALL' | MatchDirection>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MatchStatus>('ALL');
  const [minScore, setMinScore] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedMatch, setSelectedMatch] = useState<TradeMatch | null>(null);
  const [confirmConnectMatch, setConfirmConnectMatch] = useState<TradeMatch | null>(null);
  const [sendingMatchId, setSendingMatchId] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!confirmConnectMatch) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setConfirmConnectMatch(null);
    };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [confirmConnectMatch]);

  useEffect(() => {
    let active = true;
    matchesGateway
      .listMatches()
      .then((items) => {
        if (active) {
          setMatches(items);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((item) => {
      const matchesDirection = directionFilter === 'ALL' || item.direction === directionFilter;
      const matchesStatus =
        statusFilter === 'ALL' ? item.status !== 'DISMISSED' : item.status === statusFilter;
      const matchesScore = item.overallScore >= minScore;
      const matchesQuery =
        q.length === 0 ||
        item.counterpartyCompany.toLowerCase().includes(q) ||
        item.requirementTitle.toLowerCase().includes(q) ||
        item.productTitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesDirection && matchesStatus && matchesScore && matchesQuery;
    });
  }, [matches, directionFilter, statusFilter, minScore, searchQuery]);

  const kpis = useMemo(() => {
    const active = matches.filter((m) => m.status !== 'DISMISSED');
    const total = active.length;
    const highFit = active.filter((m) => m.overallScore >= 90).length;
    const newlyFound = active.filter((m) => m.status === 'NEW').length;
    const contacted = active.filter((m) => m.status === 'CONTACTED').length;
    const forBuyer = active.filter((m) => m.direction === 'FOR_BUYER').length;
    const forSupplier = active.filter((m) => m.direction === 'FOR_SUPPLIER').length;
    const avgScore =
      total > 0 ? Math.round(active.reduce((sum, m) => sum + m.overallScore, 0) / total) : 0;
    const pct = (part: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

    return {
      total,
      highFit,
      newlyFound,
      contacted,
      forBuyer,
      forSupplier,
      avgScore,
      highFitPct: pct(highFit),
      newPct: pct(newlyFound),
      contactedPct: pct(contacted),
    };
  }, [matches]);

  const handleStatusChange = async (id: string, status: MatchStatus) => {
    const updated = await matchesGateway.updateMatchStatus(id, status);
    setMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    setSelectedMatch((prev) => (prev && prev.id === updated.id ? updated : prev));
  };

  const handleInspect = async (match: TradeMatch) => {
    setSelectedMatch(match);
    if (match.status === 'NEW') {
      await handleStatusChange(match.id, 'VIEWED');
    }
  };

  const handleRequestConnect = (match: TradeMatch) => {
    if (match.status === 'CONTACTED' || sendingMatchId === match.id) {
      return;
    }
    setConfirmConnectMatch(match);
  };

  const handleConfirmConnect = async () => {
    if (!confirmConnectMatch) return;
    const target = confirmConnectMatch;
    setConfirmConnectMatch(null);
    setSendingMatchId(target.id);

    const subject =
      target.direction === 'FOR_BUYER' ? target.productTitle : target.requirementTitle;
    const minAnimDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 450);
    });

    try {
      await Promise.all([
        inquiriesGateway.createInquiry({
          leadId: target.id,
          sourceType: 'SMART_MATCH',
          subject,
          casNumber: '',
          category: target.category,
          counterpartyUserId: target.counterpartyUserId,
          counterpartyCompanyId: target.counterpartyCompanyId,
          counterpartyCompany: target.counterpartyCompany,
          counterpartyContact: `${target.counterpartyCompany.split(' ')[0]} Trade Desk`,
          counterpartyLocation: target.counterpartyLocation,
          counterpartyVerified: target.counterpartyVerified,
          quantityLabel: `${target.requiredQty.toLocaleString()} ${target.unit}`,
          incoterms: target.direction === 'FOR_BUYER' ? 'CIF' : 'FOB',
          initialMessage: `Connected via Smart Match (${target.overallScore}% fit) for ${subject} (${target.requiredQty.toLocaleString()} ${target.unit}).`,
        }),
        handleStatusChange(target.id, 'CONTACTED'),
        minAnimDelay,
      ]);
    } finally {
      if (mountedRef.current) {
        setSendingMatchId(null);
      }
    }
  };

  return (
    <WorkspaceShell
      activeNav="matches"
      title="Smart Matches"
      subtitle="Automated compatibility engine matching Chemical, API & Pharma supply and demand"
      onNavigate={onNavigate}
    >
      <div className="space-y-4">
        <WorkspaceStatsBanner
          ariaLabel="Smart Matches Overview Banner"
          imageSrc={matchingNetworkImg}
          imageAlt="Automated Chemical, API and Pharma supply-demand matching network"
          badgeIcon={<Sparkles className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />}
          badgeText="Smart Match Engine"
          titlePrefix="Precision Matching for"
          titleAccent="Chemical, API & Pharma"
          subtitle="Weighted compatibility across CAS & pharmacopeia specs, batch MOQ tiers, and compliant dispatch timelines."
          summaryPillLabel="Avg Compatibility"
          summaryPillValue={`${kpis.avgScore}%`}
          metrics={[
            {
              label: 'Active Matches',
              value: kpis.total,
              subtext: `${kpis.forBuyer} Buy Needs · ${kpis.forSupplier} Products`,
              icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-blue-500/20 text-blue-300',
              valueClass: 'text-white',
              barClass: 'bg-blue-400',
              barPct: kpis.total > 0 ? 100 : 0,
            },
            {
              label: 'High-Fit (≥90%)',
              value: kpis.highFit,
              subtext: `${kpis.highFitPct}% of active pipeline`,
              icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-cyan-500/20 text-cyan-300',
              valueClass: 'text-cyan-300',
              barClass: 'bg-gradient-to-r from-cyan-400 to-blue-400',
              barPct: kpis.highFitPct,
            },
            {
              label: 'New Unreviewed',
              value: kpis.newlyFound,
              subtext: kpis.newlyFound > 0 ? 'Awaiting inspection' : 'All matches reviewed',
              icon: <Eye className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-amber-500/20 text-amber-300',
              valueClass: 'text-amber-200',
              barClass: 'bg-amber-400',
              barPct: kpis.newPct,
            },
            {
              label: 'Contacted',
              value: kpis.contacted,
              subtext: `${kpis.contactedPct}% outreach rate`,
              icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-emerald-500/20 text-emerald-300',
              valueClass: 'text-emerald-300',
              barClass: 'bg-emerald-400',
              barPct: kpis.contactedPct,
            },
          ]}
        />

        {/* Filter & Search Toolbar Outside Banner */}
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter matches by trade direction"
                className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
              >
                {(
                  [
                    { id: 'ALL', label: 'All Matches' },
                    { id: 'FOR_BUYER', label: 'For My Buy Needs' },
                    { id: 'FOR_SUPPLIER', label: 'For My Products' },
                  ] as const
                ).map((tab) => {
                  const active = directionFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDirectionFilter(tab.id)}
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
                aria-label="Filter by match status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | MatchStatus)}
                className="lg-glass-input h-9 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                <option value="ALL">Active Statuses</option>
                <option value="NEW">New</option>
                <option value="VIEWED">Viewed</option>
                <option value="CONTACTED">Contacted</option>
                <option value="DISMISSED">Dismissed</option>
              </select>

              <select
                aria-label="Minimum compatibility score"
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="lg-glass-input h-9 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                <option value={0}>All Scores</option>
                <option value={80}>80%+ Fit</option>
                <option value={90}>90%+ High Fit</option>
              </select>
            </div>

            <div className="relative flex w-full items-center lg:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                placeholder="Search partner, API, chemical, RFQ..."
                aria-label="Search matches"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="lg-glass-input h-9 w-full pr-8 pl-8.5 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              />
              {searchQuery.trim().length > 0 && (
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

        {/* Match Feed */}
        {loading ? (
          <GlassCard className="p-8 text-center text-sm text-[var(--lg-text-secondary)]">
            Computing smart trade matches...
          </GlassCard>
        ) : filteredMatches.length === 0 ? (
          <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
            <Sparkles className="h-10 w-10 text-[var(--lg-text-muted)]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[var(--lg-text-primary)]">
              No matches under these filters
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--lg-text-secondary)]">
              Try lowering the minimum score or register additional products and buying needs to
              generate fresh matches.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <GlassButton size="sm" variant="glass" onClick={() => onNavigate('/catalog')}>
                Open Supplier Catalog
              </GlassButton>
              <GlassButton size="sm" variant="primary" onClick={() => onNavigate('/buyer-catalog')}>
                Open Buyer Catalog
              </GlassButton>
            </div>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredMatches.map((match) => {
              const isForBuyer = match.direction === 'FOR_BUYER';
              const status = statusMeta[match.status];
              return (
                <GlassCard
                  key={match.id}
                  interactive
                  className="group flex flex-col justify-between p-5"
                >
                  <div className="cursor-pointer" onClick={() => void handleInspect(match)}>
                    {/* Executive Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={cn(
                              'font-medium',
                              isForBuyer
                                ? 'text-[var(--lg-accent-buyer)]'
                                : 'text-[var(--lg-accent-supplier)]',
                            )}
                          >
                            {isForBuyer ? 'For Your Buy Need' : 'For Your Product'}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--lg-text-secondary)]">
                            <span
                              className={cn('h-1.5 w-1.5 rounded-full', status.dotClass)}
                              aria-hidden="true"
                            />
                            <span>{status.label}</span>
                          </span>
                        </div>
                        <h2 className="truncate pt-0.5 text-[15px] font-semibold tracking-tight text-[var(--lg-text-primary)] transition-colors group-hover:text-[var(--lg-accent-primary)]">
                          {match.counterpartyCompany}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--lg-text-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" aria-hidden="true" />
                            <span>{match.counterpartyLocation}</span>
                          </span>
                          {match.counterpartyVerified && (
                            <span className="inline-flex items-center gap-1 text-[var(--lg-status-success)]">
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="lg-tabular shrink-0 rounded-full border border-[var(--lg-accent-primary)]/25 bg-[var(--lg-accent-primary-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--lg-accent-primary)]">
                        {match.overallScore}% Fit
                      </span>
                    </div>

                    {/* Unified Need <-> Product Pairing */}
                    <div className="mt-4 grid grid-cols-1 divide-y divide-[var(--lg-border-subtle)] rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/55 text-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                      <div className="p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--lg-text-muted)]">
                          <ShoppingBag
                            className="h-3 w-3 text-[var(--lg-accent-buyer)]"
                            aria-hidden="true"
                          />
                          <span>Need · {match.requirementRef}</span>
                        </p>
                        <p className="mt-1 line-clamp-1 font-medium text-[var(--lg-text-primary)]">
                          {match.requirementTitle}
                        </p>
                        <p className="lg-tabular mt-1 font-mono text-[11px] text-[var(--lg-text-secondary)]">
                          {match.requiredQty.toLocaleString()} {match.unit} · {match.currency}{' '}
                          {match.targetUnitPrice}
                        </p>
                      </div>

                      <div className="p-3">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--lg-text-muted)]">
                          <PackageCheck
                            className="h-3 w-3 text-[var(--lg-accent-supplier)]"
                            aria-hidden="true"
                          />
                          <span>Product · {match.productSku}</span>
                        </p>
                        <p className="mt-1 line-clamp-1 font-medium text-[var(--lg-text-primary)]">
                          {match.productTitle}
                        </p>
                        <p className="lg-tabular mt-1 font-mono text-[11px] text-[var(--lg-text-secondary)]">
                          MOQ {match.productMoq.toLocaleString()} · {match.currency}{' '}
                          {match.productMinPrice}–{match.productMaxPrice}
                        </p>
                      </div>
                    </div>

                    {/* Sleek Compatibility Summary */}
                    <div className="mt-3.5 space-y-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lg-surface-input)]">
                        <div
                          className="lg-progress-fill h-full rounded-full bg-gradient-to-r from-[var(--lg-accent-primary)] to-[var(--lg-accent-buyer)]"
                          style={{ width: `${match.overallScore}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--lg-text-muted)]">
                        {match.factors.map((factor) => (
                          <span key={factor.label} className="lg-tabular">
                            {factor.label.split(' ')[0]}{' '}
                            <span className="font-mono font-semibold text-[var(--lg-text-secondary)]">
                              {factor.score}%
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                    <div className="flex items-center gap-2">
                      <GlassButton
                        size="sm"
                        variant="glass"
                        onClick={() => void handleInspect(match)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </GlassButton>
                      {match.status === 'CONTACTED' ? (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          data-match-connect-state="sent"
                          className="lg-connect-sent inline-flex h-8 cursor-not-allowed items-center justify-center gap-1.5 rounded-[var(--lg-radius-sm)] px-2.5 text-xs font-semibold"
                        >
                          <CheckCircle2 className="lg-tick-pop h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sent</span>
                        </button>
                      ) : sendingMatchId === match.id ? (
                        <GlassButton
                          size="sm"
                          variant="primary"
                          disabled
                          aria-disabled="true"
                          data-match-connect-state="sending"
                          className="cursor-wait!"
                        >
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>Sending...</span>
                        </GlassButton>
                      ) : (
                        <GlassButton
                          size="sm"
                          variant="primary"
                          data-match-connect-state="connect"
                          onClick={() => handleRequestConnect(match)}
                        >
                          <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Connect</span>
                        </GlassButton>
                      )}
                    </div>

                    <GlassButton
                      size="sm"
                      variant="ghost"
                      aria-label={
                        match.status === 'DISMISSED' ? 'Restore match' : 'Dismiss match'
                      }
                      onClick={() =>
                        void handleStatusChange(
                          match.id,
                          match.status === 'DISMISSED' ? 'NEW' : 'DISMISSED',
                        )
                      }
                    >
                      <XCircle
                        className="h-3.5 w-3.5 text-[var(--lg-text-muted)] hover:text-[var(--lg-status-danger)]"
                        aria-hidden="true"
                      />
                    </GlassButton>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

      {selectedMatch && (
        <MatchDetailModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onStatusChange={handleStatusChange}
          onRequestConnect={handleRequestConnect}
        />
      )}

      {confirmConnectMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="match-connect-confirm-title"
          onClick={() => setConfirmConnectMatch(null)}
        >
          <div
            className="lg-glass-elevated lg-animate-fade-up w-full max-w-md space-y-4 p-5 shadow-[var(--lg-shadow-xl)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2
                  id="match-connect-confirm-title"
                  className="text-base font-semibold text-[var(--lg-text-primary)]"
                >
                  Are you sure you want to connect?
                </h2>
                <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                  Sending a connection request to{' '}
                  <strong className="font-semibold text-[var(--lg-text-primary)]">
                    {confirmConnectMatch.counterpartyCompany}
                  </strong>{' '}
                  ({confirmConnectMatch.overallScore}% compatibility match).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmConnectMatch(null)}
                aria-label="Cancel connection confirmation"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <GlassButton
                size="sm"
                variant="glass"
                onClick={() => setConfirmConnectMatch(null)}
              >
                Cancel
              </GlassButton>
              <GlassButton
                size="sm"
                variant="primary"
                className="lg-glass-shine"
                onClick={() => void handleConfirmConnect()}
              >
                Yes, Connect
              </GlassButton>
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
