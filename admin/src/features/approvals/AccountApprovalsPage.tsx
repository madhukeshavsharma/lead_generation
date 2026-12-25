import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import { ConfirmTooltipButton } from '@/shared/components/ConfirmTooltipButton';
import type {
  AccountStatus,
  AdminAccountSummary,
  AdminCompanyDossier,
} from '@/shared/contracts/admin';
import { cn } from '@/shared/utils/cn';

interface AccountApprovalsPageProps {
  onNavigate: (to: string) => void;
}

export function AccountApprovalsPage({ onNavigate }: AccountApprovalsPageProps) {
  const [accounts, setAccounts] = useState<AdminAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | AccountStatus>('PENDING_VERIFICATION');
  const [search, setSearch] = useState('');
  const [selectedDossier, setSelectedDossier] = useState<AdminCompanyDossier | null>(null);
  const [loadingDossier, setLoadingDossier] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAccounts = async (nextStatus = statusFilter, nextSearch = search) => {
    setLoading(true);
    try {
      const rows = await adminGateway.listAccounts({
        accountStatus: nextStatus,
        q: nextSearch,
      });
      setAccounts(rows);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminGateway
      .listAccounts({ accountStatus: statusFilter, q: search })
      .then((rows) => {
        if (active) setAccounts(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, search]);

  const handleInspect = async (companyId: string) => {
    setLoadingDossier(true);
    try {
      const dossier = await adminGateway.getCompanyDossier(companyId);
      setSelectedDossier(dossier);
    } finally {
      setLoadingDossier(false);
    }
  };

  const handleStatusChange = async (companyId: string, accountStatus: AccountStatus, reason: string) => {
    await adminGateway.updateAccountStatus(companyId, { accountStatus, reason });
    setFeedback(
      accountStatus === 'ACTIVE'
        ? `Approved ${companyId} and provisioned Free Tier quotas.`
        : `Updated ${companyId} status to ${accountStatus}.`,
    );
    await loadAccounts();
    if (selectedDossier?.companyId === companyId) {
      await handleInspect(companyId);
    }
  };

  const handleReviewDoc = async (
    companyId: string,
    docId: string,
    status: 'VERIFIED' | 'REJECTED',
  ) => {
    await adminGateway.reviewKycDocument({
      companyId,
      docId,
      status,
      notes: status === 'VERIFIED' ? 'Document verified by admin.' : 'Document rejected during review.',
    });
    await handleInspect(companyId);
  };

  return (
    <AdminShell
      activeNav="approvals"
      title="Account Approvals & KYC"
      subtitle="Verify held registrations to activate Free Tier (10 Buyer, 1 Supplier, 1 Contact, 0 Views)"
      onNavigate={onNavigate}
    >
      <div className="space-y-4">
        <GlassCard className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5" role="tablist">
              {(
                [
                  { key: 'PENDING_VERIFICATION', label: 'Pending Hold' },
                  { key: 'ACTIVE', label: 'Verified Active' },
                  { key: 'SUSPENDED', label: 'Suspended' },
                  { key: 'ALL', label: 'All Accounts' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    'cursor-pointer rounded-[var(--lg-radius-sm)] px-3 py-1.5 text-xs font-medium transition-all',
                    statusFilter === tab.key
                      ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                      : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, ID, email..."
                className="lg-glass-input h-9 w-full pl-8 pr-3 text-xs"
              />
            </div>
          </div>
        </GlassCard>

        {feedback && (
          <div className="flex items-center justify-between gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] px-4 py-2.5 text-xs text-[var(--lg-status-success)]">
            <span className="font-medium">{feedback}</span>
            <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer underline">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {loading ? (
              <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                Loading verification queue...
              </GlassCard>
            ) : accounts.length === 0 ? (
              <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                No companies match the selected status filter.
              </GlassCard>
            ) : (
              accounts.map((acc) => {
                const selected = selectedDossier?.companyId === acc.companyId;
                return (
                  <GlassCard
                    key={acc.companyId}
                    className={cn(
                      'p-4 transition-all',
                      selected && 'ring-2 ring-[var(--lg-accent-primary)]/50',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                            {acc.companyId}
                          </span>
                          <GlassBadge
                            tone={
                              acc.accountStatus === 'ACTIVE'
                                ? 'success'
                                : acc.accountStatus === 'PENDING_VERIFICATION'
                                  ? 'warning'
                                  : 'danger'
                            }
                          >
                            {acc.accountStatus === 'PENDING_VERIFICATION'
                              ? 'Pending Hold'
                              : acc.accountStatus}
                          </GlassBadge>
                          <GlassBadge tone="primary">{acc.subscription.planName}</GlassBadge>
                        </div>

                        <h2 className="truncate text-base font-semibold text-[var(--lg-text-primary)]">
                          {acc.companyName}
                        </h2>
                        <p className="text-xs text-[var(--lg-text-secondary)]">
                          {acc.primaryUserName || 'No primary user'} •{' '}
                          {acc.primaryUserEmail || 'No email'}
                        </p>
                        <p className="text-[11px] text-[var(--lg-text-muted)]">
                          {acc.city ? `${acc.city}, ` : ''}
                          {acc.country || 'India'} • {acc.documentCount} KYC docs
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <GlassButton
                          size="sm"
                          variant="glass"
                          onClick={() => void handleInspect(acc.companyId)}
                        >
                          Inspect
                        </GlassButton>

                        {acc.accountStatus !== 'ACTIVE' ? (
                          <ConfirmTooltipButton
                            label="Verify & Activate"
                            confirmTitle="Verify and activate this organization?"
                            confirmDetail={`${acc.companyName} will unlock Free Tier (10 Buyer, 1 Supplier, 1 Contact, 0 Views).`}
                            confirmLabel="Yes, Verify"
                            variant="primary"
                            icon={<ShieldCheck className="h-3.5 w-3.5" />}
                            onConfirm={() =>
                              handleStatusChange(acc.companyId, 'ACTIVE', 'Verified by admin')
                            }
                          />
                        ) : (
                          <ConfirmTooltipButton
                            label="Hold / Suspend"
                            confirmTitle="Suspend or put this account on hold?"
                            confirmDetail={`${acc.companyName} will no longer be able to trade until reactivated.`}
                            confirmLabel="Yes, Suspend"
                            confirmTone="danger"
                            variant="glass"
                            onConfirm={() =>
                              handleStatusChange(acc.companyId, 'SUSPENDED', 'Suspended by admin')
                            }
                          />
                        )}
                      </div>
                    </div>
                  </GlassCard>
                );
              })
            )}
          </div>

          <div className="lg:col-span-5">
            {loadingDossier ? (
              <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                Loading organization dossier...
              </GlassCard>
            ) : !selectedDossier ? (
              <GlassCard className="flex min-h-[320px] flex-col items-center justify-center p-8 text-center">
                <Building2 className="h-9 w-9 text-[var(--lg-text-muted)]" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-[var(--lg-text-primary)]">
                  Select an organization to inspect
                </p>
                <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                  View GST, CIN, Drug License, uploaded certificates, and approve Free Tier access.
                </p>
              </GlassCard>
            ) : (
              <GlassCard variant="elevated" className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2 border-b border-[var(--lg-border-subtle)] pb-3">
                  <div>
                    <p className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                      {selectedDossier.companyId}
                    </p>
                    <h3 className="text-lg font-semibold text-[var(--lg-text-primary)]">
                      {selectedDossier.companyName}
                    </h3>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-[var(--lg-text-secondary)]">
                      {selectedDossier.primaryUserEmail && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {selectedDossier.primaryUserEmail}
                        </span>
                      )}
                      {selectedDossier.primaryUserPhone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {selectedDossier.primaryUserPhone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {selectedDossier.city || '—'},{' '}
                        {selectedDossier.country || 'India'}
                      </span>
                    </div>
                  </div>
                  <GlassBadge
                    tone={selectedDossier.accountStatus === 'ACTIVE' ? 'success' : 'warning'}
                  >
                    {selectedDossier.accountStatus}
                  </GlassBadge>
                </div>

                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="lg-glass-input p-2.5">
                    <dt className="text-[10px] text-[var(--lg-text-muted)]">GST / VAT</dt>
                    <dd className="mt-0.5 font-mono font-medium">
                      {selectedDossier.gstVatNumber || 'Not submitted'}
                    </dd>
                  </div>
                  <div className="lg-glass-input p-2.5">
                    <dt className="text-[10px] text-[var(--lg-text-muted)]">Drug License</dt>
                    <dd className="mt-0.5 font-mono font-medium">
                      {selectedDossier.drugLicenseNo || 'Not submitted'}
                    </dd>
                  </div>
                  <div className="lg-glass-input p-2.5">
                    <dt className="text-[10px] text-[var(--lg-text-muted)]">CIN / IEC</dt>
                    <dd className="mt-0.5 font-mono font-medium">
                      {selectedDossier.cinRegistrationNo || selectedDossier.iecCode || 'Not submitted'}
                    </dd>
                  </div>
                  <div className="lg-glass-input p-2.5">
                    <dt className="text-[10px] text-[var(--lg-text-muted)]">Segments</dt>
                    <dd className="mt-0.5 font-medium">
                      {selectedDossier.businessSegments.join(', ') || 'Pending'}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                    Compliance Documents ({selectedDossier.documents.length})
                  </p>
                  {selectedDossier.documents.length === 0 ? (
                    <p className="text-xs text-[var(--lg-text-muted)]">
                      No regulatory documents uploaded yet.
                    </p>
                  ) : (
                    selectedDossier.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="lg-glass-input flex flex-wrap items-center justify-between gap-2 p-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 font-medium text-[var(--lg-text-primary)]">
                            <FileText className="h-3.5 w-3.5 text-indigo-500" />
                            <span className="truncate">{doc.fileName}</span>
                          </p>
                          <p className="text-[10px] text-[var(--lg-text-muted)]">
                            {doc.docType} • {doc.certificateNumber || 'No cert#'} •{' '}
                            {doc.verificationStatus}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <GlassButton
                            size="sm"
                            variant="glass"
                            onClick={() =>
                              void handleReviewDoc(selectedDossier.companyId, doc.id, 'VERIFIED')
                            }
                            title="Verify document"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          </GlassButton>
                          <GlassButton
                            size="sm"
                            variant="glass"
                            onClick={() =>
                              void handleReviewDoc(selectedDossier.companyId, doc.id, 'REJECTED')
                            }
                            title="Reject document"
                          >
                            <XCircle className="h-3.5 w-3.5 text-rose-500" />
                          </GlassButton>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
                  {selectedDossier.accountStatus !== 'ACTIVE' ? (
                    <ConfirmTooltipButton
                      label="Approve & Provision Free Tier"
                      confirmTitle="Verify organization and activate Free Tier?"
                      confirmDetail="Grants 10 Buyer Leads, 1 Supplier Lead, 1 Company Contact, and 0 Company Views."
                      confirmLabel="Yes, Approve"
                      variant="primary"
                      icon={<Clock className="h-3.5 w-3.5" />}
                      onConfirm={() =>
                        handleStatusChange(selectedDossier.companyId, 'ACTIVE', 'Admin verified')
                      }
                    />
                  ) : (
                    <ConfirmTooltipButton
                      label="Move Back to Hold"
                      confirmTitle="Put account back in PENDING_VERIFICATION?"
                      confirmDetail="User will be blocked from trading until re-verified."
                      confirmLabel="Yes, Hold"
                      confirmTone="danger"
                      variant="glass"
                      onConfirm={() =>
                        handleStatusChange(
                          selectedDossier.companyId,
                          'PENDING_VERIFICATION',
                          'Re-verification hold',
                        )
                      }
                    />
                  )}
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
