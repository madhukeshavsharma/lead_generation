import { Crown, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import type { AdminAccountSummary, SubscriptionTier } from '@/shared/contracts/admin';
import { cn } from '@/shared/utils/cn';

interface CompaniesSubscriptionsPageProps {
  onNavigate: (to: string) => void;
}

export function CompaniesSubscriptionsPage({ onNavigate }: CompaniesSubscriptionsPageProps) {
  const [accounts, setAccounts] = useState<AdminAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [tierFilter, setTierFilter] = useState<'ALL' | SubscriptionTier>('ALL');
  const [search, setSearch] = useState('');

  const [editing, setEditing] = useState<AdminAccountSummary | null>(null);
  const [tier, setTier] = useState<'FREE' | 'STARTER' | 'GROWTH' | 'ENTERPRISE'>('FREE');
  const [buyerLeads, setBuyerLeads] = useState(10);
  const [supplierLeads, setSupplierLeads] = useState(1);
  const [companyContacts, setCompanyContacts] = useState(1);
  const [companyViews, setCompanyViews] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadList = async () => {
    setLoading(true);
    try {
      const rows = await adminGateway.listAccounts({ tier: tierFilter, q: search });
      setAccounts(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminGateway
      .listAccounts({ tier: tierFilter, q: search })
      .then((rows) => {
        if (active) setAccounts(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tierFilter, search]);

  const openEditor = (acc: AdminAccountSummary) => {
    setEditing(acc);
    setTier(acc.subscription.tier === 'PENDING' ? 'FREE' : acc.subscription.tier);
    setBuyerLeads(acc.subscription.buyerLeads.remaining);
    setSupplierLeads(acc.subscription.supplierLeads.remaining);
    setCompanyContacts(acc.subscription.companyContacts.remaining);
    setCompanyViews(acc.subscription.companyViews.remaining);
    setNotes('');
  };

  const applyTierPreset = (nextTier: 'FREE' | 'STARTER' | 'GROWTH' | 'ENTERPRISE') => {
    setTier(nextTier);
    if (nextTier === 'FREE') {
      setBuyerLeads(10);
      setSupplierLeads(1);
      setCompanyContacts(1);
      setCompanyViews(0);
    } else if (nextTier === 'STARTER') {
      setBuyerLeads(25);
      setSupplierLeads(10);
      setCompanyContacts(15);
      setCompanyViews(10);
    } else if (nextTier === 'GROWTH') {
      setBuyerLeads(100);
      setSupplierLeads(50);
      setCompanyContacts(75);
      setCompanyViews(50);
    } else {
      setBuyerLeads(500);
      setSupplierLeads(250);
      setCompanyContacts(300);
      setCompanyViews(200);
    }
  };

  const handleSaveQuota = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await adminGateway.updateCompanySubscription(editing.companyId, {
        verified: true,
        tier,
        buyerLeads,
        supplierLeads,
        companyContacts,
        companyViews,
        notes,
      });
      setEditing(null);
      await loadList();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      activeNav="companies"
      title="Companies & Subscriptions"
      subtitle="Manage partner plans, remaining Buyer/Supplier lead slots, Contacts & Company View credits"
      onNavigate={onNavigate}
    >
      <div className="space-y-4">
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'PENDING', 'FREE', 'STARTER', 'GROWTH', 'ENTERPRISE'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTierFilter(t)}
                  className={cn(
                    'cursor-pointer rounded-[var(--lg-radius-sm)] px-2.5 py-1.5 text-xs font-medium',
                    tierFilter === t
                      ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                      : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)]',
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company or email..."
                className="lg-glass-input h-9 w-full pl-8 pr-3 text-xs"
              />
            </div>
          </div>
        </GlassCard>

        {loading ? (
          <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
            Loading companies...
          </GlassCard>
        ) : accounts.length === 0 ? (
          <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
            No companies match the current filters.
          </GlassCard>
        ) : (
          <div className="space-y-3">
            {accounts.map((acc) => (
              <GlassCard
                key={acc.companyId}
                className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                      {acc.companyId}
                    </span>
                    <GlassBadge tone={acc.accountStatus === 'ACTIVE' ? 'success' : 'warning'}>
                      {acc.accountStatus}
                    </GlassBadge>
                    <GlassBadge tone="primary">
                      <Crown className="h-3 w-3" /> {acc.subscription.planName}
                    </GlassBadge>
                  </div>
                  <h2 className="mt-1.5 truncate text-base font-semibold text-[var(--lg-text-primary)]">
                    {acc.companyName}
                  </h2>
                  <p className="truncate text-xs text-[var(--lg-text-muted)]">
                    {acc.primaryUserEmail || '—'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 lg:w-[360px] lg:shrink-0">
                  <div className="lg-glass-input px-2.5 py-2">
                    <p className="text-[10px] text-[var(--lg-text-muted)]">Buyer</p>
                    <p className="lg-tabular font-mono font-semibold">
                      {acc.subscription.buyerLeads.remaining}/{acc.subscription.buyerLeads.limit}
                    </p>
                  </div>
                  <div className="lg-glass-input px-2.5 py-2">
                    <p className="text-[10px] text-[var(--lg-text-muted)]">Supplier</p>
                    <p className="lg-tabular font-mono font-semibold">
                      {acc.subscription.supplierLeads.remaining}/
                      {acc.subscription.supplierLeads.limit}
                    </p>
                  </div>
                  <div className="lg-glass-input px-2.5 py-2">
                    <p className="text-[10px] text-[var(--lg-text-muted)]">Contacts</p>
                    <p className="lg-tabular font-mono font-semibold">
                      {acc.subscription.companyContacts.remaining}/
                      {acc.subscription.companyContacts.limit}
                    </p>
                  </div>
                  <div className="lg-glass-input px-2.5 py-2">
                    <p className="text-[10px] text-[var(--lg-text-muted)]">Views</p>
                    <p className="lg-tabular font-mono font-semibold">
                      {acc.subscription.companyViews.remaining}/
                      {acc.subscription.companyViews.limit}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <GlassButton size="sm" variant="glass" onClick={() => openEditor(acc)}>
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Edit Quotas</span>
                  </GlassButton>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </div>

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={() => setEditing(null)} />
          <form
            onSubmit={(e) => void handleSaveQuota(e)}
            className="lg-glass-elevated relative z-10 w-full max-w-lg space-y-4 p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[var(--lg-text-primary)]">
                  Update Plan &amp; Quotas
                </h2>
                <p className="text-xs text-[var(--lg-text-muted)]">{editing.companyName}</p>
              </div>
              <GlassButton size="sm" variant="ghost" onClick={() => setEditing(null)}>
                <X className="h-4 w-4" />
              </GlassButton>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['FREE', 'STARTER', 'GROWTH', 'ENTERPRISE'] as const).map((preset) => (
                <GlassButton
                  key={preset}
                  size="sm"
                  variant={tier === preset ? 'primary' : 'glass'}
                  onClick={() => applyTierPreset(preset)}
                >
                  {preset}
                </GlassButton>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <GlassInput
                label="Buyer Leads Remaining"
                type="number"
                min={0}
                value={buyerLeads}
                onChange={(e) => setBuyerLeads(Number(e.target.value))}
              />
              <GlassInput
                label="Supplier Leads Remaining"
                type="number"
                min={0}
                value={supplierLeads}
                onChange={(e) => setSupplierLeads(Number(e.target.value))}
              />
              <GlassInput
                label="Company Contacts Remaining"
                type="number"
                min={0}
                value={companyContacts}
                onChange={(e) => setCompanyContacts(Number(e.target.value))}
              />
              <GlassInput
                label="Company Views Remaining"
                type="number"
                min={0}
                value={companyViews}
                onChange={(e) => setCompanyViews(Number(e.target.value))}
              />
            </div>

            <GlassInput
              label="Admin Audit Notes"
              placeholder="e.g. Verified invoice #INV-2026-091"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-2">
              <GlassButton size="sm" variant="glass" onClick={() => setEditing(null)}>
                Cancel
              </GlassButton>
              <GlassButton size="sm" variant="primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Apply Plan & Verify'}
              </GlassButton>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
