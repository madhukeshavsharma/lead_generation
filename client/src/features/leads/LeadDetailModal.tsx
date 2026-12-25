import {
  Building2,
  CalendarClock,
  FlaskConical,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { ConnectActionWithTooltip } from '@/shared/components/ConnectActionWithTooltip';
import { FavoriteToggleButton } from '@/shared/components/FavoriteToggleButton';
import type { TradeLeadItem } from '@/shared/contracts/leads';

export type { TradeLeadItem };

interface LeadDetailModalProps {
  lead: TradeLeadItem;
  isAuthenticated: boolean;
  isSent?: boolean;
  isSending?: boolean;
  isFavorite?: boolean;
  isFavoriteBusy?: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onConfirmConnect: (lead: TradeLeadItem) => Promise<void>;
  onCancelConnect: (lead: TradeLeadItem) => void;
  onToggleFavorite?: (lead: TradeLeadItem) => Promise<void>;
}

export function LeadDetailModal({
  lead,
  isAuthenticated,
  isSent = false,
  isSending = false,
  isFavorite = false,
  isFavoriteBusy = false,
  onClose,
  onRequireAuth,
  onConfirmConnect,
  onCancelConnect,
  onToggleFavorite,
}: LeadDetailModalProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isBuyerNeed = lead.kind === 'BUYER_NEED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div className="lg-glass-elevated relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <GlassBadge tone={isBuyerNeed ? 'buyer' : 'supplier'}>
                {isBuyerNeed ? (
                  <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <PackageCheck className="h-3 w-3" aria-hidden="true" />
                )}
                <span>{isBuyerNeed ? 'Buyer Need (RFQ)' : 'Supplier Offer'}</span>
              </GlassBadge>
              <GlassBadge tone="neutral">{lead.category}</GlassBadge>
              {lead.verified && (
                <GlassBadge tone="success">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  <span>Verified Organization</span>
                </GlassBadge>
              )}
            </div>

            <h2
              id="lead-detail-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
            >
              {lead.title}
            </h2>
            <p className="font-mono text-xs text-[var(--lg-text-muted)]">
              CAS {lead.casNumber} • {lead.gradeOrFiling}
            </p>
          </div>

          <GlassButton size="sm" variant="ghost" aria-label="Close lead details" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
          {lead.summary}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="lg-glass-input p-3">
            <dt className="text-[11px] text-[var(--lg-text-muted)]">Volume / MOQ</dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {lead.quantityLabel}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <CalendarClock className="h-3 w-3" aria-hidden="true" />
              <span>Timeline</span>
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--lg-text-primary)]">
              {lead.timeline}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              <span>Corridor</span>
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--lg-text-primary)]">
              {lead.location}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <Building2 className="h-3 w-3" aria-hidden="true" />
              <span>Trade Terms</span>
            </dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {lead.incoterms}
            </dd>
          </div>
        </dl>

        <div className="mt-6">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Technical &amp; Compliance Highlights</span>
          </h3>
          <ul className="mt-2.5 space-y-2">
            {lead.highlights.map((item) => (
              <li
                key={item}
                className="lg-glass-input flex items-center gap-2 px-3 py-2 text-xs text-[var(--lg-text-secondary)]"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lg-accent-primary)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lg-border-subtle)] pt-4">
          <p className="text-xs text-[var(--lg-text-muted)]">
            {isSent
              ? 'Connection request sent to this trade partner.'
              : isAuthenticated
                ? 'Confirm to send a verified connection request to this partner.'
                : 'Sign in or create a free Sofons account to respond directly.'}
          </p>
          <div className="flex items-center gap-2">
            {onToggleFavorite && (
              <FavoriteToggleButton
                isFavorite={isFavorite}
                busy={isFavoriteBusy}
                size="md"
                showLabel
                onToggle={() => void onToggleFavorite(lead)}
              />
            )}
            <GlassButton size="sm" variant="ghost" onClick={onClose}>
              Close
            </GlassButton>
            <ConnectActionWithTooltip
              state={isSent ? 'sent' : isSending ? 'sending' : 'connect'}
              confirmOpen={confirmOpen}
              confirmTitle="Are you sure you want to contact this company?"
              confirmDetail={`${lead.partnerCompany} (${lead.location})`}
              connectLabel={isAuthenticated ? 'Connect' : 'Connect on Sofons'}
              align="right"
              buttonSize="sm"
              onTrigger={() => {
                if (!isAuthenticated) {
                  onClose();
                  onRequireAuth();
                  return;
                }
                setConfirmOpen((prev) => !prev);
              }}
              onConfirmYes={() => {
                setConfirmOpen(false);
                void onConfirmConnect(lead);
              }}
              onConfirmNo={() => {
                setConfirmOpen(false);
                onCancelConnect(lead);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
