import {
  Box,
  CheckCircle2,
  Eye,
  LayoutGrid,
  List,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Timer,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import heroSupplyHubImg from '@/assets/hero-supply-hub.jpg';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useAuth } from '@/features/auth/useAuth';
import { ProductDetailModal } from '@/features/catalog/ProductDetailModal';
import { ProductFormModal } from '@/features/catalog/ProductFormModal';
import { catalogGateway } from '@/shared/api/catalogGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { ConfirmDeleteTooltipButton } from '@/shared/components/ConfirmDeleteTooltipButton';
import { QuotaBadgePill } from '@/shared/components/QuotaBadgePill';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { WorkspaceStatsBanner } from '@/shared/components/WorkspaceStatsBanner';
import {
  PRODUCT_CATEGORIES,
  type ProductStatus,
  type SupplierProduct,
  type UpsertProductPayload,
} from '@/shared/contracts/catalog';
import { cn } from '@/shared/utils/cn';

interface SupplierCatalogPageProps {
  onNavigate: (to: string) => void;
}

const statusTone: Record<ProductStatus, 'success' | 'neutral' | 'warning' | 'danger'> = {
  PUBLISHED: 'success',
  DRAFT: 'neutral',
  PAUSED: 'warning',
  ARCHIVED: 'danger',
};

const statusMeta: Record<ProductStatus, { label: string; dotClass: string }> = {
  PUBLISHED: { label: 'Published', dotClass: 'bg-[var(--lg-status-success)]' },
  DRAFT: { label: 'Draft', dotClass: 'bg-[var(--lg-text-muted)]' },
  PAUSED: { label: 'Paused', dotClass: 'bg-[var(--lg-status-warning)]' },
  ARCHIVED: { label: 'Archived', dotClass: 'bg-[var(--lg-status-danger)]' },
};

export function SupplierCatalogPage({ onNavigate }: SupplierCatalogPageProps) {
  const { user, refreshUser } = useAuth();
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<SupplierProduct | null>(null);
  const [detailProduct, setDetailProduct] = useState<SupplierProduct | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    catalogGateway
      .listProducts()
      .then((items) => {
        if (active) {
          setProducts(items);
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

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchesQuery =
        q.length === 0 ||
        item.title.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesStatus && matchesCategory && matchesQuery;
    });
  }, [products, statusFilter, categoryFilter, searchQuery]);

  const kpis = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.status === 'PUBLISHED').length;
    const draftsOrPaused = products.filter(
      (p) => p.status === 'DRAFT' || p.status === 'PAUSED',
    ).length;
    const avgLead =
      total > 0
        ? Math.round(products.reduce((sum, p) => sum + p.leadTimeDays, 0) / total)
        : 0;
    const categoryCount = new Set(products.map((p) => p.category)).size;
    const pct = (part: number) => (total > 0 ? Math.round((part / total) * 100) : 0);
    return {
      total,
      published,
      draftsOrPaused,
      avgLead,
      categoryCount,
      publishedPct: pct(published),
      draftsPct: pct(draftsOrPaused),
    };
  }, [products]);

  const supplierQuota = user?.subscription?.supplierLeads;

  const handleSaveProduct = async (payload: UpsertProductPayload) => {
    if (editingProduct) {
      const updated = await catalogGateway.updateProduct(editingProduct.id, payload);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      return;
    }
    try {
      const created = await catalogGateway.createProduct(payload);
      setProducts((prev) => [created, ...prev]);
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

  const handleTogglePublish = async (product: SupplierProduct) => {
    const nextStatus: ProductStatus =
      product.status === 'PUBLISHED' ? 'PAUSED' : 'PUBLISHED';
    const updated = await catalogGateway.updateProductStatus(product.id, nextStatus);
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDelete = async (id: string) => {
    await catalogGateway.deleteProduct(id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const openCreateModal = () => {
    if (supplierQuota && supplierQuota.remaining <= 0) {
      setUpgradeModalOpen(true);
      return;
    }
    setEditingProduct(null);
    setFormModalOpen(true);
  };

  const openEditModal = (product: SupplierProduct) => {
    setEditingProduct(product);
    setFormModalOpen(true);
  };

  return (
    <WorkspaceShell
      activeNav="catalog"
      title="Supplier Catalog"
      subtitle="Register APIs, intermediates & chemicals, manage batch MOQs, and publish SKUs for matching"
      onNavigate={onNavigate}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          {supplierQuota && (
            <QuotaBadgePill
              label="Supplier Leads"
              remaining={supplierQuota.remaining}
              limit={supplierQuota.limit}
              onUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          <GlassButton variant="primary" size="sm" className="lg-glass-shine" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register Product</span>
          </GlassButton>
        </div>
      }
    >
      <div className="space-y-4">
        <WorkspaceStatsBanner
          ariaLabel="Supplier Catalog Overview Banner"
          imageSrc={heroSupplyHubImg}
          imageAlt="Chemical, API and Pharma manufacturing and export supply catalog"
          badgeIcon={<Box className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />}
          badgeText="Supplier Supply Catalog"
          titlePrefix="Export-Ready Catalog for"
          titleAccent="APIs & Specialty Chemicals"
          subtitle="Track active SKUs, batch MOQ tiers, CAS specifications, and dispatch readiness across global verticals."
          summaryPillLabel="Publish Rate"
          summaryPillValue={`${kpis.publishedPct}%`}
          metrics={[
            {
              label: 'Total SKUs',
              value: kpis.total,
              subtext: `${kpis.categoryCount} chemical & pharma verticals`,
              icon: <Box className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-blue-500/20 text-blue-300',
              valueClass: 'text-white',
              barClass: 'bg-blue-400',
              barPct: kpis.total > 0 ? 100 : 0,
            },
            {
              label: 'Published Active',
              value: kpis.published,
              subtext: `${kpis.publishedPct}% live for buyer matching`,
              icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-emerald-500/20 text-emerald-300',
              valueClass: 'text-emerald-300',
              barClass: 'bg-emerald-400',
              barPct: kpis.publishedPct,
            },
            {
              label: 'Draft / Paused',
              value: kpis.draftsOrPaused,
              subtext: kpis.draftsOrPaused > 0 ? 'Pending publication' : 'All SKUs live',
              icon: <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-amber-500/20 text-amber-300',
              valueClass: 'text-amber-200',
              barClass: 'bg-amber-400',
              barPct: kpis.draftsPct,
            },
            {
              label: 'Avg Lead Time',
              value: `${kpis.avgLead}d`,
              subtext: 'Typical batch dispatch SLA',
              icon: <Timer className="h-3.5 w-3.5" aria-hidden="true" />,
              iconWrapClass: 'bg-cyan-500/20 text-cyan-300',
              valueClass: 'text-cyan-300',
              barClass: 'bg-gradient-to-r from-cyan-400 to-blue-400',
              barPct: kpis.total > 0 ? Math.max(20, 100 - kpis.avgLead * 2) : 0,
            },
          ]}
        />

        {/* Filter Toolbar */}
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter products by status"
                className="lg-glass-input inline-flex flex-wrap gap-1 p-1"
              >
                {(['ALL', 'PUBLISHED', 'DRAFT', 'PAUSED'] as const).map((status) => {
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
                  placeholder="Search chemical, API, SKU..."
                  aria-label="Search catalog"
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
            Loading supplier catalog...
          </GlassCard>
        ) : filteredProducts.length === 0 ? (
          <GlassCard className="flex flex-col items-center justify-center p-10 text-center">
            <Box className="h-10 w-10 text-[var(--lg-text-muted)]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-[var(--lg-text-primary)]">
              No matching products found
            </h2>
            <p className="mt-1 max-w-md text-xs text-[var(--lg-text-secondary)]">
              Adjust your filters or register a new supplier product to make it discoverable to
              buyers.
            </p>
            <GlassButton variant="primary" size="sm" className="mt-4" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              <span>Register Product</span>
            </GlassButton>
          </GlassCard>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const status = statusMeta[product.status];
              return (
                <GlassCard
                  key={product.id}
                  interactive
                  className="group flex flex-col justify-between p-5"
                >
                  <div className="cursor-pointer" onClick={() => setDetailProduct(product)}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--lg-text-secondary)]">
                        <span
                          className={cn('h-1.5 w-1.5 rounded-full', status.dotClass)}
                          aria-hidden="true"
                        />
                        <span>{status.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                        {product.sku}
                      </span>
                    </div>

                    <h2 className="mt-3 line-clamp-1 text-[15px] font-semibold tracking-tight text-[var(--lg-text-primary)] transition-colors group-hover:text-[var(--lg-accent-primary)]">
                      {product.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">{product.category}</p>
                    <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--lg-text-secondary)]">
                      {product.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3.5">
                    <div className="grid grid-cols-3 gap-2 rounded-[var(--lg-radius-md)] bg-[var(--lg-surface-input)]/65 px-3 py-2.5 text-xs">
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Price</p>
                        <p className="lg-tabular mt-0.5 font-mono font-semibold text-[var(--lg-text-primary)]">
                          {product.currency} {product.minUnitPrice}–{product.maxUnitPrice}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">MOQ</p>
                        <p className="lg-tabular mt-0.5 font-mono font-semibold text-[var(--lg-text-primary)]">
                          {product.moq} {product.unit}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">Lead</p>
                        <p className="lg-tabular mt-0.5 font-mono font-semibold text-[var(--lg-text-primary)]">
                          {product.leadTimeDays}d
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                      <GlassButton
                        size="sm"
                        variant="glass"
                        onClick={() => setDetailProduct(product)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Details</span>
                      </GlassButton>

                      <div className="flex items-center gap-0.5">
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          aria-label="Edit product"
                          onClick={() => openEditModal(product)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          aria-label={
                            product.status === 'PUBLISHED' ? 'Pause product' : 'Publish product'
                          }
                          onClick={() => void handleTogglePublish(product)}
                        >
                          {product.status === 'PUBLISHED' ? (
                            <PauseCircle className="h-3.5 w-3.5 text-[var(--lg-status-warning)]" />
                          ) : (
                            <PlayCircle className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                          )}
                        </GlassButton>
                        <ConfirmDeleteTooltipButton
                          ariaLabel="Delete product"
                          confirmTitle="Delete this product?"
                          confirmDetail={`${product.title} (${product.sku})`}
                          onConfirm={() => handleDelete(product.id)}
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
                    <th className="px-4 py-3 font-medium">Product / SKU</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Price Range</th>
                    <th className="px-4 py-3 font-medium">MOQ</th>
                    <th className="px-4 py-3 font-medium">Lead Time</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lg-border-subtle)]">
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-[var(--lg-surface-input)]/60"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--lg-text-primary)]">
                          {product.title}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                          {product.sku}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[var(--lg-text-secondary)]">
                        {product.category}
                      </td>
                      <td className="lg-tabular px-4 py-3 font-mono text-[var(--lg-text-primary)]">
                        {product.currency} {product.minUnitPrice}–{product.maxUnitPrice}
                      </td>
                      <td className="lg-tabular px-4 py-3 font-mono text-[var(--lg-text-primary)]">
                        {product.moq} {product.unit}
                      </td>
                      <td className="lg-tabular px-4 py-3 font-mono text-[var(--lg-text-primary)]">
                        {product.leadTimeDays} days
                      </td>
                      <td className="px-4 py-3">
                        <GlassBadge tone={statusTone[product.status]}>{product.status}</GlassBadge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <GlassButton
                            size="sm"
                            variant="ghost"
                            aria-label="View product"
                            onClick={() => setDetailProduct(product)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="ghost"
                            aria-label="Edit product"
                            onClick={() => openEditModal(product)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="ghost"
                            aria-label="Toggle publish status"
                            onClick={() => void handleTogglePublish(product)}
                          >
                            {product.status === 'PUBLISHED' ? (
                              <PauseCircle className="h-3.5 w-3.5 text-[var(--lg-status-warning)]" />
                            ) : (
                              <PlayCircle className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
                            )}
                          </GlassButton>
                          <ConfirmDeleteTooltipButton
                            ariaLabel="Delete product"
                            confirmTitle="Delete this product?"
                            confirmDetail={`${product.title} (${product.sku})`}
                            onConfirm={() => handleDelete(product.id)}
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
        <ProductFormModal
          initialProduct={editingProduct}
          onClose={() => {
            setFormModalOpen(false);
            setEditingProduct(null);
          }}
          onSubmit={handleSaveProduct}
        />
      )}

      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          onClose={() => setDetailProduct(null)}
          onEdit={(product) => openEditModal(product)}
        />
      )}

      <UpgradeSubscriptionModal
        open={upgradeModalOpen}
        exhaustedQuota="SUPPLIER_LEAD"
        onClose={() => setUpgradeModalOpen(false)}
        onNavigate={onNavigate}
      />
    </WorkspaceShell>
  );
}
