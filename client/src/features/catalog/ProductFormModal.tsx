import { Plus, Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { ConfirmDeleteTooltipButton } from '@/shared/components/ConfirmDeleteTooltipButton';
import { ApiRequestError } from '@/shared/api/httpClient';
import {
  PRODUCT_CATEGORIES,
  UpsertProductRequestSchema,
  type ProductCurrency,
  type ProductSpec,
  type ProductStatus,
  type ProductUnit,
  type SupplierProduct,
  type UpsertProductPayload,
} from '@/shared/contracts/catalog';

interface ProductFormModalProps {
  initialProduct?: SupplierProduct | null;
  onClose: () => void;
  onSubmit: (payload: UpsertProductPayload) => Promise<void>;
}

const units: ProductUnit[] = ['kg', 'tons', 'liters', 'drums', 'units', 'boxes'];
const currencies: ProductCurrency[] = ['USD', 'INR', 'EUR'];

export function ProductFormModal({
  initialProduct,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const isEditing = Boolean(initialProduct);

  const [title, setTitle] = useState(initialProduct?.title ?? '');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [category, setCategory] = useState(
    initialProduct?.category ?? PRODUCT_CATEGORIES[0],
  );
  const [originCountry, setOriginCountry] = useState(initialProduct?.originCountry ?? 'India');
  const [hsCode, setHsCode] = useState(initialProduct?.hsCode ?? '');
  const [moq, setMoq] = useState(String(initialProduct?.moq ?? 100));
  const [unit, setUnit] = useState<ProductUnit>(initialProduct?.unit ?? 'kg');
  const [currency, setCurrency] = useState<ProductCurrency>(initialProduct?.currency ?? 'USD');
  const [minUnitPrice, setMinUnitPrice] = useState(String(initialProduct?.minUnitPrice ?? 10));
  const [maxUnitPrice, setMaxUnitPrice] = useState(String(initialProduct?.maxUnitPrice ?? 25));
  const [leadTimeDays, setLeadTimeDays] = useState(String(initialProduct?.leadTimeDays ?? 14));
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [specs, setSpecs] = useState<ProductSpec[]>(
    initialProduct?.specs.length
      ? initialProduct.specs
      : [{ key: 'CAS Number', value: '' }],
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAddSpec = () => {
    if (specs.length >= 12) return;
    setSpecs((prev) => [...prev, { key: '', value: '' }]);
  };

  const handleSpecChange = (idx: number, field: 'key' | 'value', val: string) => {
    setSpecs((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
  };

  const handleRemoveSpec = (idx: number) => {
    setSpecs((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitWithStatus = async (status: ProductStatus, event?: FormEvent) => {
    event?.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const cleanSpecs = specs.filter((s) => s.key.trim().length > 0 || s.value.trim().length > 0);

    const parsed = UpsertProductRequestSchema.safeParse({
      title,
      sku,
      category,
      description,
      moq,
      unit,
      minUnitPrice,
      maxUnitPrice,
      currency,
      leadTimeDays,
      originCountry,
      hsCode,
      specs: cleanSpecs,
      status,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      if (parsed.error.issues.some((i) => i.path[0] === 'specs')) {
        nextErrors.specs = 'Each specification row needs both a name and a value.';
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsed.data);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not save product. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="lg-glass-elevated relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="product-modal-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
            >
              {isEditing ? 'Edit Supplier Product' : 'Register New Product'}
            </h2>
            <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
              Add structured pricing, MOQ, and specifications for buyer discovery.
            </p>
          </div>
          <GlassButton size="sm" variant="ghost" aria-label="Close modal" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        {formError && (
          <div
            role="alert"
            className="mb-5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]"
          >
            {formError}
          </div>
        )}

        <form
          onSubmit={(e) => void submitWithStatus(initialProduct?.status ?? 'PUBLISHED', e)}
          className="space-y-5"
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <GlassInput
                label="Product Title"
                name="title"
                placeholder="e.g. Metformin Hydrochloride API (USP/EP)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={fieldErrors.title}
              />
            </div>
            <GlassInput
              label="SKU / Catalog Code"
              name="sku"
              placeholder="API-MET-500"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              error={fieldErrors.sku}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="product-category"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Category
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="lg-glass-input h-9 w-full px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <GlassInput
              label="Origin Country"
              name="originCountry"
              placeholder="India"
              value={originCountry}
              onChange={(e) => setOriginCountry(e.target.value)}
              error={fieldErrors.originCountry}
            />
            <GlassInput
              label="HS Code (Optional)"
              name="hsCode"
              placeholder="2925.29"
              value={hsCode}
              onChange={(e) => setHsCode(e.target.value)}
              error={fieldErrors.hsCode}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <GlassInput
              label="MOQ"
              name="moq"
              type="number"
              min={1}
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              error={fieldErrors.moq}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="product-unit"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Unit
              </label>
              <select
                id="product-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as ProductUnit)}
                className="lg-glass-input h-9 w-full px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="product-currency"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Currency
              </label>
              <select
                id="product-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as ProductCurrency)}
                className="lg-glass-input h-9 w-full px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {currencies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <GlassInput
              label="Min Price"
              name="minUnitPrice"
              type="number"
              min={0}
              step="0.01"
              value={minUnitPrice}
              onChange={(e) => setMinUnitPrice(e.target.value)}
              error={fieldErrors.minUnitPrice}
            />
            <GlassInput
              label="Max Price"
              name="maxUnitPrice"
              type="number"
              min={0}
              step="0.01"
              value={maxUnitPrice}
              onChange={(e) => setMaxUnitPrice(e.target.value)}
              error={fieldErrors.maxUnitPrice}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <GlassInput
              label="Lead Time (Days)"
              name="leadTimeDays"
              type="number"
              min={1}
              max={365}
              value={leadTimeDays}
              onChange={(e) => setLeadTimeDays(e.target.value)}
              error={fieldErrors.leadTimeDays}
            />
          </div>

          {/* Technical Specifications Builder */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]">
                Technical Specifications
              </span>
              <GlassButton size="sm" variant="glass" onClick={handleAddSpec}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Spec</span>
              </GlassButton>
            </div>

            <div className="space-y-2">
              {specs.map((spec, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    placeholder="Attribute (e.g. Pharmacopeia Grade)"
                    value={spec.key}
                    onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                    className="lg-glass-input col-span-5 h-9 px-3 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. USP / EP / WHO-GMP)"
                    value={spec.value}
                    onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                    className="lg-glass-input col-span-6 h-9 px-3 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  />
                  <div className="col-span-1 flex justify-end">
                    <ConfirmDeleteTooltipButton
                      ariaLabel="Remove spec row"
                      confirmTitle="Remove this specification?"
                      confirmDetail={spec.key ? `${spec.key}: ${spec.value}` : 'Specification row'}
                      onConfirm={() => handleRemoveSpec(idx)}
                    />
                  </div>
                </div>
              ))}
            </div>
            {fieldErrors.specs && (
              <p className="text-xs text-[var(--lg-status-danger)]">{fieldErrors.specs}</p>
            )}
          </div>

          <GlassTextarea
            label="Product Description"
            name="description"
            placeholder="Describe CAS number, purity/assay %, COA/DMF availability, drum packaging, and regulatory compliance..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={fieldErrors.description}
          />

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--lg-border-subtle)] pt-4">
            <GlassButton variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </GlassButton>
            <GlassButton
              variant="glass"
              disabled={submitting}
              onClick={() => void submitWithStatus('DRAFT')}
            >
              <span>Save Draft</span>
            </GlassButton>
            <GlassButton
              type="submit"
              variant="primary"
              className="lg-glass-shine"
              disabled={submitting}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save & Publish'
                    : 'Publish Product'}
              </span>
            </GlassButton>
          </div>
        </form>
      </div>
    </div>
  );
}
