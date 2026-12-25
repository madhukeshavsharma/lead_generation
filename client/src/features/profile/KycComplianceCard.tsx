import {
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { ApiRequestError } from '@/shared/api/httpClient';
import { kycGateway } from '@/shared/api/kycGateway';
import type { AdminKycQueueItem, CompanyKycStatus } from '@/shared/contracts/kyc';
import { cn } from '@/shared/utils/cn';

function statusTone(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'VERIFIED') return 'success';
  if (status === 'PENDING' || status === 'PENDING_REVIEW') return 'warning';
  if (status === 'REJECTED') return 'danger';
  return 'neutral';
}

export function KycComplianceCard() {
  const [kyc, setKyc] = useState<CompanyKycStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitNotes, setSubmitNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Admin KYC Review Queue state
  const [showAdminQueue, setShowAdminQueue] = useState(false);
  const [adminQueue, setAdminQueue] = useState<AdminKycQueueItem[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const loadKycStatus = useCallback(async () => {
    setLoading(true);
    try {
      const data = await kycGateway.getKycStatus();
      setKyc(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to fetch company KYC status.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    kycGateway
      .getKycStatus()
      .then((data) => {
        if (active) setKyc(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Unable to fetch company KYC status.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmitKyc = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      const updated = await kycGateway.submitKyc({ notes: submitNotes.trim() });
      setKyc(updated);
      setSubmitNotes('');
      setFeedback({
        type: 'success',
        text: 'KYC dossier submitted for compliance verification review.',
      });
      if (showAdminQueue) {
        void loadAdminQueue();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit KYC for verification.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const loadAdminQueue = useCallback(async () => {
    setAdminLoading(true);
    setAdminError(null);
    try {
      const rows = await kycGateway.listAdminKycQueue();
      setAdminQueue(rows);
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 403) {
        setAdminError('Administrator privileges are required to access the platform-wide KYC review queue.');
      } else {
        setAdminError(err instanceof Error ? err.message : 'Unable to load Admin KYC queue.');
      }
    } finally {
      setAdminLoading(false);
    }
  }, []);

  const handleToggleAdminQueue = () => {
    const next = !showAdminQueue;
    setShowAdminQueue(next);
    if (next) {
      void loadAdminQueue();
    }
  };

  const handleReviewDoc = async (docId: string, status: 'VERIFIED' | 'REJECTED') => {
    if (!kyc) return;
    setBusyActionId(docId);
    setAdminError(null);
    try {
      await kycGateway.reviewDocument(kyc.companyId, docId, {
        status,
        notes: status === 'VERIFIED' ? 'Certificate verified by compliance desk.' : 'Please upload an updated certificate.',
      });
      await loadKycStatus();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to update document review status.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleVerifyCompany = async (companyId: string, verified: boolean) => {
    setBusyActionId(companyId);
    setAdminError(null);
    try {
      await kycGateway.verifyCompany(companyId, {
        verified,
        notes: verified ? 'Organization KYC checks completed.' : 'Verification declined pending updated filings.',
      });
      await Promise.all([loadKycStatus(), loadAdminQueue()]);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to update company verification.');
    } finally {
      setBusyActionId(null);
    }
  };

  return (
    <GlassCard className="relative overflow-hidden p-6" id="kyc-compliance-section">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-[var(--lg-radius-sm)] text-white shadow-sm',
              kyc?.verified
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                : 'bg-gradient-to-br from-amber-500 to-orange-600',
            )}
          >
            {kyc?.verified ? (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
              Organization KYC &amp; Compliance Verification
            </h2>
            <p className="text-xs text-[var(--lg-text-secondary)]">
              Track regulatory verification across your uploaded WHO-GMP, COA, MSDS, and Drug License filings.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {kyc && (
            <GlassBadge tone={statusTone(kyc.kycStatus)}>
              {kyc.kycStatus.replace(/_/g, ' ')}
            </GlassBadge>
          )}
          <GlassButton size="sm" variant="glass" onClick={() => void loadKycStatus()}>
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} aria-hidden="true" />
            <span>Sync</span>
          </GlassButton>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={cn(
            'mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border px-3.5 py-2.5 text-xs',
            feedback.type === 'success'
              ? 'border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
              : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {kyc && (
        <div className="mt-5 space-y-5">
          {/* Document Verification Table */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
              Document Verification Status ({kyc.documents.length})
            </p>

            {kyc.documents.length === 0 ? (
              <div className="rounded-[var(--lg-radius-sm)] border border-dashed border-[var(--lg-border-glass)] bg-[var(--lg-surface-input)]/50 p-4 text-xs text-[var(--lg-text-secondary)]">
                Upload at least one compliance certificate (WHO-GMP, COA, MSDS, or Drug License) in the Business Details section above before submitting KYC.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {kyc.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="lg-glass-input flex flex-col justify-between gap-2 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <FileCheck2 className="h-4 w-4 shrink-0 text-[var(--lg-accent-primary)]" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                            {doc.fileName}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                            {doc.docType}
                            {doc.certificateNumber ? ` · ${doc.certificateNumber}` : ''}
                          </p>
                        </div>
                      </div>
                      <GlassBadge tone={statusTone(doc.verificationStatus)}>
                        {doc.verificationStatus}
                      </GlassBadge>
                    </div>
                    {doc.reviewNotes && (
                      <p className="text-[11px] text-[var(--lg-text-secondary)]">
                        Review note: {doc.reviewNotes}
                      </p>
                    )}
                    {showAdminQueue && !adminError && (
                      <div className="flex items-center gap-1.5 border-t border-[var(--lg-border-subtle)] pt-2">
                        <GlassButton
                          size="sm"
                          variant="glass"
                          disabled={busyActionId === doc.id}
                          onClick={() => void handleReviewDoc(doc.id, 'VERIFIED')}
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                          <span>Verify Doc</span>
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          disabled={busyActionId === doc.id}
                          onClick={() => void handleReviewDoc(doc.id, 'REJECTED')}
                        >
                          <XCircle className="h-3 w-3 text-rose-500" />
                          <span>Reject</span>
                        </GlassButton>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit KYC Action */}
          <div className="rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/60 p-4">
            <GlassTextarea
              label="KYC Submission Notes (Optional)"
              placeholder="Mention key GMP, CEP/USDMF, or Drug Manufacturing License filings for reviewer attention..."
              value={submitNotes}
              onChange={(e) => setSubmitNotes(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleToggleAdminQueue}
                className="cursor-pointer text-xs font-medium text-[var(--lg-accent-primary)] hover:underline"
              >
                {showAdminQueue ? 'Hide Compliance Admin Queue' : 'Open Compliance Admin Queue'}
              </button>

              <GlassButton
                variant="primary"
                className="lg-glass-shine"
                disabled={submitting || kyc.documents.length === 0}
                onClick={() => void handleSubmitKyc()}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Submitting...'
                    : kyc.kycStatus === 'PENDING_REVIEW'
                      ? 'Resubmit KYC Review'
                      : 'Submit KYC for Verification'}
                </span>
              </GlassButton>
            </div>
          </div>

          {/* Admin KYC Queue Console */}
          {showAdminQueue && (
            <div className="space-y-3 border-t border-[var(--lg-border-subtle)] pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-text-muted)]">
                  Admin Compliance Queue
                </h3>
                <GlassButton
                  size="sm"
                  variant="glass"
                  disabled={adminLoading}
                  onClick={() => void loadAdminQueue()}
                >
                  <RefreshCw className={cn('h-3 w-3', adminLoading && 'animate-spin')} />
                  <span>Reload Queue</span>
                </GlassButton>
              </div>

              {adminError ? (
                <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] p-3 text-xs text-[var(--lg-text-secondary)]">
                  {adminError}
                </div>
              ) : adminQueue.length === 0 ? (
                <p className="text-xs text-[var(--lg-text-muted)]">
                  No organizations pending review in the queue.
                </p>
              ) : (
                <div className="space-y-2">
                  {adminQueue.map((item) => (
                    <div
                      key={item.companyId}
                      className="lg-glass-input flex flex-wrap items-center justify-between gap-3 p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                            {item.companyName}
                          </p>
                          <GlassBadge tone={statusTone(item.kycStatus)}>
                            {item.kycStatus}
                          </GlassBadge>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-[var(--lg-text-muted)]">
                          {item.companyId} {item.country ? `· ${item.country}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <GlassButton
                          size="sm"
                          variant="glass"
                          disabled={busyActionId === item.companyId}
                          onClick={() => void handleVerifyCompany(item.companyId, true)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Verify Company</span>
                        </GlassButton>
                        <GlassButton
                          size="sm"
                          variant="ghost"
                          disabled={busyActionId === item.companyId}
                          onClick={() => void handleVerifyCompany(item.companyId, false)}
                        >
                          <XCircle className="h-3.5 w-3.5 text-rose-500" />
                          <span>Decline</span>
                        </GlassButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
}
