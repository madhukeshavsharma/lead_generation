import {
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { ConnectActionWithTooltip } from '@/shared/components/ConnectActionWithTooltip';
import { ConfirmDeleteTooltipButton } from '@/shared/components/ConfirmDeleteTooltipButton';
import { FavoriteToggleButton } from '@/shared/components/FavoriteToggleButton';
import type { MatchStatus, TradeMatch } from '@/shared/contracts/matches';

interface MatchDetailModalProps {
  match: TradeMatch;
  isSending?: boolean;
  isFavorite?: boolean;
  isFavoriteBusy?: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: MatchStatus) => Promise<void>;
  onConfirmConnect: (match: TradeMatch) => Promise<void>;
  onCancelConnect: (match: TradeMatch) => void;
  onToggleFavorite?: (match: TradeMatch) => Promise<void>;
}

const statusTone: Record<MatchStatus, 'primary' | 'neutral' | 'success' | 'danger'> = {
  NEW: 'primary',
  VIEWED: 'neutral',
  CONTACTED: 'success',
  DISMISSED: 'danger',
};

export function MatchDetailModal({
  match,
  isSending = false,
  isFavorite = false,
  isFavoriteBusy = false,
  onClose,
  onStatusChange,
  onConfirmConnect,
  onCancelConnect,
  onToggleFavorite,
}: MatchDetailModalProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isForBuyer = match.direction === 'FOR_BUYER';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div className="lg-glass-elevated relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <GlassBadge tone="success">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span className="lg-tabular font-mono">{match.overallScore}% Match</span>
              </GlassBadge>
              <GlassBadge tone={isForBuyer ? 'buyer' : 'supplier'}>
                {isForBuyer ? 'Supplier Matches Your Need' : 'Buyer Matches Your Product'}
              </GlassBadge>
              <GlassBadge tone={statusTone[match.status]}>{match.status}</GlassBadge>
            </div>
            <h2
              id="match-detail-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
            >
              {match.counterpartyCompany}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--lg-text-secondary)]">
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{match.counterpartyLocation}</span>
              </span>
              {match.counterpartyVerified && (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--lg-status-success)]">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Verified Organization</span>
                </span>
              )}
              <span className="text-[var(--lg-text-muted)]">• {match.category}</span>
            </div>
          </div>

          <GlassButton size="sm" variant="ghost" aria-label="Close match detail" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        {/* Side-by-Side Comparison */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="lg-glass-input space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lg-accent-buyer)]">
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Buyer Requirement</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                {match.requirementRef}
              </span>
            </div>
            <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
              {match.requirementTitle}
            </p>
            <div className="grid grid-cols-2 gap-2 border-t border-[var(--lg-border-subtle)] pt-2.5 text-xs">
              <div>
                <p className="text-[11px] text-[var(--lg-text-muted)]">Required Qty</p>
                <p className="lg-tabular font-mono font-semibold text-[var(--lg-text-primary)]">
                  {match.requiredQty.toLocaleString()} {match.unit}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--lg-text-muted)]">Target Price</p>
                <p className="lg-tabular font-mono font-semibold text-[var(--lg-text-primary)]">
                  {match.currency} {match.targetUnitPrice}
                </p>
              </div>
            </div>
          </div>

          <div className="lg-glass-input space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--lg-accent-supplier)]">
                <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Supplier Product</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                {match.productSku}
              </span>
            </div>
            <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
              {match.productTitle}
            </p>
            <div className="grid grid-cols-2 gap-2 border-t border-[var(--lg-border-subtle)] pt-2.5 text-xs">
              <div>
                <p className="text-[11px] text-[var(--lg-text-muted)]">MOQ / Lead Time</p>
                <p className="lg-tabular font-mono font-semibold text-[var(--lg-text-primary)]">
                  {match.productMoq.toLocaleString()} • {match.leadTimeDays}d
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--lg-text-muted)]">Unit Price Range</p>
                <p className="lg-tabular font-mono font-semibold text-[var(--lg-text-primary)]">
                  {match.currency} {match.productMinPrice}–{match.productMaxPrice}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Weighted Compatibility Breakdown */}
        <div className="mt-6 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
            Compatibility Breakdown
          </p>
          {match.factors.map((factor) => (
            <div key={factor.label} className="lg-glass-input space-y-2 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[var(--lg-text-primary)]">
                    {factor.label}
                  </span>
                  <span className="ml-2 text-[11px] text-[var(--lg-text-muted)]">
                    (Weight: {factor.weight}%)
                  </span>
                </div>
                <span className="lg-tabular font-mono font-semibold text-[var(--lg-accent-primary)]">
                  {factor.score}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={factor.label}
                aria-valuenow={factor.score}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 w-full overflow-hidden rounded-full border border-[var(--lg-border-subtle)] bg-[var(--lg-canvas-bg)]/60 p-[1px]"
              >
                <div
                  className="lg-progress-fill h-full rounded-full bg-gradient-to-r from-[var(--lg-accent-primary)] to-[var(--lg-accent-buyer)]"
                  style={{ width: `${factor.score}%` }}
                />
              </div>
              <p className="text-[11px] text-[var(--lg-text-secondary)]">{factor.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lg-border-subtle)] pt-4">
          {match.status === 'DISMISSED' ? (
            <GlassButton
              variant="ghost"
              onClick={() => {
                void onStatusChange(match.id, 'NEW').then(onClose);
              }}
            >
              <XCircle className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
              <span>Restore Match</span>
            </GlassButton>
          ) : (
            <ConfirmDeleteTooltipButton
              ariaLabel="Dismiss match"
              buttonLabel="Dismiss"
              buttonSize="md"
              align="left"
              confirmTitle="Dismiss this smart match?"
              confirmDetail={`${match.counterpartyCompany} (${match.overallScore}% compatibility)`}
              confirmLabel="Yes, Dismiss"
              pendingLabel="Dismissing..."
              icon={<XCircle className="h-4 w-4 text-[var(--lg-status-danger)]" aria-hidden="true" />}
              onConfirm={async () => {
                await onStatusChange(match.id, 'DISMISSED');
                onClose();
              }}
            />
          )}

          <div className="flex items-center gap-2.5">
            {onToggleFavorite && (
              <FavoriteToggleButton
                isFavorite={isFavorite}
                busy={isFavoriteBusy}
                size="md"
                showLabel
                onToggle={() => void onToggleFavorite(match)}
              />
            )}
            <GlassButton variant="glass" onClick={onClose}>
              Close
            </GlassButton>
            <ConnectActionWithTooltip
              state={match.status === 'CONTACTED' ? 'sent' : isSending ? 'sending' : 'connect'}
              confirmOpen={confirmOpen}
              confirmTitle="Are you sure you want to contact this company?"
              confirmDetail={`${match.counterpartyCompany} (${match.overallScore}% fit)`}
              showIcon
              align="right"
              buttonSize="md"
              stateAttr="data-match-connect-state"
              onTrigger={() => setConfirmOpen((prev) => !prev)}
              onConfirmYes={() => {
                setConfirmOpen(false);
                void onConfirmConnect(match);
              }}
              onConfirmNo={() => {
                setConfirmOpen(false);
                onCancelConnect(match);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
