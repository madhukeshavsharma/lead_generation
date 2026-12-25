import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { InquiryChatPanel } from '@/features/inquiries/InquiryChatPanel';
import { useAuth } from '@/features/auth/useAuth';
import { ApiRequestError } from '@/shared/api/httpClient';
import { inquiriesGateway } from '@/shared/api/inquiriesGateway';
import { QuotaBadgePill } from '@/shared/components/QuotaBadgePill';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import type {
  DealStatus,
  InquiryDecision,
  InquiryReportReason,
  TradeInquiry,
} from '@/shared/contracts/inquiries';
import { cn } from '@/shared/utils/cn';
import { getInquiryPartnerDisplay } from '@/shared/utils/maskIdentity';

interface InquiriesPageProps {
  onNavigate: (to: string) => void;
}

type InquiryFilterTab = 'ALL' | DealStatus;

const PAGE_SIZE = 10;

const DEAL_STATUS_BADGE: Record<
  DealStatus,
  { label: string; tone: 'primary' | 'success' | 'danger' }
> = {
  ACTIVE: { label: 'Active', tone: 'primary' },
  DEAL_CLOSED: { label: 'Deal Closed', tone: 'success' },
  DEAL_DECLINED: { label: 'Deal Declined', tone: 'danger' },
};

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  });
}

export function InquiriesPage({ onNavigate }: InquiriesPageProps) {
  const { user, refreshUser } = useAuth();
  const [inquiries, setInquiries] = useState<TradeInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<InquiryFilterTab>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const loadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    inquiriesGateway
      .listInquiries()
      .then((rows) => {
        if (!active) return;
        setInquiries(rows);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load inquiries.');
        setLoading(false);
      });
    return () => {
      active = false;
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
  }, []);

  const selectedInquiry = useMemo(
    () => inquiries.find((row) => row.id === selectedInquiryId) ?? null,
    [inquiries, selectedInquiryId],
  );

  function syncUpdatedInquiry(updated: TradeInquiry) {
    setInquiries((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
  }

  function handleFilterChange(tab: InquiryFilterTab) {
    setFilterTab(tab);
    setCurrentPage(1);
  }

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setCurrentPage(1);
  }

  function handleOpenThread(inquiry: TradeInquiry) {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
    }
    setSelectedInquiryId(inquiry.id);
    setThreadLoading(true);
    loadTimerRef.current = window.setTimeout(() => {
      loadTimerRef.current = null;
      setThreadLoading(false);
      if (inquiry.hasUnreadReply) {
        void inquiriesGateway.markInquiryRead(inquiry.id).then(syncUpdatedInquiry);
      }
    }, 1000);
  }

  function handleCloseThread() {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
    setThreadLoading(false);
    setSelectedInquiryId(null);
  }

  async function handleReply(inquiryId: string, body: string) {
    const updated = await inquiriesGateway.replyToInquiry(inquiryId, body);
    syncUpdatedInquiry(updated);
  }

  async function handleDealStatusChange(inquiryId: string, dealStatus: DealStatus) {
    const updated = await inquiriesGateway.updateDealStatus(inquiryId, dealStatus);
    syncUpdatedInquiry(updated);
  }

  async function handleDecision(
    inquiryId: string,
    decision: Exclude<InquiryDecision, 'PENDING'>,
  ) {
    const updated = await inquiriesGateway.setResponseDecision(inquiryId, decision);
    syncUpdatedInquiry(updated);
  }

  async function handleToggleBlock(inquiryId: string, blocked: boolean) {
    const updated = await inquiriesGateway.setBlocked(inquiryId, blocked);
    syncUpdatedInquiry(updated);
  }

  async function handleReport(inquiryId: string, reason: InquiryReportReason) {
    const updated = await inquiriesGateway.reportUser(inquiryId, reason);
    syncUpdatedInquiry(updated);
  }

  async function handleUnlockContact(inquiryId: string) {
    try {
      const updated = await inquiriesGateway.unlockContactDetails(inquiryId);
      syncUpdatedInquiry(updated);
      void refreshUser();
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'QUOTA_EXCEEDED') {
        setUpgradeModalOpen(true);
        return;
      }
      throw err;
    }
  }

  const counts = useMemo(() => {
    const total = inquiries.length;
    const active = inquiries.filter((i) => i.dealStatus === 'ACTIVE').length;
    const closed = inquiries.filter((i) => i.dealStatus === 'DEAL_CLOSED').length;
    const declined = inquiries.filter((i) => i.dealStatus === 'DEAL_DECLINED').length;
    return { total, active, closed, declined };
  }, [inquiries]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (filterTab !== 'ALL' && item.dealStatus !== filterTab) return false;
      if (!q) return true;
      const unlockedIdentityMatch =
        item.contactUnlocked &&
        (item.counterpartyCompany.toLowerCase().includes(q) ||
          item.counterpartyContact.toLowerCase().includes(q));
      return (
        item.subject.toLowerCase().includes(q) ||
        item.referenceCode.toLowerCase().includes(q) ||
        item.quantityLabel.toLowerCase().includes(q) ||
        (item.casNumber?.toLowerCase().includes(q) ?? false) ||
        unlockedIdentityMatch
      );
    });
  }, [inquiries, filterTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginated = useMemo(
    () => filtered.slice(startIndex, startIndex + PAGE_SIZE),
    [filtered, startIndex],
  );

  const filterButtons: Array<{ key: InquiryFilterTab; label: string; count: number }> = [
    { key: 'ACTIVE', label: 'Active', count: counts.active },
    { key: 'DEAL_CLOSED', label: 'Deal Closed', count: counts.closed },
    { key: 'DEAL_DECLINED', label: 'Deal Declined', count: counts.declined },
    { key: 'ALL', label: 'All', count: counts.total },
  ];

  return (
    <WorkspaceShell
      activeNav="inquiries"
      title="Connected Inquiries"
      subtitle="Select any partner thread to open live chat and manage deal status"
      onNavigate={onNavigate}
      headerActions={
        user?.subscription ? (
          <QuotaBadgePill
            label="Company Views"
            remaining={user.subscription.companyViews.remaining}
            limit={user.subscription.companyViews.limit}
            onUpgrade={() => setUpgradeModalOpen(true)}
          />
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* Filter, Search & List/Grid View Switcher */}
        <GlassCard className="p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Deal status filters"
            >
              {filterButtons.map((tab) => {
                const active = filterTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleFilterChange(tab.key)}
                    className={cn(
                      'inline-flex h-8 items-center gap-1.5 rounded-[var(--lg-radius-sm)] px-2.5 text-xs font-medium transition-all cursor-pointer',
                      active
                        ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                        : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'lg-tabular rounded-full px-1.5 py-0.2 text-[10px] font-semibold',
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--lg-surface-card)] text-[var(--lg-text-muted)]',
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[230px] flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search lead product, CAS, specs..."
                aria-label="Search inquiries"
                className="lg-glass-input h-9 w-full rounded-[var(--lg-radius-sm)] pl-8 pr-8 text-xs text-[var(--lg-text-primary)] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Results + Right-Side Split Chat Pane */}
        {loading ? (
          <GlassCard className="py-12 text-center text-xs text-[var(--lg-text-muted)]">
            Loading connected partner inquiries...
          </GlassCard>
        ) : loadError ? (
          <GlassCard className="py-10 text-center text-xs text-[var(--lg-status-danger)]">
            {loadError}
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
            {/* Fixed-Width, Fixed-Height Left Pane: List (default) or Grid + Pagination */}
            <div className="flex flex-col gap-3 lg:col-span-5 lg:h-[648px]">
              {filtered.length === 0 ? (
                <GlassCard className="flex flex-1 flex-col items-center justify-center space-y-3 py-12 text-center">
                  <p className="text-sm font-medium text-[var(--lg-text-primary)]">
                    No inquiries match this filter.
                  </p>
                  <p className="text-xs text-[var(--lg-text-muted)]">
                    Browse live trade leads to connect with Chemical, API &amp; Pharma counterparties.
                  </p>
                  <div>
                    <GlassButton size="sm" variant="primary" onClick={() => onNavigate('/leads')}>
                      Explore Leads Board
                    </GlassButton>
                  </div>
                </GlassCard>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  <div className="grid grid-cols-1 gap-3">
                  {paginated.map((inquiry) => {
                    const dealBadge = DEAL_STATUS_BADGE[inquiry.dealStatus];
                    const isSelected = selectedInquiryId === inquiry.id;
                    const partner = getInquiryPartnerDisplay(inquiry);

                    return (
                      <GlassCard
                        key={inquiry.id}
                        interactive
                        onClick={() => handleOpenThread(inquiry)}
                        data-grid-card={inquiry.id}
                        className={cn(
                          'flex cursor-pointer flex-col justify-between gap-3 p-4',
                          isSelected && 'ring-2 ring-[var(--lg-accent-primary)]/60',
                        )}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5">
                                <h3 className="truncate text-sm font-semibold text-[var(--lg-text-primary)]">
                                  {inquiry.subject}
                                </h3>
                                {inquiry.hasUnreadReply && (
                                  <GlassBadge
                                    tone="primary"
                                    className="shrink-0 px-1.5 py-0 text-[10px] leading-4"
                                  >
                                    Unread
                                  </GlassBadge>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--lg-text-secondary)]">
                                <span className="inline-flex min-w-0 items-center gap-1 font-medium">
                                  <User className="h-3 w-3 shrink-0 text-[var(--lg-accent-primary)]" />
                                  <span className="truncate">
                                    {partner.contactLabel}
                                  </span>
                                </span>
                                {inquiry.counterpartyVerified && (
                                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[var(--lg-status-success)]" />
                                )}
                                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
                                  <MapPin className="h-3 w-3" />
                                  {partner.locationLabel}
                                </span>
                                {inquiry.casNumber && (
                                  <span className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                                    · CAS {inquiry.casNumber}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="lg-tabular shrink-0 text-[11px] text-[var(--lg-text-muted)]">
                              {formatShortDate(inquiry.lastActivityAt)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <GlassBadge
                              tone={dealBadge.tone}
                              className="px-2 py-0.5 text-[10px] leading-4"
                            >
                              {dealBadge.label}
                            </GlassBadge>
                            {inquiry.isBlocked && (
                              <GlassBadge
                                tone="danger"
                                className="px-2 py-0.5 text-[10px] leading-4"
                              >
                                Blocked
                              </GlassBadge>
                            )}
                            {inquiry.isReported && (
                              <GlassBadge
                                tone="warning"
                                className="px-2 py-0.5 text-[10px] leading-4"
                              >
                                Reported
                              </GlassBadge>
                            )}
                            {inquiry.responseDecision === 'ON_HOLD' && (
                              <GlassBadge
                                tone="warning"
                                className="px-2 py-0.5 text-[10px] leading-4"
                              >
                                On Hold
                              </GlassBadge>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--lg-accent-primary)]">
                            Open Chat
                            <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </GlassCard>
                    );
                  })}
                  </div>
                </div>
              )}

              {/* Pagination (10 per page) */}
              {filtered.length > 0 && (
              <GlassCard className="flex shrink-0 items-center justify-center px-4 py-2">
                <nav
                  aria-label="Inquiries pagination"
                  className="flex items-center gap-1.5"
                >
                  <GlassButton
                    size="sm"
                    variant="glass"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </GlassButton>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const active = pageNum === safePage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'lg-tabular inline-flex h-8 min-w-8 items-center justify-center rounded-[var(--lg-radius-sm)] px-2.5 text-xs font-medium transition cursor-pointer',
                          active
                            ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                            : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                        )}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <GlassButton
                    size="sm"
                    variant="glass"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </GlassButton>
                </nav>
              </GlassCard>
              )}
            </div>

            {/* Fixed Right Pane: Blank when idle, 1s loader, or live chat */}
            <div className="lg:col-span-7">
              <InquiryChatPanel
                key={selectedInquiryId ?? 'none'}
                inquiry={selectedInquiry}
                loading={threadLoading}
                onClose={handleCloseThread}
                onReply={handleReply}
                onDealStatusChange={handleDealStatusChange}
                onDecision={handleDecision}
                onToggleBlock={handleToggleBlock}
                onReport={handleReport}
                onUnlockContact={handleUnlockContact}
                onViewCompany={(companyId) => onNavigate(`/companies/${encodeURIComponent(companyId)}`)}
              />
            </div>
          </div>
        )}
      </div>
      <UpgradeSubscriptionModal
        open={upgradeModalOpen}
        exhaustedQuota="COMPANY_VIEW"
        onClose={() => setUpgradeModalOpen(false)}
        onNavigate={onNavigate}
      />
    </WorkspaceShell>
  );
}
