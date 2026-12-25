import {
  ArrowRight,
  Box,
  Building2,
  CheckCircle2,
  Clock,
  Crown,
  LifeBuoy,
  ShieldAlert,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import type { AdminOverviewMetrics } from '@/shared/contracts/admin';
import { cn } from '@/shared/utils/cn';

interface AdminOverviewPageProps {
  onNavigate: (to: string) => void;
}

export function AdminOverviewPage({ onNavigate }: AdminOverviewPageProps) {
  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminGateway
      .getOverview()
      .then((res) => {
        if (active) setMetrics(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    {
      label: 'Pending Verification Hold',
      value: metrics?.pendingVerificationCount ?? 0,
      detail: 'New signups awaiting admin approval',
      icon: Clock,
      gradient: 'from-amber-500 to-orange-500',
      route: '/approvals',
      tone: 'warning' as const,
    },
    {
      label: 'Active Verified Companies',
      value: metrics?.activeCompaniesCount ?? 0,
      detail: `${metrics?.totalCompanies ?? 0} total organizations`,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
      route: '/companies',
      tone: 'success' as const,
    },
    {
      label: 'Free vs Paid Tiers',
      value: `${metrics?.freeTierCount ?? 0} / ${metrics?.paidTierCount ?? 0}`,
      detail: 'Free Tier (10B/1S/1C/0V) vs Upgraded',
      icon: Crown,
      gradient: 'from-indigo-500 to-violet-600',
      route: '/companies',
      tone: 'primary' as const,
    },
    {
      label: 'Published Supplier SKUs',
      value: metrics?.publishedProductsCount ?? 0,
      detail: `${metrics?.openRequirementsCount ?? 0} Open Buyer RFQs`,
      icon: Box,
      gradient: 'from-cyan-500 to-blue-600',
      route: '/listings',
      tone: 'buyer' as const,
    },
    {
      label: 'Reported Chats & Blocks',
      value: metrics?.reportedInquiriesCount ?? 0,
      detail: 'Inquiries flagged for Trust review',
      icon: ShieldAlert,
      gradient: 'from-rose-500 to-pink-600',
      route: '/moderation',
      tone: 'danger' as const,
    },
    {
      label: 'Open Support Tickets',
      value: metrics?.openSupportTicketsCount ?? 0,
      detail: `${metrics?.publicContactsCount ?? 0} public contact requests`,
      icon: LifeBuoy,
      gradient: 'from-sky-500 to-indigo-600',
      route: '/support',
      tone: 'primary' as const,
    },
  ];

  return (
    <AdminShell
      activeNav="overview"
      title="Platform Overview"
      subtitle="Live operations health, onboarding verification queue, subscriptions, and compliance"
      onNavigate={onNavigate}
      headerActions={
        <GlassButton
          size="sm"
          variant="primary"
          onClick={() => onNavigate('/approvals')}
        >
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Review Pending ({metrics?.pendingVerificationCount ?? 0})</span>
        </GlassButton>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <GlassCard
                key={card.label}
                interactive
                className="flex cursor-pointer flex-col justify-between p-5"
                onClick={() => onNavigate(card.route)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--lg-text-secondary)]">
                      {card.label}
                    </p>
                    <p className="lg-tabular mt-2 text-3xl font-bold tracking-tight text-[var(--lg-text-primary)]">
                      {loading ? '—' : card.value}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm',
                      card.gradient,
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--lg-border-subtle)] pt-3 text-xs">
                  <GlassBadge tone={card.tone}>{card.detail}</GlassBadge>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--lg-text-muted)]" aria-hidden="true" />
                </div>
              </GlassCard>
            );
          })}
        </div>

        <GlassCard className="p-5">
          <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
            Admin Onboarding &amp; Quota Baseline
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg-glass-input flex items-center gap-3 p-3">
              <Users className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--lg-text-primary)]">Verification Hold</p>
                <p className="text-[var(--lg-text-muted)]">All signups pause until approved</p>
              </div>
            </div>
            <div className="lg-glass-input flex items-center gap-3 p-3">
              <ShoppingBag className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--lg-text-primary)]">Free Buyer Leads: 10</p>
                <p className="text-[var(--lg-text-muted)]">Auto-granted on verification</p>
              </div>
            </div>
            <div className="lg-glass-input flex items-center gap-3 p-3">
              <Box className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--lg-text-primary)]">Free Supplier Leads: 1</p>
                <p className="text-[var(--lg-text-muted)]">1 SKU slot on Free Tier</p>
              </div>
            </div>
            <div className="lg-glass-input flex items-center gap-3 p-3">
              <Building2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--lg-text-primary)]">1 Contact / 0 Views</p>
                <p className="text-[var(--lg-text-muted)]">Paid upgrade expands company views</p>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </AdminShell>
  );
}
