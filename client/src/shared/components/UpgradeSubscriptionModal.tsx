import {
  AlertTriangle,
  Building2,
  Check,
  Crown,
  Eye,
  PackagePlus,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { useAuth } from '@/features/auth/useAuth';
import { subscriptionGateway } from '@/shared/api/subscriptionGateway';
import type { QuotaType } from '@/shared/contracts/common';
import {
  SUBSCRIPTION_PLANS,
  type PaidSubscriptionTier,
  type SubscriptionPlanSpec,
  type SubscriptionSummary,
} from '@/shared/contracts/subscription';
import { cn } from '@/shared/utils/cn';

interface UpgradeSubscriptionModalProps {
  open: boolean;
  exhaustedQuota?: QuotaType | null;
  customReason?: string | null;
  onClose: () => void;
  onUpgraded?: (updated: SubscriptionSummary) => void;
  onNavigate: (to: string) => void;
}

const QUOTA_EXHAUSTED_COPY: Record<
  QuotaType,
  { title: string; subtitle: string }
> = {
  BUYER_LEAD: {
    title: 'Buyer Lead Posting Limit Exhausted',
    subtitle:
      'You have used all Buyer RFQ slots available on your current plan (Free Tier includes 10). Upgrade your subscription to post more buyer requirements.',
  },
  SUPPLIER_LEAD: {
    title: 'Supplier Lead Posting Limit Exhausted',
    subtitle:
      'You have used all Supplier Product slots on your current plan (Free Tier includes 1). Upgrade your subscription to publish additional products.',
  },
  COMPANY_CONTACT: {
    title: 'Company Contact Limit Exhausted',
    subtitle:
      'You have 0 company contact credits left (Free Tier includes 1 contact). Upgrade your plan to connect with more companies.',
  },
  COMPANY_VIEW: {
    title: 'Company View Credits Exhausted',
    subtitle:
      'Free Tier accounts include 0 company view/unlock credits. Upgrade your subscription to unlock full company profiles and direct contact details.',
  },
};

export function UpgradeSubscriptionModal({
  open,
  exhaustedQuota = null,
  customReason = null,
  onClose,
  onUpgraded,
  onNavigate,
}: UpgradeSubscriptionModalProps) {
  const { user, refreshUser } = useAuth();
  const [upgradingTier, setUpgradingTier] = useState<PaidSubscriptionTier | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const paidPlans = SUBSCRIPTION_PLANS.filter(
    (plan): plan is SubscriptionPlanSpec & { tier: PaidSubscriptionTier } => plan.tier !== 'FREE',
  );
  const subscription = user?.subscription;
  const alertCopy = exhaustedQuota ? QUOTA_EXHAUSTED_COPY[exhaustedQuota] : null;

  const handleUpgrade = async (tier: PaidSubscriptionTier) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setUpgradingTier(tier);
    try {
      const updated = await subscriptionGateway.upgradePlan({ tier });
      await refreshUser();
      setSuccessMessage(`${updated.planName} activated! Your new trade quotas are ready.`);
      onUpgraded?.(updated);
      window.setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to upgrade subscription right now.',
      );
    } finally {
      setUpgradingTier(null);
    }
  };

  const quotaSnapshot = [
    {
      label: 'Buyer Leads',
      icon: ShoppingBag,
      counter: subscription?.buyerLeads,
      colorClass: 'text-cyan-500',
    },
    {
      label: 'Supplier Leads',
      icon: PackagePlus,
      counter: subscription?.supplierLeads,
      colorClass: 'text-indigo-500',
    },
    {
      label: 'Company Contacts',
      icon: Building2,
      counter: subscription?.companyContacts,
      colorClass: 'text-emerald-500',
    },
    {
      label: 'Company Views',
      icon: Eye,
      counter: subscription?.companyViews,
      colorClass: 'text-amber-500',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-subscription-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />

      <div className="lg-glass-elevated lg-animate-fade-up relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <GlassBadge tone="warning">
                <Crown className="h-3 w-3" aria-hidden="true" />
                <span>Sofons Subscription Plans</span>
              </GlassBadge>
              {subscription && (
                <GlassBadge tone="primary">Current: {subscription.planName}</GlassBadge>
              )}
            </div>
            <h2
              id="upgrade-subscription-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-2xl"
            >
              Upgrade Your Trade Subscription
            </h2>
            <p className="text-xs text-[var(--lg-text-secondary)] sm:text-sm">
              Unlock additional Buyer RFQs, Supplier Product slots, Partner Contacts, and Full Company Views.
            </p>
          </div>

          <GlassButton size="sm" variant="ghost" aria-label="Close upgrade modal" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        {(alertCopy || customReason) && (
          <div className="mt-4 flex items-start gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-warning)]/40 bg-[var(--lg-status-warning-soft)] p-3.5 text-xs">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-status-warning)]"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold text-[var(--lg-text-primary)]">
                {alertCopy?.title ?? 'Subscription Limit Reached'}
              </p>
              <p className="leading-relaxed text-[var(--lg-text-secondary)]">
                {customReason || alertCopy?.subtitle}
              </p>
            </div>
          </div>
        )}

        {subscription && (
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {quotaSnapshot.map((item) => {
              const Icon = item.icon;
              const remaining = item.counter?.remaining ?? 0;
              const limit = item.counter?.limit ?? 0;
              return (
                <div
                  key={item.label}
                  className="lg-glass-input flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] text-[var(--lg-text-muted)]">{item.label}</p>
                    <p
                      className={cn(
                        'lg-tabular font-mono text-sm font-semibold',
                        remaining === 0
                          ? 'text-[var(--lg-status-danger)]'
                          : 'text-[var(--lg-text-primary)]',
                      )}
                    >
                      {remaining} / {limit} left
                    </p>
                  </div>
                  <Icon className={cn('h-4 w-4 shrink-0', item.colorClass)} aria-hidden="true" />
                </div>
              );
            })}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]"
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--lg-status-success)]"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {paidPlans.map((plan) => {
            const isBusy = upgradingTier === plan.tier;
            return (
              <div
                key={plan.tier}
                className={cn(
                  'relative flex flex-col justify-between rounded-[var(--lg-radius-lg)] border p-5 transition-all',
                  plan.recommended
                    ? 'border-[var(--lg-accent-primary)]/50 bg-[var(--lg-accent-primary-soft)]/25 shadow-[var(--lg-shadow-md)]'
                    : 'border-[var(--lg-border-glass)] bg-[var(--lg-surface-input)]/60',
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[var(--lg-text-primary)]">
                      {plan.name}
                    </h3>
                    {plan.recommended && (
                      <GlassBadge tone="primary">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>Popular</span>
                      </GlassBadge>
                    )}
                  </div>

                  <p className="mt-1.5 min-h-[34px] text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                    {plan.tagline}
                  </p>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="lg-tabular text-2xl font-bold text-[var(--lg-text-primary)]">
                      ₹{plan.monthlyPriceInr.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-[var(--lg-text-muted)]">
                      / mo (${plan.monthlyPriceUsd})
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2 border-t border-[var(--lg-border-subtle)] pt-4 text-xs text-[var(--lg-text-secondary)]">
                    <li className="flex items-center justify-between">
                      <span>Buyer Leads</span>
                      <span className="font-mono font-semibold text-[var(--lg-text-primary)]">
                        +{plan.buyerLeads}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Supplier Leads</span>
                      <span className="font-mono font-semibold text-[var(--lg-text-primary)]">
                        +{plan.supplierLeads}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Company Contacts</span>
                      <span className="font-mono font-semibold text-[var(--lg-text-primary)]">
                        +{plan.companyContacts}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span>Company Views</span>
                      <span className="font-mono font-semibold text-[var(--lg-text-primary)]">
                        +{plan.companyViews}
                      </span>
                    </li>
                  </ul>
                </div>

                <GlassButton
                  variant={plan.recommended ? 'primary' : 'glass'}
                  className={cn('mt-5 w-full', plan.recommended && 'lg-glass-shine')}
                  disabled={upgradingTier !== null}
                  onClick={() => void handleUpgrade(plan.tier)}
                >
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isBusy ? 'Activating Plan...' : `Upgrade to ${plan.name}`}</span>
                </GlassButton>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lg-border-subtle)] pt-4 text-xs text-[var(--lg-text-muted)]">
          <span>
            Each new Buyer Lead, Supplier Lead, Company Contact, and Company View deducts 1 credit from your balance.
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/support');
            }}
            className="cursor-pointer font-semibold text-[var(--lg-accent-primary)] hover:underline"
          >
            Need custom enterprise limits? Contact Support →
          </button>
        </div>
      </div>
    </div>
  );
}
