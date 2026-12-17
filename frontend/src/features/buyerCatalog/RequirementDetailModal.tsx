import { Calendar, Globe2, Layers, Pencil, X } from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import type {
  BuyerRequirement,
  RequirementStatus,
  RequirementUrgency,
} from '@/shared/contracts/buyerCatalog';

interface RequirementDetailModalProps {
  requirement: BuyerRequirement;
  onClose: () => void;
  onEdit: (requirement: BuyerRequirement) => void;
}

const statusTone: Record<RequirementStatus, 'success' | 'neutral' | 'warning' | 'danger' | 'buyer'> = {
  OPEN: 'success',
  DRAFT: 'neutral',
  IN_REVIEW: 'buyer',
  AWARDED: 'success',
  CLOSED: 'danger',
};

const urgencyTone: Record<RequirementUrgency, 'neutral' | 'warning' | 'danger'> = {
  STANDARD: 'neutral',
  PRIORITY: 'warning',
  URGENT: 'danger',
};

export function RequirementDetailModal({
  requirement,
  onClose,
  onEdit,
}: RequirementDetailModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="req-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div className="lg-glass-elevated relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <GlassBadge tone={statusTone[requirement.status]}>{requirement.status}</GlassBadge>
              <GlassBadge tone={urgencyTone[requirement.urgency]}>{requirement.urgency}</GlassBadge>
              <GlassBadge tone="buyer">{requirement.category}</GlassBadge>
              <span className="font-mono text-xs text-[var(--lg-text-muted)]">
                {requirement.referenceCode}
              </span>
            </div>
            <h2
              id="req-detail-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
            >
              {requirement.title}
            </h2>
          </div>

          <GlassButton size="sm" variant="ghost" aria-label="Close detail view" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
          {requirement.description}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="lg-glass-input p-3">
            <dt className="text-[11px] text-[var(--lg-text-muted)]">Required Volume</dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {requirement.requiredQty.toLocaleString()} {requirement.unit}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="text-[11px] text-[var(--lg-text-muted)]">Target Unit Price</dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {requirement.currency} {requirement.targetUnitPrice}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <Calendar className="h-3 w-3" />
              <span>Needed By</span>
            </dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {requirement.neededBy}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <Globe2 className="h-3 w-3" />
              <span>Destination</span>
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--lg-text-primary)]">
              {requirement.deliveryCountry} ({requirement.incoterms})
            </dd>
          </div>
        </dl>

        {requirement.requiredSpecs.length > 0 && (
          <div className="mt-6 space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Required Specifications</span>
            </p>
            <div className="divide-y divide-[var(--lg-border-subtle)] rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]">
              {requirement.requiredSpecs.map((spec, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 px-3.5 py-2 text-xs">
                  <span className="text-[var(--lg-text-secondary)]">{spec.key}</span>
                  <span className="font-medium text-[var(--lg-text-primary)]">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5 border-t border-[var(--lg-border-subtle)] pt-4">
          <GlassButton variant="glass" onClick={onClose}>
            Close
          </GlassButton>
          <GlassButton
            variant="primary"
            onClick={() => {
              onClose();
              onEdit(requirement);
            }}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Requirement</span>
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
