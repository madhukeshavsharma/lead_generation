import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Flag,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  PauseCircle,
  Phone,
  Send,
  ShieldBan,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import {
  SendInquiryReplySchema,
  type DealStatus,
  type InquiryDecision,
  type InquiryReportReason,
  type TradeInquiry,
} from '@/shared/contracts/inquiries';
import { cn } from '@/shared/utils/cn';
import {
  getInitialsSafe,
  getInquiryPartnerDisplay,
  maskNameWithStars,
} from '@/shared/utils/maskIdentity';

interface InquiryChatPanelProps {
  inquiry: TradeInquiry | null;
  loading: boolean;
  onClose: () => void;
  onReply: (inquiryId: string, body: string) => Promise<void>;
  onDealStatusChange: (inquiryId: string, dealStatus: DealStatus) => Promise<void>;
  onDecision: (
    inquiryId: string,
    decision: Exclude<InquiryDecision, 'PENDING'>,
  ) => Promise<void>;
  onToggleBlock: (inquiryId: string, blocked: boolean) => Promise<void>;
  onReport: (inquiryId: string, reason: InquiryReportReason) => Promise<void>;
  onUnlockContact: (inquiryId: string) => Promise<void>;
  onViewCompany: (companyId: string) => void;
}

const REPORT_REASONS: Array<{ value: InquiryReportReason; label: string }> = [
  { value: 'SPAM', label: 'Unsolicited spam or bulk solicitation' },
  { value: 'FAKE_DOCUMENTATION', label: 'Unverified / suspicious COA or credentials' },
  { value: 'ABUSIVE_BEHAVIOR', label: 'Abusive or unprofessional conduct' },
  { value: 'OTHER', label: 'Other compliance concern' },
];

const DEAL_STATUS_META: Record<
  DealStatus,
  { label: string; tone: 'primary' | 'success' | 'danger' }
> = {
  ACTIVE: { label: 'Active', tone: 'primary' },
  DEAL_CLOSED: { label: 'Deal Closed', tone: 'success' },
  DEAL_DECLINED: { label: 'Deal Declined', tone: 'danger' },
};

function formatMessageTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function InquiryChatPanel({
  inquiry,
  loading,
  onClose,
  onReply,
  onDealStatusChange,
  onDecision,
  onToggleBlock,
  onReport,
  onUnlockContact,
  onViewCompany,
}: InquiryChatPanelProps) {
  const [replyBody, setReplyBody] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);
  const [showReportPanel, setShowReportPanel] = useState(false);
  const [selectedReason, setSelectedReason] = useState<InquiryReportReason>('SPAM');
  const [pendingDealStatus, setPendingDealStatus] = useState<
    Exclude<DealStatus, 'ACTIVE'> | null
  >(null);
  const [confirmContactUnlock, setConfirmContactUnlock] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!loading && inquiry) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [loading, inquiry, inquiry?.messages.length]);

  if (loading) {
    return (
      <aside
        aria-label="Loading conversation"
        aria-busy="true"
        className="lg-glass-elevated flex min-h-[540px] flex-col items-center justify-center gap-3 p-6 text-center lg:h-[648px]"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--lg-border-glass)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
            Loading conversation...
          </p>
          <p className="text-xs text-[var(--lg-text-muted)]">
            Syncing verified partner messages &amp; compliance log
          </p>
        </div>
      </aside>
    );
  }

  if (!inquiry) {
    return (
      <aside
        aria-label="Empty conversation panel"
        className="lg-glass-elevated flex min-h-[540px] flex-col items-center justify-center gap-4 p-8 text-center lg:h-[648px]"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--lg-border-glass)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
          <MessageSquareText className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="max-w-sm space-y-1.5">
          <h3 className="text-base font-semibold text-[var(--lg-text-primary)]">
            Select an Inquiry to View Conversation
          </h3>
          <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)]">
            Choose any partner card on the left to read messages, unlock full contact details, or
            update the deal status.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[var(--lg-text-muted)]">
          <span className="rounded-full border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-1">
            Accept / Hold / Decline incoming queries
          </span>
          <span className="rounded-full border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-1">
            Replies unlock after partner response
          </span>
        </div>
      </aside>
    );
  }

  const isDealFinalized = inquiry.dealStatus !== 'ACTIVE';
  const hasCounterpartyReply = inquiry.messages.some((msg) => msg.sender === 'COUNTERPARTY');
  const needsDecision =
    hasCounterpartyReply &&
    !inquiry.isBlocked &&
    inquiry.dealStatus === 'ACTIVE' &&
    (inquiry.responseDecision === 'PENDING' || inquiry.responseDecision === 'ON_HOLD');

  const canReply =
    hasCounterpartyReply &&
    !inquiry.isBlocked &&
    inquiry.responseDecision === 'ACCEPTED' &&
    inquiry.dealStatus === 'ACTIVE';

  async function runAction(key: string, fn: () => Promise<void>) {
    setActionError(null);
    setSubmittingAction(key);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update conversation.');
    } finally {
      setSubmittingAction(null);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!inquiry) return;
    setReplyError(null);
    const parsed = SendInquiryReplySchema.safeParse({ body: replyBody });
    if (!parsed.success) {
      setReplyError(parsed.error.issues[0]?.message ?? 'Enter a reply message');
      return;
    }

    const targetId = inquiry.id;
    await runAction('reply', async () => {
      await onReply(targetId, parsed.data.body);
      setReplyBody('');
    });
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!inquiry) return;
    const targetId = inquiry.id;
    await runAction('report', async () => {
      await onReport(targetId, selectedReason);
      setShowReportPanel(false);
    });
  }

  async function handleConfirmDealChange() {
    if (!inquiry || !pendingDealStatus) return;
    const targetId = inquiry.id;
    const nextStatus = pendingDealStatus;
    await runAction('deal-status', async () => {
      await onDealStatusChange(targetId, nextStatus);
      setPendingDealStatus(null);
    });
  }

  async function handleConfirmUnlockContact() {
    if (!inquiry) return;
    const targetId = inquiry.id;
    await runAction('unlock-contact', async () => {
      await onUnlockContact(targetId);
      setConfirmContactUnlock(false);
    });
  }

  const dealStatusMeta = DEAL_STATUS_META[inquiry.dealStatus];
  const busy = submittingAction !== null;
  const partner = getInquiryPartnerDisplay(inquiry);

  return (
    <aside
      aria-label="Inquiry conversation panel"
      className="lg-glass-elevated flex min-h-[540px] flex-col overflow-hidden shadow-[var(--lg-shadow-xl)] lg:h-[648px]"
    >
      {/* Top Conversation Header: Line 1 = Enquired Product, Line 2 = Person, Country, View Contact Details & Small Controls */}
      <div className="border-b border-[var(--lg-border-subtle)] px-5 py-3.5">
        <div className="space-y-2">
          {/* Line 1: Enquired product on top */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="min-w-0 flex-1 truncate text-base font-semibold text-[var(--lg-text-primary)]">
              {inquiry.subject}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close conversation"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Line 2: Masked or unlocked partner contact, country, View Contact Details (with Yes/No tooltip), Status, Report icon & Block icon */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-[var(--lg-text-secondary)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--lg-text-primary)]">
              <User className="h-3.5 w-3.5 text-[var(--lg-accent-primary)]" />
              {partner.contactLabel}
            </span>
            <span className="text-[var(--lg-text-muted)]">•</span>
            <span className="inline-flex items-center gap-1 text-[var(--lg-text-muted)]">
              <MapPin className="h-3 w-3" />
              {partner.locationLabel}
            </span>

            {!inquiry.contactUnlocked && (
              <div className="relative inline-block">
                <GlassButton
                  size="sm"
                  variant="glass"
                  disabled={busy}
                  onClick={() => setConfirmContactUnlock((prev) => !prev)}
                  className="!h-7 !px-2 !text-[11px] !gap-1"
                >
                  <Eye className="h-3 w-3" />
                  <span>View Contact Details</span>
                </GlassButton>

                {confirmContactUnlock && (
                  <div
                    role="alertdialog"
                    aria-labelledby="unlock-contact-confirm-title"
                    className="absolute left-0 top-full z-30 mt-2 w-72 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)] p-3 shadow-[var(--lg-shadow-lg)] backdrop-blur-xl"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 left-4 h-3 w-3 rotate-45 border-l border-t border-[var(--lg-border-glass)] bg-[var(--lg-surface-elevated)]"
                    />
                    <p
                      id="unlock-contact-confirm-title"
                      className="text-xs font-medium leading-relaxed text-[var(--lg-text-primary)]"
                    >
                      Are you sure? Viewing contact details will deduct from your subscription.
                    </p>
                    <div className="mt-2.5 flex items-center justify-end gap-1.5">
                      <GlassButton
                        size="sm"
                        variant="glass"
                        disabled={busy}
                        onClick={() => setConfirmContactUnlock(false)}
                        className="!h-7 !px-3 !text-[11px]"
                      >
                        No
                      </GlassButton>
                      <GlassButton
                        size="sm"
                        variant="primary"
                        disabled={busy}
                        onClick={() => void handleConfirmUnlockContact()}
                        className="!h-7 !px-3 !text-[11px]"
                      >
                        {submittingAction === 'unlock-contact' ? 'Loading...' : 'Yes'}
                      </GlassButton>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isDealFinalized ? (
              <select
                id="deal-status-select"
                aria-label="Deal status"
                value={pendingDealStatus ?? inquiry.dealStatus}
                disabled={busy}
                onChange={(e) => {
                  const next = e.target.value as DealStatus;
                  if (next === 'DEAL_CLOSED' || next === 'DEAL_DECLINED') {
                    setPendingDealStatus(next);
                  } else {
                    setPendingDealStatus(null);
                  }
                }}
                className="lg-glass-input h-7 rounded-[var(--lg-radius-sm)] px-2 text-[11px] font-medium text-[var(--lg-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
              >
                <option value="ACTIVE">Active</option>
                <option value="DEAL_CLOSED">Deal Closed</option>
                <option value="DEAL_DECLINED">Deal Declined</option>
              </select>
            ) : (
              <span
                data-deal-locked="true"
                className="inline-flex h-7 items-center gap-1 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-2 text-[11px] font-medium text-[var(--lg-text-muted)]"
                title="Final deal status cannot be changed"
              >
                <Lock className="h-3 w-3" />
                <span>{dealStatusMeta.label}</span>
              </span>
            )}

            <GlassButton
              size="sm"
              variant="glass"
              disabled={busy || inquiry.isReported}
              onClick={() => setShowReportPanel((prev) => !prev)}
              aria-label={inquiry.isReported ? 'Chat reported' : 'Report this chat'}
              title={inquiry.isReported ? 'Chat reported' : 'Report spam or issue in this chat'}
              className={cn(
                '!h-7 !w-7 !px-0',
                inquiry.isReported &&
                  'border-[var(--lg-status-warning)]/40 text-[var(--lg-status-warning)]',
              )}
            >
              <Flag className="h-3.5 w-3.5" />
            </GlassButton>

            <GlassButton
              size="sm"
              variant="glass"
              disabled={busy}
              onClick={() =>
                void runAction('block', () => onToggleBlock(inquiry.id, !inquiry.isBlocked))
              }
              aria-label={inquiry.isBlocked ? 'Unblock this chat' : 'Block this chat'}
              title={inquiry.isBlocked ? 'Unblock this chat' : 'Block this chat'}
              className={cn(
                '!h-7 !w-7 !px-0',
                inquiry.isBlocked
                  ? 'border-[var(--lg-status-danger)]/45 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]'
                  : 'hover:text-[var(--lg-status-danger)]',
              )}
            >
              {inquiry.isBlocked ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldBan className="h-3.5 w-3.5" />
              )}
            </GlassButton>

            {inquiry.isBlocked && <GlassBadge tone="danger">Blocked</GlassBadge>}
            {inquiry.isReported && <GlassBadge tone="warning">Reported</GlassBadge>}
          </div>
        </div>

        {/* Unlocked contact details strip (visible only after Yes confirmation) */}
        {inquiry.contactUnlocked && (
          <div
            data-contact-unlocked="true"
            className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2 text-xs text-[var(--lg-text-secondary)]"
          >
            <button
              type="button"
              data-company-link="true"
              onClick={() => onViewCompany(inquiry.counterpartyCompanyId)}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[var(--lg-accent-primary)] hover:underline"
              title={`Open dynamic profile for ${inquiry.counterpartyCompany} (${inquiry.counterpartyCompanyId})`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>{inquiry.counterpartyCompany}</span>
              {inquiry.counterpartyVerified && (
                <BadgeCheck className="h-3.5 w-3.5 text-[var(--lg-status-success)]" />
              )}
              <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
            </button>
            {inquiry.counterpartyEmail && (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3 text-[var(--lg-text-muted)]" />
                {inquiry.counterpartyEmail}
              </span>
            )}
            {inquiry.counterpartyPhone && (
              <span className="lg-tabular inline-flex items-center gap-1">
                <Phone className="h-3 w-3 text-[var(--lg-text-muted)]" />
                {inquiry.counterpartyPhone}
              </span>
            )}
            <span className="text-[var(--lg-text-muted)]">
              {inquiry.counterpartyLocation} · {inquiry.quantityLabel} · {inquiry.incoterms}
            </span>
          </div>
        )}

        {/* "Are you sure?" confirmation prompt before locking Deal Closed / Deal Declined */}
        {pendingDealStatus && !isDealFinalized && (
          <div
            role="alertdialog"
            aria-labelledby="deal-confirm-title"
            className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-warning)]/45 bg-[var(--lg-status-warning-soft)] px-3.5 py-2.5"
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <p
                id="deal-confirm-title"
                className="flex items-center gap-1.5 text-xs font-semibold text-[var(--lg-text-primary)]"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--lg-status-warning)]" />
                <span>
                  Are you sure you want to mark this as{' '}
                  {DEAL_STATUS_META[pendingDealStatus].label}?
                </span>
              </p>
              <p className="text-[11px] text-[var(--lg-text-secondary)]">
                Once set to {DEAL_STATUS_META[pendingDealStatus].label}, it is final and cannot be
                changed later.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <GlassButton
                size="sm"
                variant="glass"
                disabled={busy}
                onClick={() => setPendingDealStatus(null)}
              >
                Cancel
              </GlassButton>
              <GlassButton
                size="sm"
                variant="primary"
                disabled={busy}
                onClick={() => void handleConfirmDealChange()}
              >
                {submittingAction === 'deal-status' ? 'Saving...' : 'Yes, Confirm'}
              </GlassButton>
            </div>
          </div>
        )}

        {/* Inline Report User Form */}
        {showReportPanel && !inquiry.isReported && (
          <form
            onSubmit={handleSubmitReport}
            className="mt-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-warning)]/35 bg-[var(--lg-status-warning-soft)] p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--lg-status-warning)]">
                <AlertTriangle className="h-4 w-4" />
                <span>Report this chat ({partner.companyLabel}) to Sofons Trust &amp; Safety</span>
              </div>
              <button
                type="button"
                onClick={() => setShowReportPanel(false)}
                className="text-xs text-[var(--lg-text-muted)] hover:text-[var(--lg-text-primary)]"
              >
                Cancel
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="report-reason-select">
                Report reason
              </label>
              <select
                id="report-reason-select"
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value as InquiryReportReason)}
                className="lg-glass-input h-8 min-w-[220px] flex-1 rounded-[var(--lg-radius-sm)] px-2.5 text-xs text-[var(--lg-text-primary)]"
              >
                {REPORT_REASONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <GlassButton
                type="submit"
                size="sm"
                variant="primary"
                disabled={busy}
                className="bg-[var(--lg-status-warning)] text-slate-950 hover:brightness-105"
              >
                {submittingAction === 'report' ? 'Submitting...' : 'Submit Report'}
              </GlassButton>
            </div>
          </form>
        )}
      </div>

      {/* Chat Conversation Stream */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {actionError && (
          <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3 py-2 text-xs text-[var(--lg-status-danger)]">
            {actionError}
          </div>
        )}

        {inquiry.isReported && (
          <div className="flex items-center gap-2 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-warning)]/35 bg-[var(--lg-status-warning-soft)] px-3 py-2 text-xs text-[var(--lg-text-primary)]">
            <Flag className="h-3.5 w-3.5 shrink-0 text-[var(--lg-status-warning)]" />
            <span>
              You reported this chat ({inquiry.reportReason?.replace(/_/g, ' ') ?? 'Flagged'}). Our
              compliance team retains this conversation&apos;s records for verification.
            </span>
          </div>
        )}

        {inquiry.messages.map((message) => {
          const isYou = message.sender === 'YOU';
          const senderDisplay = isYou
            ? 'You'
            : inquiry.contactUnlocked
              ? message.senderName
              : maskNameWithStars(message.senderName);
          return (
            <div
              key={message.id}
              className={cn('flex items-end gap-2.5', isYou ? 'justify-end' : 'justify-start')}
            >
              {!isYou && (
                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--lg-border-glass)] bg-[var(--lg-surface-input)] text-[11px] font-semibold text-[var(--lg-text-secondary)]"
                >
                  {getInitialsSafe(message.senderName, Boolean(inquiry.contactUnlocked))}
                </div>
              )}

              <div
                className={cn(
                  'max-w-[82%] space-y-1 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed shadow-sm sm:max-w-[78%]',
                  isYou
                    ? 'rounded-br-sm border-[var(--lg-accent-primary)]/30 bg-[var(--lg-accent-primary-soft)] text-[var(--lg-text-primary)]'
                    : 'rounded-bl-sm border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] text-[var(--lg-text-primary)]',
                )}
              >
                <div className="flex items-center justify-between gap-4 text-[11px]">
                  <span className="font-semibold text-[var(--lg-text-secondary)]">
                    {senderDisplay}
                  </span>
                  <span className="lg-tabular text-[var(--lg-text-muted)]">
                    {formatMessageTime(message.sentAt)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-[var(--lg-text-primary)]">{message.body}</p>
              </div>

              {isYou && (
                <div
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--lg-accent-primary)]/30 bg-[var(--lg-accent-primary-soft)] text-[11px] font-semibold text-[var(--lg-accent-primary)]"
                >
                  YOU
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Triage + Reply Composer */}
      <div className="border-t border-[var(--lg-border-subtle)] bg-[var(--lg-surface-card)]/80 px-5 py-4">
        {needsDecision && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-accent-primary)]/30 bg-[var(--lg-accent-primary-soft)] px-3.5 py-2.5">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                {inquiry.responseDecision === 'ON_HOLD'
                  ? 'Response Currently On Hold'
                  : 'Incoming Message — Accept, Hold, or Decline'}
              </p>
              <p className="text-[11px] text-[var(--lg-text-secondary)]">
                {inquiry.responseDecision === 'ON_HOLD'
                  ? 'Accept this inquiry when ready to unlock replies, or decline to close.'
                  : 'Review the partner message above. Replies unlock once you accept.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <GlassButton
                size="sm"
                variant="primary"
                disabled={busy}
                onClick={() => void runAction('accept', () => onDecision(inquiry.id, 'ACCEPTED'))}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Accept</span>
              </GlassButton>
              <GlassButton
                size="sm"
                variant="glass"
                disabled={busy || inquiry.responseDecision === 'ON_HOLD'}
                onClick={() => void runAction('hold', () => onDecision(inquiry.id, 'ON_HOLD'))}
              >
                <PauseCircle className="h-3.5 w-3.5" />
                <span>{inquiry.responseDecision === 'ON_HOLD' ? 'On Hold' : 'Hold'}</span>
              </GlassButton>
              <GlassButton
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => void runAction('decline', () => onDecision(inquiry.id, 'DECLINED'))}
                className="border border-[var(--lg-status-danger)]/35 text-[var(--lg-status-danger)] hover:bg-[var(--lg-status-danger-soft)] hover:text-[var(--lg-status-danger)]"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Decline</span>
              </GlassButton>
            </div>
          </div>
        )}

        {inquiry.isBlocked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-danger)]/35 bg-[var(--lg-status-danger-soft)] px-4 py-3 text-xs text-[var(--lg-status-danger)]">
            <span className="inline-flex items-center gap-2 font-medium">
              <ShieldBan className="h-4 w-4 shrink-0" />
              This chat is blocked. Messaging is disabled for this conversation.
            </span>
            <GlassButton
              size="sm"
              variant="glass"
              disabled={busy}
              onClick={() => void runAction('unblock', () => onToggleBlock(inquiry.id, false))}
            >
              Unblock Chat
            </GlassButton>
          </div>
        ) : inquiry.dealStatus === 'DEAL_CLOSED' ? (
          <div className="flex items-center gap-2.5 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-success)]/35 bg-[var(--lg-status-success-soft)] px-4 py-3 text-xs text-[var(--lg-status-success)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="font-medium">
              Deal Closed — This status is final and cannot be changed.
            </span>
          </div>
        ) : inquiry.dealStatus === 'DEAL_DECLINED' ? (
          <div className="flex items-center gap-2.5 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-danger)]/35 bg-[var(--lg-status-danger-soft)] px-4 py-3 text-xs text-[var(--lg-status-danger)]">
            <XCircle className="h-4 w-4 shrink-0" />
            <span className="font-medium">
              Deal Declined — This status is final and cannot be changed.
            </span>
          </div>
        ) : !hasCounterpartyReply ? (
          <div className="flex items-center gap-2.5 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-4 py-3 text-xs text-[var(--lg-text-secondary)]">
            <Lock className="h-4 w-4 shrink-0 text-[var(--lg-status-warning)]" />
            <span>
              Reply disabled until{' '}
              <strong className="font-semibold text-[var(--lg-text-primary)]">
                {partner.companyLabel}
              </strong>{' '}
              responds to your inquiry.
            </span>
          </div>
        ) : inquiry.responseDecision === 'DECLINED' ? (
          <div className="flex items-center gap-2.5 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-danger)]/30 bg-[var(--lg-status-danger-soft)] px-4 py-3 text-xs text-[var(--lg-status-danger)]">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>You declined this incoming message. Replies are disabled.</span>
          </div>
        ) : inquiry.responseDecision !== 'ACCEPTED' ? (
          <div className="flex items-center gap-2.5 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-4 py-2.5 text-xs text-[var(--lg-text-muted)]">
            <Clock className="h-4 w-4 shrink-0 text-[var(--lg-accent-primary)]" />
            <span>Accept the incoming message above to enable sending a reply.</span>
          </div>
        ) : canReply ? (
          <form onSubmit={handleSendReply} className="space-y-2.5">
            <GlassTextarea
              label="Reply to Partner"
              name="replyBody"
              rows={2}
              value={replyBody}
              error={replyError ?? undefined}
              onChange={(e) => {
                setReplyBody(e.target.value);
                if (replyError) setReplyError(null);
              }}
              placeholder={`Write a commercial or compliance reply to ${partner.contactLabel}...`}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[var(--lg-text-muted)]">
                Verified Sofons trade channel — COA &amp; commercial terms logged.
              </span>
              <GlassButton type="submit" size="sm" variant="primary" disabled={busy}>
                <Send className="h-3.5 w-3.5" />
                <span>{submittingAction === 'reply' ? 'Sending...' : 'Send Reply'}</span>
              </GlassButton>
            </div>
          </form>
        ) : null}
      </div>
    </aside>
  );
}
