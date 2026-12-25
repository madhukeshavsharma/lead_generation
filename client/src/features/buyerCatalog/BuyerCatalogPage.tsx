import {
  CheckCircle2,
  Clock,
  Eye,
  LayoutGrid,
  List,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import globalTradeBannerImg from '@/assets/global-trade-banner.jpg';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useAuth } from '@/features/auth/useAuth';
import { RequirementDetailModal } from '@/features/buyerCatalog/RequirementDetailModal';
import { RequirementFormModal } from '@/features/buyerCatalog/RequirementFormModal';
import { buyerCatalogGateway } from '@/shared/api/buyerCatalogGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { ConfirmDeleteTooltipButton } from '@/shared/components/ConfirmDeleteTooltipButton';
import { QuotaBadgePill } from '@/shared/components/QuotaBadgePill';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { WorkspaceStatsBanner } from '@/shared/components/WorkspaceStatsBanner';
import type {
  BuyerRequirement,
  RequirementStatus,
  RequirementUrgency,
  UpsertRequirementPayload,
} from '@/shared/contracts/buyerCatalog';
import { PRODUCT_CATEGORIES } from '@/shared/contracts/catalog';
import { cn } from '@/shared/utils/cn';

interface BuyerCatalogPageProps {
  onNavigate: (to: string) => void;
}

const statusTone: Record<RequirementStatus, 'success' | 'neutral' | 'warning' | 'danger' | 'buyer'> = {
  OPEN: 'success',
  DRAFT: 'neutral',
  IN_REVIEW: 'buyer',
  AWARDED: 'success',
  CLOSED: 'danger',
};

const statusMeta: Record<RequirementStatus, { label: string; dotClass: string }> = {
  OPEN: { label: 'Open', dotClass: 'bg-[var(--lg-status-success)]' },
  DRAFT: { label: 'Draft', dotClass: 'bg-[var(--lg-text-muted)]' },
  IN_REVIEW: { label: 'In Review', dotClass: 'bg-[var(--lg-accent-buyer)]' },
  AWARDED: { label: 'Awarded', dotClass: 'bg-[var(--lg-status-success)]' },
  CLOSED: { label: 'Closed', dotClass: 'bg-[var(--lg-status-danger)]' },
};

const urgencyLabel: Record<RequirementUrgency, { text: string; className: string }> = {
  STANDARD: { text: '', className: '' },
  PRIORITY: { text: 'Priority', className: 'text-[var(--lg-status-warning)]' },
  URGENT: { text: 'Urgent', className: 'text-[var(--lg-status-danger)]' },
};

export function BuyerCatalogPage({ onNavigate }: BuyerCatalogPageProps) {
  const { user, refreshUser } = useAuth();
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<'ALL' | RequirementStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingRequirement, setEditingRequirement] = useState<BuyerRequirement | null>(null);
  const [detailRequirement, setDetailRequirement] = useState<BuyerRequirement | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    buyerCatalogGateway
      .listRequirements()
      .then((items) => {
        if (active) {
          setRequirements(items);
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

  const filteredRequirements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requirements.filter((item) => {
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchesQuery =
        q.length === 0 ||
        item.title.toLowerCase().includes(q) ||
        item.referenceCode.toLowerCase().includes(q) ||
        item.deliveryCountry.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesQuery;
    });
  }, [requirements, statusFilter, categoryFilter, searchQuery]);

  const kpis = useMemo(() => {
    const total = requirements.length;
    const open = requirements.filter((r) => r.status === 'OPEN').length;
    const draftsOrReview = requirements.filter(
      (r) => r.status === 'DRAFT' || r.status === 'IN_REVIEW',
    ).length;
    const urgent = requirements.filter((r) => r.urgency === 'URGENT').length;
    const categoryCount = new Set(requirements.map((r) => r.category)).size;
    const pct = (part: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
    return {
      total,
      open,
      draftsOrReview,
      urgent,
      categoryCount,
      openPct: pct(open),
      draftsPct: pct(draftsOrReview),
      urgentPct: pct(urgent),
    };
  }, [requirements]);

  const buyerQuota = user?.subscription?.buyerLeads;

  const handleSaveRequirement = async (payload: UpsertRequirementPayload) => {
    if (editingRequirement) {
      const updated = await buyerCatalogGateway.updateRequirement(
        editingRequirement.id,
        payload,
      );
      setRequirements((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      return;
    }
    try {
      const created = await buyerCatalogGateway.createRequirement(payload);
      setRequirements((prev) => [created, ...prev]);
      void refreshUser();
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'QUOTA_EXCEEDED') {
        setFormModalOpen(false);
        setUpgradeModalOpen(true);
        return;
      }
      throw err;
    }
  };

  const handleToggleOpen = async (item: BuyerRequirement) => {
    const nextStatus: RequirementStatus = item.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    const updated = await buyerCatalogGateway.updateRequirementStatus(item.id, nextStatus);
    setRequirements((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleDelete = async (id: string) => {
    await buyerCatalogGateway.deleteRequirement(id);
    setRequirements((prev) => prev.filter((r) => r.id !== id));
  };

  const openCreateModal = () => {
    if (buyerQuota && buyerQuota.remaining <= 0) {
      setUpgradeModalOpen(true);
      return;
    }
    setEditingRequirement(null);
    setFormModalOpen(true);
  };

  const openEditModal = (item: BuyerRequirement) => {
    setEditingRequirement(item);
    setFormModalOpen(true);
  };

  return (
    <WorkspaceShell
      activeNav="buyer-catalog"
      title="Buyer Catalog (Need to Buy)"
      subtitle="Post chemical, API & excipient RFQs with purity specs, regulatory filings, and delivery timelines"
      onNavigate={onNavigate}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          {buyerQuota && (
            <QuotaBadgePill
              label="Buyer Leads"
              remaining={buyerQuota.remaining}
              limit={buyerQuota.limit}
              onUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          <GlassButton variant="primary" size="sm" className="lg-glass-shine" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register Buy Need</span>
          </GlassButton>
        </div>
      }
    >
      <div className="space-y-4">
        <WorkspaceStatsBanner
          ariaLabel="Buyer Catalog Overview Banner"
          imageSrc={globalTradeBannerImg}
          imageAlt="Global pharmaceutical and chemical buyer sourcing corridors"
          badgeIcon={<ShoppingBag className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />}
          badgeText="Buyer Procurement Board"
          titlePrefix="Active RFQs for"
          titleAccent="APIs, Excipients & Solvents"
          subtitle="Monitor open sourcing demands, regulatory filing criteria, urgent timelines, and target pricing."
          summaryPillLabel="Open RFQ Rate"
          summaryPillValue={`${kpis.openPct}%`}
          metrics={[
            {
              label: 'Total Needs',
              value: kpis.total,
              subtext: `${kpis.categoryCount} chemical & pharma verticals`,
              icon: <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-blue-500/20 text-blue-300',
              valueClass: 'text-white',
              barClass: 'bg-blue-400',
              barPct: kpis.total > 0 ? 100 : 0,
            },
            {
              label: 'Open RFQs',
              value: kpis.open,
              subtext: `${kpis.openPct}% open for supplier quotes`,
              icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-emerald-500/20 text-emerald-300',
              valueClass: 'text-emerald-300',
              barClass: 'bg-emerald-400',
              barPct: kpis.openPct,
            },
            {
              label: 'Draft / In Review',
              value: kpis.draftsOrReview,
              subtext: kpis.draftsOrReview > 0 ? 'In internal review' : 'All RFQs live',
              icon: <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-amber-500/20 text-amber-300',
              valueClass: 'text-amber-200',
              barClass: 'bg-amber-400',
              barPct: kpis.draftsPct,
            },
            {
              label: 'Urgent Needs',
              value: kpis.urgent,
              subtext: `${kpis.urgentPct}% priority delivery`,
              icon: <Clock className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-rose-500/20 text-rose-300',
              valueClass: 'text-rose-300',
              barClass: 'bg-rose-400',
              barPct: kpis.urgentPct,
            },
          ]}
        />

        {/* Filter Toolbar */}
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter requirements by status"
                className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
              >
                {(['ALL', 'OPEN', 'DRAFT', 'IN_REVIEW', 'CLOSED'] as const).map((status) => {
                  const active = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(status)}
                      className={cn(
                        'cursor-pointer rounded-[var(--lg-radius-sm)] px-2.5 py-1 text-xs font-medium transition-all',
                        active
                          ? 'bg-[var(--lg-accent-primary)] text-white shadow-xs'
                          : 'text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                      )}
                    >
                      {status === 'ALL'
                        ? 'All'
                        : status === 'IN_REVIEW'
                          ? 'In Review'
                          : status.charAt(0) + status.slice(1).toLowerCase()}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label="Filter by category"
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

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  placeholder="Search API, chemical, RFQ, country..."
                  aria-label="Search buyer catalog"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="lg-glass-input h-9 w-full pr-3 pl-8.5 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                />
              </div>

              <div className="lg-glass-input inline-flex p-1">
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'cursor-pointer rounded-[var(--lg-radius-sm)] p-1.5 transition-colors',
                    viewMode === 'grid'
                      ? 'bg-[var(--lg-accent-primary)] text-white'
                      : 'text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]',
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Table view"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'cursor-pointer rounded-[var(--lg-radius-sm)] p-1.5 transition-colors',
                    viewMode === 'table'
                      ? 'bg-[var(--lg-accent-primary)] text-white'
                      : 'text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]',
                  )}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Catalog Body */}
        {loading ? (
          <GlassCard className="p-8 text-center text-sm text-[var(--lg-text-secondary)]">
            Loading buyer requirements...
          </GlassCard>
        ) : filteredRequirements.length === 0 ? (
          <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
            <ShoppingBag className="h-10 w-10 text-[var(--lg-text-muted)]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[var(--lg-text-primary)]">
              No buying requirements found
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--lg-text-secondary)]">
              Adjust your filters or register a new buying need so verified suppliers can match and
              quote.
            </p>
            <GlassButton variant="primary" size="sm" className="mt-4" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              <span>Register Buy Need</span>
            </GlassButton>
          </GlassCard>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRequirements.map((item) => {
              const status = statusMeta[item.status];
              const urgency = urgencyLabel[item.urgency];
              return (
                <GlassCard
                  key={item.id}
                  interactive
                  className="group flex flex-col justify-between p-5"
                >
                  <div className="cursor-pointer" onClick={() => setDetailRequirement(item)}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--lg-text-secondary)]">
                          <span
                            className={cn('h-1.5 w-1.5 rounded-full', status.dotClass)}
                            aria-hidden="true"
                          />
                          <span>{status.label}</span>
                        </span>
                        {urgency.text && (
                          <span className={cn('font-medium', urgency.className)}>
                            · {urgency.text}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                        {item.referenceCode}
                      </span>
                    </div>

                    <h2 className="mt-3 line-clamp-1 text-[15px] font-semibold tracking-tight text-[var(--lg-text-primary)] transition-colors group-hover:text-[var(--lg-accent-primary)]">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-[var(--lg-text-muted)]">
                      {item.category} · {item.deliveryCountry} · {item.incoterms}
                    </p>
                    <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--lg-text-secondary)]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3.5">
                    <div className="grid grid-cols-3 gap-2 rounded-[var(--lg-radius-md)] bg-[var(--lg-surface-input)]/65 px-3 py-2.5 text-xs">
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Target</p>
                        <p className="lg-tabular mt-0.5 font-mono font-semibold text-[var(--lg-text-primary)]">
                          {item.currency} {item.targetUnitPrice}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Volume</p>
                        <p className="lg-tabular mt-0.5 font-mono font-semibold text-[var(--lg-text-primary)]">
                          {item.requiredQty.toLocaleString()} {item.unit}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Needed By</p>
                        <p className="lg-tabular mt-0.5 font-mono font-semibold text-[var(--lg-text-primary)]">
                          {item.neededBy}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                      <GlassButton
                        size="sm"
                        variant="glass"
                        onClick={() => setDetailRequirement(item)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Details</span>
                      </GlassButton>

                      <div className="flex items-center gap-0.5">
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          aria-label="Edit requirement"
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          aria-label={
                            item.status === 'OPEN' ? 'Close requirement' : 'Open requirement'
                          }
                          onClick={() => void handleToggleOpen(item)}
                        >
                          {item.status === 'OPEN' ? (
                            <PauseCircle className="h-3.5 w-3.5 text-[var(--lg-status-warning)]" />
                          ) : (
                            <PlayCircle className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                          )}
                        </GlassButton>
                        <ConfirmDeleteTooltipButton
                          ariaLabel="Delete requirement"
                          confirmTitle="Delete this buying requirement?"
                          confirmDetail={`${item.title} (${item.referenceCode})`}
                          onConfirm={() => handleDelete(item.id)}
                        />
                      </div>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        ) : (
          <GlassCard className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] text-[11px] uppercase tracking-wider text-[var(--lg-text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Requirement / RFQ</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Target Price</th>
                    <th className="px-4 py-3 font-medium">Volume</th>
                    <th className="px-4 py-3 font-medium">Destination</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lg-border-subtle)]">
                  {filteredRequirements.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-[var(--lg-surface-input)]/60"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--lg-text-primary)]">{item.title}</p>
                        <p className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                          {item.referenceCode} • {item.urgency}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[var(--lg-text-secondary)]">
                        {item.category}
                      </td>
                      <td className="lg-tabular px-4 py-3 font-mono text-[var(--lg-text-primary)]">
                        {item.currency} {item.targetUnitPrice}
                      </td>
                      <td className="lg-tabular px-4 py-3 font-mono text-[var(--lg-text-primary)]">
                        {item.requiredQty.toLocaleString()} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-[var(--lg-text-secondary)]">
                        {item.deliveryCountry} ({item.incoterms})
                      </td>
                      <td className="px-4 py-3">
                        <GlassBadge tone={statusTone[item.status]}>{item.status}</GlassBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <GlassButton
                            size="sm"
                            variant="ghost"
                            aria-label="View requirement"
                            onClick={() => setDetailRequirement(item)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="ghost"
                            aria-label="Edit requirement"
                            onClick={() => openEditModal(item)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="ghost"
                            aria-label="Toggle open status"
                            onClick={() => void handleToggleOpen(item)}
                          >
                            {item.status === 'OPEN' ? (
                              <PauseCircle className="h-3.5 w-3.5 text-[var(--lg-status-warning)]" />
                            ) : (
                              <PlayCircle className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                            )}
                          </GlassButton>
                          <ConfirmDeleteTooltipButton
                            ariaLabel="Delete requirement"
                            confirmTitle="Delete this buying requirement?"
                            confirmDetail={`${item.title} (${item.referenceCode})`}
                            onConfirm={() => handleDelete(item.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )}
      </div>

      {formModalOpen && (
        <RequirementFormModal
          initialRequirement={editingRequirement}
          onClose={() => {
            setFormModalOpen(false);
            setEditingRequirement(null);
          }}
          onSubmit={handleSaveRequirement}
        />
      )}

      {detailRequirement && (
        <RequirementDetailModal
          requirement={detailRequirement}
          onClose={() => setDetailRequirement(null)}
          onEdit={(item) => openEditModal(item)}
        />
      )}

      <UpgradeSubscriptionModal
        open={upgradeModalOpen}
        exhaustedQuota="BUYER_LEAD"
        onClose={() => setUpgradeModalOpen(false)}
        onNavigate={onNavigate}
      />
    </WorkspaceShell>
  );
}
