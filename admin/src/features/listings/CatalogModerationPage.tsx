import { Box, PauseCircle, PlayCircle, Search, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import { ConfirmTooltipButton } from '@/shared/components/ConfirmTooltipButton';
import type { AdminListingItem } from '@/shared/contracts/admin';
import { cn } from '@/shared/utils/cn';

interface CatalogModerationPageProps {
  onNavigate: (to: string) => void;
}

export function CatalogModerationPage({ onNavigate }: CatalogModerationPageProps) {
  const [items, setItems] = useState<AdminListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState<'ALL' | 'PRODUCT' | 'REQUIREMENT'>('ALL');
  const [category, setCategory] = useState('ALL');
  const [q, setQ] = useState('');

  const reload = async () => {
    setLoading(true);
    try {
      const rows = await adminGateway.listListings({ kind, category, q });
      setItems(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminGateway
      .listListings({ kind, category, q })
      .then((rows) => {
        if (active) setItems(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind, category, q]);

  const handleModerate = async (item: AdminListingItem, nextStatus: string) => {
    await adminGateway.updateListingStatus(item.kind, item.id, {
      status: nextStatus,
      reason: `Admin changed listing status to ${nextStatus}`,
    });
    await reload();
  };

  return (
    <AdminShell
      activeNav="listings"
      title="Catalog & RFQ Moderation"
      subtitle="Audit Chemical, API & Pharma supplier products and buyer requirements across all tenants"
      onNavigate={onNavigate}
    >
      <div className="space-y-4">
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'PRODUCT', 'REQUIREMENT'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={cn(
                    'cursor-pointer rounded-[var(--lg-radius-sm)] px-3 py-1.5 text-xs font-medium',
                    kind === k
                      ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                      : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)]',
                  )}
                >
                  {k === 'ALL' ? 'All Listings' : k === 'PRODUCT' ? 'Supplier Products' : 'Buyer RFQs'}
                </button>
              ))}
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Category filter"
                className="lg-glass-input h-8 rounded-[var(--lg-radius-sm)] px-2.5 text-xs"
              >
                <option value="ALL">All Categories</option>
                <option value="Chemical">Chemical</option>
                <option value="APIs">APIs</option>
                <option value="Pharma">Pharma</option>
              </select>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, SKU, RFQ, company..."
                className="lg-glass-input h-9 w-full pl-8 pr-3 text-xs"
              />
            </div>
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden p-0">
          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
              Loading platform listings...
            </div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
              No listings match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 text-[11px] uppercase tracking-wider text-[var(--lg-text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Title &amp; Code</th>
                    <th className="px-4 py-3 font-medium">Company</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lg-border-subtle)]">
                  {items.map((item) => {
                    const isLive = item.status === 'PUBLISHED' || item.status === 'OPEN';
                    const pauseTarget = item.kind === 'PRODUCT' ? 'PAUSED' : 'CLOSED';
                    const resumeTarget = item.kind === 'PRODUCT' ? 'PUBLISHED' : 'OPEN';
                    return (
                      <tr key={`${item.kind}-${item.id}`} className="hover:bg-[var(--lg-surface-input)]/40">
                        <td className="px-4 py-3">
                          <GlassBadge tone={item.kind === 'PRODUCT' ? 'supplier' : 'buyer'}>
                            {item.kind === 'PRODUCT' ? (
                              <Box className="h-3 w-3" />
                            ) : (
                              <ShoppingBag className="h-3 w-3" />
                            )}
                            <span>{item.kind}</span>
                          </GlassBadge>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[var(--lg-text-primary)]">{item.title}</p>
                          <p className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                            {item.code} • {item.quantityLabel}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{item.companyName}</p>
                          <p className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                            {item.companyId}
                          </p>
                        </td>
                        <td className="px-4 py-3">{item.category}</td>
                        <td className="px-4 py-3">
                          <GlassBadge tone={isLive ? 'success' : 'warning'}>{item.status}</GlassBadge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isLive ? (
                            <ConfirmTooltipButton
                              label={item.kind === 'PRODUCT' ? 'Pause' : 'Close'}
                              confirmTitle="Take listing offline?"
                              confirmDetail={`${item.title} (${item.code})`}
                              confirmLabel="Yes, Confirm"
                              confirmTone="danger"
                              icon={<PauseCircle className="h-3.5 w-3.5 text-amber-500" />}
                              onConfirm={() => handleModerate(item, pauseTarget)}
                            />
                          ) : (
                            <ConfirmTooltipButton
                              label="Restore Live"
                              confirmTitle="Restore listing live?"
                              confirmDetail={`${item.title} (${item.code})`}
                              confirmLabel="Yes, Restore"
                              icon={<PlayCircle className="h-3.5 w-3.5 text-emerald-500" />}
                              onConfirm={() => handleModerate(item, resumeTarget)}
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>
    </AdminShell>
  );
}
