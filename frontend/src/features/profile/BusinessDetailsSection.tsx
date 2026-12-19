import {
  Award,
  Building2,
  Check,
  CheckCircle2,
  Download,
  FileBadge2,
  FileCheck2,
  FlaskConical,
  Save,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { useAuth } from '@/features/auth/useAuth';
import { authGateway } from '@/shared/api/authGateway';
import type { BusinessDetails, BusinessDocument } from '@/shared/contracts/auth';
import { cn } from '@/shared/utils/cn';

interface BusinessDetailsSectionProps {
  initialDetails?: BusinessDetails;
  onSaveBusinessDetails: (details: BusinessDetails) => Promise<void>;
}

const TRADE_ROLES = [
  'Manufacturer & Exporter',
  'API & Chemical Manufacturer',
  'Importer / Formulator Buyer',
  'Contract Manufacturer (CDMO)',
  'Authorized Distributor',
  'Trader / Merchant Exporter',
];

const ENTITY_TYPES = [
  'Private Limited',
  'Public Limited',
  'LLP / Partnership',
  'Sole Proprietorship',
  'Multinational Subsidiary',
];

const BUSINESS_CATEGORIES = ['Chemical', 'APIs', 'Pharma'] as const;

const REGULATORY_CERTIFICATIONS = [
  'WHO-GMP',
  'EU-GMP',
  'USFDA',
  'EDQM / CEP',
  'USDMF',
  'ISO 9001:2015',
  'ISO 14001',
  'REACH Registered',
  'GLP / ISO 17025',
  'HALAL / KOSHER',
];

const PHARMACOPEIA_GRADES = ['USP', 'EP', 'BP', 'IP', 'JP', 'ACS / Analytical'];

const INCOTERM_OPTIONS = ['EXW', 'FOB', 'CIF', 'CFR', 'DDP'];

const DOCUMENT_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'GMP_CERTIFICATE', label: 'WHO-GMP / EU-GMP Certificate' },
  { value: 'COA', label: 'Certificate of Analysis (COA)' },
  { value: 'MSDS', label: 'Material Safety Data Sheet (MSDS / SDS)' },
  { value: 'USDMF_CEP', label: 'USDMF / CEP Filing Confirmation' },
  { value: 'DRUG_LICENSE', label: 'Drug Manufacturing License (Form 25 / 28)' },
  { value: 'ISO_CERTIFICATE', label: 'ISO 9001 / ISO 14001 Certificate' },
  { value: 'IEC_GST_TAX', label: 'IEC / GSTIN / VAT Registration' },
  { value: 'REACH_CDSCO', label: 'REACH / CDSCO / TSCA Registration' },
  { value: 'QUALITY_NDA', label: 'Quality Agreement / Mutual NDA' },
];

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_INLINE_DATAURL_BYTES = 350 * 1024;

function getDocTypeLabel(value: string): string {
  return DOCUMENT_TYPE_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read selected file'));
    reader.readAsDataURL(file);
  });
}

function buildNormalizedDetails(raw?: BusinessDetails): BusinessDetails {
  return {
    tradeRole: raw?.tradeRole ?? 'Manufacturer & Exporter',
    legalEntityType: raw?.legalEntityType ?? 'Private Limited',
    yearEstablished: raw?.yearEstablished ?? '',
    website: raw?.website ?? '',
    gstVatNumber: raw?.gstVatNumber ?? '',
    cinRegistrationNo: raw?.cinRegistrationNo ?? '',
    iecCode: raw?.iecCode ?? '',
    dunsNumber: raw?.dunsNumber ?? '',
    drugLicenseNo: raw?.drugLicenseNo ?? '',
    cdscoReachNumber: raw?.cdscoReachNumber ?? '',
    plantAddress: raw?.plantAddress ?? '',
    businessSegments: (raw?.businessSegments ?? []).filter((cat): cat is string =>
      (BUSINESS_CATEGORIES as readonly string[]).includes(cat),
    ),
    certifications: raw?.certifications ?? [],
    pharmacopeiaGrades: raw?.pharmacopeiaGrades ?? [],
    incoterms: raw?.incoterms ?? [],
    annualCapacity: raw?.annualCapacity ?? '',
    cleanroomStandard: raw?.cleanroomStandard ?? '',
    packagingColdChain: raw?.packagingColdChain ?? '',
    primaryCasNumbers: raw?.primaryCasNumbers ?? '',
    documents: raw?.documents ?? [],
  };
}

export function BusinessDetailsSection({
  initialDetails,
  onSaveBusinessDetails,
}: BusinessDetailsSectionProps) {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState<BusinessDetails>(() => buildNormalizedDetails(initialDetails));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Document upload staging controls
  const [selectedDocType, setSelectedDocType] = useState<string>('GMP_CERTIFICATE');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleArrayValue = (
    field: 'businessSegments' | 'certifications' | 'pharmacopeiaGrades' | 'incoterms',
    value: string,
  ) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((item) => item !== value) : [...prev[field], value],
      };
    });
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      await onSaveBusinessDetails(form);
      setFeedback({
        type: 'success',
        text: 'Pharma & Chemical business details saved.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save business details.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setFeedback(null);
    setUploadingDoc(true);
    try {
      const addedDocs: BusinessDocument[] = [];
      for (const file of Array.from(files)) {
        if (file.size > MAX_UPLOAD_BYTES) {
          throw new Error(`"${file.name}" exceeds the 5 MB document size limit.`);
        }
        const dataUrl =
          file.size <= MAX_INLINE_DATAURL_BYTES ? await readAsDataUrl(file) : undefined;
        const uploaded = await authGateway.uploadDocument({
          docType: selectedDocType,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          certificateNumber: certificateNumber.trim(),
          expiryDate: expiryDate.trim(),
          ...(dataUrl ? { dataUrl } : {}),
        });
        addedDocs.push(uploaded);
      }

      setForm((prev) => ({
        ...prev,
        documents: [...addedDocs, ...prev.documents],
      }));
      await refreshUser();

      setCertificateNumber('');
      setExpiryDate('');
      setFeedback({
        type: 'success',
        text: `${addedDocs.length} compliance document${addedDocs.length > 1 ? 's' : ''} uploaded and saved.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Document upload failed.',
      });
    } finally {
      setUploadingDoc(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveDocument = async (docId: string) => {
    setFeedback(null);
    try {
      await authGateway.deleteDocument(docId);
      setForm((prev) => ({
        ...prev,
        documents: prev.documents.filter((doc) => doc.id !== docId),
      }));
      await refreshUser();
      setFeedback({ type: 'success', text: 'Document removed from business profile.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove document.',
      });
    }
  };

  const handleDownloadDocument = (doc: BusinessDocument) => {
    if (!doc.dataUrl) return;
    const link = document.createElement('a');
    link.href = doc.dataUrl;
    link.download = doc.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <GlassCard className="relative overflow-hidden p-6" id="business-details-section">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cyan-500 via-emerald-500 to-indigo-500"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-cyan-500 to-emerald-500 text-white shadow-sm">
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
              Pharma &amp; Chemical Business Details
            </h2>
            <p className="text-xs text-[var(--lg-text-secondary)]">
              Complete regulatory registrations, facility capabilities, CAS scope, and upload compliance documents.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <GlassBadge tone="buyer">{form.documents.length} Docs</GlassBadge>
          <GlassBadge tone="success">{form.certifications.length} Certs</GlassBadge>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          data-business-feedback="true"
          className={cn(
            'mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border px-3.5 py-2.5 text-xs',
            feedback.type === 'success'
              ? 'border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
              : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
          )}
        >
          {feedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="mt-5 space-y-6" noValidate>
        {/* 1. Corporate & Legal Registrations */}
        <div className="space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
            <Building2 className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
            <span>Corporate &amp; Trade Tax Registrations</span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="biz-trade-role"
                className="text-xs font-medium text-[var(--lg-text-secondary)]"
              >
                Trade Role
              </label>
              <select
                id="biz-trade-role"
                name="tradeRole"
                value={form.tradeRole}
                onChange={(e) => setForm((p) => ({ ...p, tradeRole: e.target.value }))}
                className="lg-glass-input h-9 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {TRADE_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="biz-entity-type"
                className="text-xs font-medium text-[var(--lg-text-secondary)]"
              >
                Legal Entity Type
              </label>
              <select
                id="biz-entity-type"
                name="legalEntityType"
                value={form.legalEntityType}
                onChange={(e) => setForm((p) => ({ ...p, legalEntityType: e.target.value }))}
                className="lg-glass-input h-9 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {ENTITY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <GlassInput
              label="Year Established"
              name="yearEstablished"
              placeholder="2016"
              value={form.yearEstablished}
              onChange={(e) => setForm((p) => ({ ...p, yearEstablished: e.target.value }))}
            />

            <GlassInput
              label="Company Website"
              name="website"
              placeholder="https://company.com"
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <GlassInput
              label="GSTIN / VAT / Tax ID"
              name="gstVatNumber"
              placeholder="29AABCA1234F1Z5"
              value={form.gstVatNumber}
              onChange={(e) => setForm((p) => ({ ...p, gstVatNumber: e.target.value }))}
            />
            <GlassInput
              label="CIN / Company Reg. No."
              name="cinRegistrationNo"
              placeholder="U24230KA2016PTC091234"
              value={form.cinRegistrationNo}
              onChange={(e) => setForm((p) => ({ ...p, cinRegistrationNo: e.target.value }))}
            />
            <GlassInput
              label="IEC / EORI Code"
              name="iecCode"
              placeholder="AAACA1234F"
              value={form.iecCode}
              onChange={(e) => setForm((p) => ({ ...p, iecCode: e.target.value }))}
            />
            <GlassInput
              label="D-U-N-S Number"
              name="dunsNumber"
              placeholder="65-042-8190"
              value={form.dunsNumber}
              onChange={(e) => setForm((p) => ({ ...p, dunsNumber: e.target.value }))}
            />
          </div>

          <GlassInput
            label="Manufacturing Plant / Registered Warehouse Address"
            name="plantAddress"
            placeholder="Plot No, Industrial Area, State / Canton, Postal Code, Country"
            value={form.plantAddress}
            onChange={(e) => setForm((p) => ({ ...p, plantAddress: e.target.value }))}
          />
        </div>

        {/* 2. Pharma & Chemical Licensing & Capabilities */}
        <div className="space-y-4 border-t border-[var(--lg-border-subtle)] pt-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
            <span>Pharma &amp; Chemical Licensing, Standards &amp; Capacity</span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <GlassInput
              label="Drug Manufacturing License No."
              name="drugLicenseNo"
              placeholder="Form 25 / 28 - KA-API-1048"
              value={form.drugLicenseNo}
              onChange={(e) => setForm((p) => ({ ...p, drugLicenseNo: e.target.value }))}
            />
            <GlassInput
              label="CDSCO / REACH / TSCA No."
              name="cdscoReachNumber"
              placeholder="CDSCO-API-2026-0881"
              value={form.cdscoReachNumber}
              onChange={(e) => setForm((p) => ({ ...p, cdscoReachNumber: e.target.value }))}
            />
            <GlassInput
              label="Annual Capacity / Scale"
              name="annualCapacity"
              placeholder="120 MT/year · Lab to Multi-Ton"
              value={form.annualCapacity}
              onChange={(e) => setForm((p) => ({ ...p, annualCapacity: e.target.value }))}
            />
            <GlassInput
              label="Cleanroom & Reactor Standard"
              name="cleanroomStandard"
              placeholder="ISO Class 8 · SS316 & GL Reactors"
              value={form.cleanroomStandard}
              onChange={(e) => setForm((p) => ({ ...p, cleanroomStandard: e.target.value }))}
            />
          </div>

          {/* Business Categories */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--lg-text-secondary)]">
              Business Categories
            </p>
            <div className="flex flex-wrap gap-1.5">
              {BUSINESS_CATEGORIES.map((segment) => {
                const selected = form.businessSegments.includes(segment);
                return (
                  <button
                    key={segment}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleArrayValue('businessSegments', segment)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                      selected
                        ? 'border-sky-500/50 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : 'border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 text-[var(--lg-text-secondary)] hover:border-[var(--lg-accent-primary)]/40',
                    )}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    <span>{segment}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quality & Regulatory Certifications */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--lg-text-secondary)]">
              <Award className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
              <span>Quality &amp; Regulatory Certifications</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REGULATORY_CERTIFICATIONS.map((cert) => {
                const selected = form.certifications.includes(cert);
                return (
                  <button
                    key={cert}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleArrayValue('certifications', cert)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                      selected
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 text-[var(--lg-text-secondary)] hover:border-emerald-500/40',
                    )}
                  >
                    {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                    <span>{cert}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pharmacopeia Grades & Incoterms */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--lg-text-secondary)]">
                Pharmacopeia &amp; Analytical Grades
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PHARMACOPEIA_GRADES.map((grade) => {
                  const selected = form.pharmacopeiaGrades.includes(grade);
                  return (
                    <button
                      key={grade}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleArrayValue('pharmacopeiaGrades', grade)}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition',
                        selected
                          ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                          : 'border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 text-[var(--lg-text-secondary)] hover:border-indigo-500/40',
                      )}
                    >
                      {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{grade}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--lg-text-secondary)]">
                Supported Trade Incoterms
              </p>
              <div className="flex flex-wrap gap-1.5">
                {INCOTERM_OPTIONS.map((term) => {
                  const selected = form.incoterms.includes(term);
                  return (
                    <button
                      key={term}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleArrayValue('incoterms', term)}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition',
                        selected
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          : 'border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 text-[var(--lg-text-secondary)] hover:border-amber-500/40',
                      )}
                    >
                      {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{term}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <GlassInput
            label="Packaging, Drum Formats & Cold-Chain Capability"
            name="packagingColdChain"
            placeholder="25 kg HDPE Drums, Fiber Drums, ISO Tanks, 2-8 C Cold-Chain"
            value={form.packagingColdChain}
            onChange={(e) => setForm((p) => ({ ...p, packagingColdChain: e.target.value }))}
          />

          <GlassTextarea
            label="Key Products, Molecules & CAS Numbers"
            name="primaryCasNumbers"
            placeholder="e.g. 134523-03-8 (Atorvastatin Calcium), 1115-70-4 (Metformin HCl), 67-68-5 (DMSO)"
            value={form.primaryCasNumbers}
            onChange={(e) => setForm((p) => ({ ...p, primaryCasNumbers: e.target.value }))}
          />
        </div>

        {/* Save Business Details Button */}
        <div className="flex justify-end border-t border-[var(--lg-border-subtle)] pt-4">
          <GlassButton
            type="submit"
            variant="primary"
            data-save-business-details="true"
            className="lg-glass-shine"
            disabled={saving}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Saving Business Details...' : 'Save Business Details'}</span>
          </GlassButton>
        </div>
      </form>

      {/* 3. Compliance & Regulatory Document Upload */}
      <div className="mt-6 space-y-4 border-t border-[var(--lg-border-subtle)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
            <FileBadge2 className="h-3.5 w-3.5 text-fuchsia-500" aria-hidden="true" />
            <span>Compliance &amp; Regulatory Document Uploads</span>
          </div>
          <span className="text-[11px] text-[var(--lg-text-muted)]">
            PDF, PNG, JPG, DOCX, XLSX (max 5 MB per file)
          </span>
        </div>

        <div className="rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/55 p-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="biz-doc-type"
                className="text-xs font-medium text-[var(--lg-text-secondary)]"
              >
                Document Type
              </label>
              <select
                id="biz-doc-type"
                value={selectedDocType}
                onChange={(e) => setSelectedDocType(e.target.value)}
                className="lg-glass-input h-9 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <GlassInput
              label="Certificate / Reference No."
              name="certificateNumber"
              placeholder="e.g. WHO-GMP/KA/2026/0419"
              value={certificateNumber}
              onChange={(e) => setCertificateNumber(e.target.value)}
            />

            <GlassInput
              label="Valid Until / Expiry Date"
              name="expiryDate"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>

          <label
            htmlFor="business-doc-upload-input"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--lg-radius-md)] border border-dashed border-[var(--lg-accent-primary)]/45 bg-[var(--lg-surface-card)]/60 px-4 py-5 text-center transition hover:border-[var(--lg-accent-primary)] hover:bg-[var(--lg-accent-primary-soft)]/35"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-gradient-to-br from-sky-500/20 to-indigo-600/20 text-sky-500">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                {uploadingDoc
                  ? 'Uploading compliance document...'
                  : 'Click to choose Pharma / Chemical compliance document(s)'}
              </p>
              <p className="text-[11px] text-[var(--lg-text-muted)]">
                Upload COA, MSDS/SDS, WHO-GMP, USDMF, CEP, Drug License, ISO, or GST/IEC certificates
              </p>
            </div>
            <input
              ref={fileInputRef}
              id="business-doc-upload-input"
              data-business-doc-input="true"
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.csv"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>
        </div>

        {/* Uploaded Documents List */}
        {form.documents.length === 0 ? (
          <p className="py-3 text-center text-xs text-[var(--lg-text-muted)]">
            No compliance documents uploaded yet. Upload your GMP, COA, MSDS, or Drug License above.
          </p>
        ) : (
          <div className="space-y-2" data-business-doc-list="true">
            {form.documents.map((doc) => (
              <div
                key={doc.id}
                data-uploaded-doc-row={doc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/75 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-500">
                    <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                        {doc.fileName}
                      </p>
                      <GlassBadge tone="buyer" className="text-[10px]">
                        {getDocTypeLabel(doc.docType)}
                      </GlassBadge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--lg-text-muted)]">
                      <span className="font-mono">{formatFileSize(doc.sizeBytes)}</span>
                      {doc.certificateNumber && (
                        <>
                          <span>•</span>
                          <span className="font-mono text-[var(--lg-text-secondary)]">
                            Ref: {doc.certificateNumber}
                          </span>
                        </>
                      )}
                      {doc.expiryDate && (
                        <>
                          <span>•</span>
                          <span>Expires: {doc.expiryDate}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {doc.dataUrl && (
                    <button
                      type="button"
                      data-download-doc={doc.id}
                      onClick={() => handleDownloadDocument(doc)}
                      title={`Download ${doc.fileName}`}
                      aria-label={`Download ${doc.fileName}`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-card)] text-[var(--lg-text-secondary)] transition hover:border-sky-500/40 hover:text-sky-500"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    data-remove-doc={doc.id}
                    onClick={() => void handleRemoveDocument(doc.id)}
                    title={`Remove ${doc.fileName}`}
                    aria-label={`Remove ${doc.fileName}`}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-card)] text-[var(--lg-text-secondary)] transition hover:border-rose-500/40 hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </GlassCard>
  );
}
