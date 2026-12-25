import { Plus, Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { ConfirmDeleteTooltipButton } from '@/shared/components/ConfirmDeleteTooltipButton';
import { ApiRequestError } from '@/shared/api/httpClient';
import {
  UpsertRequirementRequestSchema,
  type BuyerRequirement,
  type Incoterms,
  type RequirementStatus,
  type RequirementUrgency,
  type UpsertRequirementPayload,
} from '@/shared/contracts/buyerCatalog';
import {
  PRODUCT_CATEGORIES,
  type ProductCurrency,
  type ProductSpec,
  type ProductUnit,
} from '@/shared/contracts/catalog';

interface RequirementFormModalProps {
  initialRequirement?: BuyerRequirement | null;
  onClose: () => void;
  onSubmit: (payload: UpsertRequirementPayload) => Promise<void>;
}

const units: ProductUnit[] = ['kg', 'tons', 'liters', 'drums', 'units', 'boxes'];
const currencies: ProductCurrency[] = ['USD', 'INR', 'EUR'];
const incotermOptions: Incoterms[] = ['FOB', 'CIF', 'EXW', 'DDP', 'DAP'];
const urgencyOptions: RequirementUrgency[] = ['STANDARD', 'PRIORITY', 'URGENT'];

export function RequirementFormModal({
  initialRequirement,
  onClose,
  onSubmit,
}: RequirementFormModalProps) {
  const isEditing = Boolean(initialRequirement);

  const [title, setTitle] = useState(initialRequirement?.title ?? '');
  const [referenceCode, setReferenceCode] = useState(
    initialRequirement?.referenceCode ?? '',
  );
  const [category, setCategory] = useState(
    initialRequirement?.category ?? PRODUCT_CATEGORIES[0],
  );
  const [deliveryCountry, setDeliveryCountry] = useState(
    initialRequirement?.deliveryCountry ?? 'India',
  );
  const [incoterms, setIncoterms] = useState<Incoterms>(initialRequirement?.incoterms ?? 'CIF');
  const [neededBy, setNeededBy] = useState(initialRequirement?.neededBy ?? '2027-02-01');
  const [urgency, setUrgency] = useState<RequirementUrgency>(
    initialRequirement?.urgency ?? 'STANDARD',
  );
  const [requiredQty, setRequiredQty] = useState(
    String(initialRequirement?.requiredQty ?? 500),
  );
  const [unit, setUnit] = useState<ProductUnit>(initialRequirement?.unit ?? 'kg');
  const [currency, setCurrency] = useState<ProductCurrency>(
    initialRequirement?.currency ?? 'USD',
  );
  const [targetUnitPrice, setTargetUnitPrice] = useState(
    String(initialRequirement?.targetUnitPrice ?? 25),
  );
  const [description, setDescription] = useState(initialRequirement?.description ?? '');
  const [requiredSpecs, setRequiredSpecs] = useState<ProductSpec[]>(
    initialRequirement?.requiredSpecs.length
      ? initialRequirement.requiredSpecs
      : [{ key: 'Grade / Standard', value: '' }],
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAddSpec = () => {
    if (requiredSpecs.length >= 12) return;
    setRequiredSpecs((prev) => [...prev, { key: '', value: '' }]);
  };

  const handleSpecChange = (idx: number, field: 'key' | 'value', val: string) => {
    setRequiredSpecs((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    );
  };

  const handleRemoveSpec = (idx: number) => {
    setRequiredSpecs((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitWithStatus = async (status: RequirementStatus, event?: FormEvent) => {
    event?.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const cleanSpecs = requiredSpecs.filter(
      (s) => s.key.trim().length > 0 || s.value.trim().length > 0,
    );

    const parsed = UpsertRequirementRequestSchema.safeParse({
      title,
      referenceCode,
      category,
      description,
      requiredQty,
      unit,
      targetUnitPrice,
      currency,
      neededBy,
      deliveryCountry,
      incoterms,
      urgency,
      requiredSpecs: cleanSpecs,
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
      if (parsed.error.issues.some((i) => i.path[0] === 'requiredSpecs')) {
        nextErrors.requiredSpecs = 'Each specification row needs both a name and a value.';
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
          : 'Could not save buying requirement. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="req-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div className="lg-glass-elevated relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2
              id="req-modal-title"
              className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
            >
              {isEditing ? 'Edit Buying Requirement' : 'Register Buying Need (RFQ)'}
            </h2>
            <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
              Specify target volume, delivery timeline, and technical requirements for suppliers.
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
          onSubmit={(e) => void submitWithStatus(initialRequirement?.status ?? 'OPEN', e)}
          className="space-y-5"
          noValidate
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <GlassInput
                label="Requirement Title"
                name="title"
                placeholder="e.g. Atorvastatin Calcium Trihydrate API (EP Grade)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={fieldErrors.title}
              />
            </div>
            <GlassInput
              label="RFQ Reference"
              name="referenceCode"
              placeholder="RFQ-2026-014"
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              error={fieldErrors.referenceCode}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="req-category"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Category
              </label>
              <select
                id="req-category"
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
              label="Delivery Country"
              name="deliveryCountry"
              placeholder="Germany"
              value={deliveryCountry}
              onChange={(e) => setDeliveryCountry(e.target.value)}
              error={fieldErrors.deliveryCountry}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="req-incoterms"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Incoterms
              </label>
              <select
                id="req-incoterms"
                value={incoterms}
                onChange={(e) => setIncoterms(e.target.value as Incoterms)}
                className="lg-glass-input h-9 w-full px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {incotermOptions.map((term) => (
                  <option key={term} value={term}>
                    {term}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
            <GlassInput
              label="Required Qty"
              name="requiredQty"
              type="number"
              min={1}
              value={requiredQty}
              onChange={(e) => setRequiredQty(e.target.value)}
              error={fieldErrors.requiredQty}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="req-unit"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Unit
              </label>
              <select
                id="req-unit"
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
                htmlFor="req-currency"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Currency
              </label>
              <select
                id="req-currency"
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
              label="Target Price"
              name="targetUnitPrice"
              type="number"
              min={0}
              step="0.01"
              value={targetUnitPrice}
              onChange={(e) => setTargetUnitPrice(e.target.value)}
              error={fieldErrors.targetUnitPrice}
            />

            <GlassInput
              label="Needed By"
              name="neededBy"
              type="date"
              value={neededBy}
              onChange={(e) => setNeededBy(e.target.value)}
              error={fieldErrors.neededBy}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="req-urgency"
                className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
              >
                Urgency
              </label>
              <select
                id="req-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as RequirementUrgency)}
                className="lg-glass-input h-9 w-full px-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {urgencyOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Required Specifications Builder */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]">
                Required Technical Specifications
              </span>
              <GlassButton size="sm" variant="glass" onClick={handleAddSpec}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Spec</span>
              </GlassButton>
            </div>

            <div className="space-y-2">
              {requiredSpecs.map((spec, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    placeholder="Attribute (e.g. Regulatory Filing)"
                    value={spec.key}
                    onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                    className="lg-glass-input col-span-5 h-9 px-3 text-[13px] placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  />
                  <input
                    type="text"
                    placeholder="Requirement (e.g. USDMF / CEP / COA)"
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
            {fieldErrors.requiredSpecs && (
              <p className="text-xs text-[var(--lg-status-danger)]">
                {fieldErrors.requiredSpecs}
              </p>
            )}
          </div>

          <GlassTextarea
            label="Sourcing Notes & Compliance Requirements"
            name="description"
            placeholder="Describe assay/purity tolerances, COA, DMF/WHO-GMP requirements, drum packaging, and cold-chain terms..."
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
                    : 'Publish Buy Need'}
              </span>
            </GlassButton>
          </div>
        </form>
      </div>
    </div>
  );
}
