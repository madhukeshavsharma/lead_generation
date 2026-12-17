import { Globe2, Layers, Pencil, Timer, X } from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import type { ProductStatus, SupplierProduct } from '@/shared/contracts/catalog';

interface ProductDetailModalProps {
  product: SupplierProduct;
  onClose: () => void;
  onEdit: (product: SupplierProduct) => void;
}

const statusTone: Record<ProductStatus, 'success' | 'neutral' | 'warning' | 'danger'> = {
  PUBLISHED: 'success',
  DRAFT: 'neutral',
  PAUSED: 'warning',
  ARCHIVED: 'danger',
};

export function ProductDetailModal({ product, onClose, onEdit }: ProductDetailModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div className="lg-glass-elevated relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <GlassBadge tone={statusTone[product.status]}>{product.status}</GlassBadge>
              <GlassBadge tone="supplier">{product.category}</GlassBadge>
              <span className="font-mono text-xs text-[var(--lg-text-muted)]">
                SKU: {product.sku}
              </span>
            </div>
            <h2
              id="detail-modal-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
            >
              {product.title}
            </h2>
          </div>

          <GlassButton size="sm" variant="ghost" aria-label="Close detail view" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
          {product.description}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="lg-glass-input p-3">
            <dt className="text-[11px] text-[var(--lg-text-muted)]">Price Range</dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {product.currency} {product.minUnitPrice}–{product.maxUnitPrice}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="text-[11px] text-[var(--lg-text-muted)]">MOQ</dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {product.moq} {product.unit}
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <Timer className="h-3 w-3" />
              <span>Lead Time</span>
            </dt>
            <dd className="lg-tabular mt-0.5 font-mono text-xs font-semibold text-[var(--lg-text-primary)]">
              {product.leadTimeDays} days
            </dd>
          </div>
          <div className="lg-glass-input p-3">
            <dt className="flex items-center gap-1 text-[11px] text-[var(--lg-text-muted)]">
              <Globe2 className="h-3 w-3" />
              <span>Origin</span>
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--lg-text-primary)]">
              {product.originCountry}
              {product.hsCode ? ` (${product.hsCode})` : ''}
            </dd>
          </div>
        </dl>

        {product.specs.length > 0 && (
          <div className="mt-6 space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Technical Specifications</span>
            </p>
            <div className="divide-y divide-[var(--lg-border-subtle)] rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]">
              {product.specs.map((spec, idx) => (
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
              onEdit(product);
            }}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Product</span>
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
