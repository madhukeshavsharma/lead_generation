import {
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { supportGateway } from '@/shared/api/supportGateway';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { APP_CONFIG } from '@/shared/contracts/common';
import {
  CreateSupportTicketSchema,
  type SupportCategory,
  type SupportPriority,
  type SupportTicket,
  type SupportTicketStatus,
} from '@/shared/contracts/support';
import { cn } from '@/shared/utils/cn';

interface SupportPageProps {
  onNavigate: (to: string) => void;
}

const CATEGORY_LABELS: Record<SupportCategory, string> = {
  SUBSCRIPTION_CREDITS: 'Subscription & Contact Credits',
  ACCOUNT_VERIFICATION: 'Account & GMP/ISO Verification',
  PARTNER_COMPLIANCE: 'Partner Compliance / Report Dispute',
  CATALOG_LEADS: 'Supplier / Buyer Catalog & Leads',
  TECHNICAL_ISSUE: 'Technical or Portal Issue',
};

const PRIORITY_META: Record<
  SupportPriority,
  { label: string; tone: 'neutral' | 'warning' | 'danger' }
> = {
  NORMAL: { label: 'Normal', tone: 'neutral' },
  HIGH: { label: 'High', tone: 'warning' },
  URGENT: { label: 'Urgent', tone: 'danger' },
};

const STATUS_META: Record<
  SupportTicketStatus,
  { label: string; tone: 'primary' | 'warning' | 'success' }
> = {
  OPEN: { label: 'Open', tone: 'primary' },
  IN_REVIEW: { label: 'In Review', tone: 'warning' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
};

const SUPPORT_FAQS = [
  {
    q: 'When are subscription credits deducted for View Contact Details?',
    a: 'Credits are only deducted after you click "View Contact Details" inside an inquiry and confirm "Yes". Revisiting an already unlocked partner inquiry never deducts a second credit.',
  },
  {
    q: 'Why is the reply box disabled on an outgoing inquiry?',
    a: 'To prevent unsolicited follow-ups on the Chemical, API & Pharma network, replies remain locked until the counterparty submits their first response.',
  },
  {
    q: 'Can I reopen a Deal Closed or Deal Declined inquiry?',
    a: 'No. Deal Closed and Deal Declined outcomes are final once confirmed. If you start a new commercial lot with the same partner, connect via a new listing or contact support for audit assistance.',
  },
  {
    q: 'How do I report suspicious COA or compliance documentation?',
    a: 'Open the inquiry conversation, click the Report icon next to the status selector, choose "Unverified / suspicious COA or credentials", and optionally Block the user immediately.',
  },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function SupportPage({ onNavigate }: SupportPageProps) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | SupportTicketStatus>('ALL');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Modal & ticket creation state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [category, setCategory] = useState<SupportCategory>('SUBSCRIPTION_CREDITS');
  const [priority, setPriority] = useState<SupportPriority>('NORMAL');
  const [subject, setSubject] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [modalError, setModalError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    supportGateway
      .listTickets()
      .then((rows) => {
        if (!active) return;
        setTickets(rows);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!showCreateModal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreateModal]);

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'ALL') return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  function openCreateModal() {
    setFieldErrors({});
    setModalError(null);
    setShowCreateModal(true);
  }

  async function handleSubmitTicket(e: FormEvent) {
    e.preventDefault();
    setModalError(null);
    setFieldErrors({});

    const parsed = CreateSupportTicketSchema.safeParse({
      category,
      priority,
      subject,
      description,
      referenceCode: referenceCode || undefined,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await supportGateway.createTicket(parsed.data);
      setTickets((prev) => [created, ...prev]);
      setSubject('');
      setReferenceCode('');
      setDescription('');
      setPriority('NORMAL');
      setShowCreateModal(false);
      setSuccessNotice(
        `Support ticket ${created.ticketNumber} created. Our team will respond shortly.`,
      );
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to submit support ticket right now.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResolveTicket(id: string) {
    const updated = await supportGateway.resolveTicket(id);
    setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  return (
    <WorkspaceShell
      activeNav="support"
      title="Support Center"
      subtitle="Track resolution updates, review help guides, or create a support ticket"
      onNavigate={onNavigate}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* Left: Your Support Tickets */}
        <div className="space-y-4 lg:col-span-7">
          <GlassCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--lg-border-glass)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                  <LifeBuoy className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
                    Your Support Tickets
                  </h2>
                  <p className="text-xs text-[var(--lg-text-muted)]">
                    Track open compliance, subscription, and technical requests
                  </p>
                </div>
              </div>

              <GlassButton size="sm" variant="primary" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create New Ticket</span>
              </GlassButton>
            </div>

            {successNotice && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-success)]"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSuccessNotice(null)}
                  aria-label="Dismiss notice"
                  className="text-[var(--lg-status-success)] hover:opacity-80 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div
              className="flex flex-wrap items-center gap-1.5 border-b border-[var(--lg-border-subtle)] pb-3"
              role="tablist"
              aria-label="Ticket filters"
            >
              {(['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED'] as const).map((key) => {
                const active = statusFilter === key;
                const label =
                  key === 'ALL'
                    ? 'All'
                    : key === 'OPEN'
                      ? 'Open'
                      : key === 'IN_REVIEW'
                        ? 'In Review'
                        : 'Resolved';
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(key)}
                    className={cn(
                      'h-7 rounded-[var(--lg-radius-sm)] px-2.5 text-[11px] font-medium transition cursor-pointer',
                      active
                        ? 'bg-[var(--lg-accent-primary)] text-white'
                        : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {loading ? (
              <p className="py-6 text-center text-xs text-[var(--lg-text-muted)]">
                Loading support tickets...
              </p>
            ) : filteredTickets.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--lg-text-muted)]">
                No tickets match this filter.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredTickets.map((ticket) => {
                  const statusMeta = STATUS_META[ticket.status];
                  const priorityMeta = PRIORITY_META[ticket.priority];
                  return (
                    <div
                      key={ticket.id}
                      className="space-y-2 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="lg-tabular font-mono text-[11px] font-semibold text-[var(--lg-text-muted)]">
                            {ticket.ticketNumber}
                          </span>
                          <GlassBadge tone={statusMeta.tone}>{statusMeta.label}</GlassBadge>
                          <GlassBadge tone={priorityMeta.tone}>{priorityMeta.label}</GlassBadge>
                          {ticket.referenceCode && (
                            <span className="rounded bg-[var(--lg-surface-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lg-text-muted)]">
                              {ticket.referenceCode}
                            </span>
                          )}
                        </div>
                        <span className="lg-tabular text-[11px] text-[var(--lg-text-muted)]">
                          {formatDate(ticket.updatedAt)}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-[var(--lg-text-primary)]">
                          {ticket.subject}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--lg-text-muted)]">
                          {CATEGORY_LABELS[ticket.category]}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                          {ticket.description}
                        </p>
                      </div>

                      {ticket.latestResponse && (
                        <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-accent-primary)]/20 bg-[var(--lg-accent-primary-soft)]/45 px-3 py-2 text-xs text-[var(--lg-text-primary)]">
                          <span className="font-semibold text-[var(--lg-accent-primary)]">
                            Sofons Desk:
                          </span>{' '}
                          {ticket.latestResponse}
                        </div>
                      )}

                      {ticket.status !== 'RESOLVED' && (
                        <div className="flex justify-end">
                          <GlassButton
                            size="sm"
                            variant="glass"
                            onClick={() => void handleResolveTicket(ticket.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark Resolved</span>
                          </GlassButton>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>
        </div>

        {/* Right: Direct Desk Info + Common Answers */}
        <div className="space-y-4 lg:col-span-5">
          <GlassCard className="space-y-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--lg-status-success)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                Direct Help Desk — {APP_CONFIG.COMPANY.NAME}
              </h2>
            </div>

            <div className="space-y-2.5 text-xs text-[var(--lg-text-secondary)]">
              <a
                href={`tel:${APP_CONFIG.COMPANY.MOBILE.replace(/\s+/g, '')}`}
                className="flex items-center gap-2.5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5 transition hover:border-[var(--lg-accent-primary)]/50"
              >
                <Phone className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--lg-text-primary)]">
                    {APP_CONFIG.COMPANY.MOBILE}
                  </p>
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Mon–Sat · 9:30 AM – 6:30 PM IST
                  </p>
                </div>
              </a>

              <a
                href={`mailto:${APP_CONFIG.COMPANY.INFO_EMAIL}`}
                className="flex items-center gap-2.5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5 transition hover:border-[var(--lg-accent-primary)]/50"
              >
                <Mail className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--lg-text-primary)]">
                    {APP_CONFIG.COMPANY.INFO_EMAIL}
                  </p>
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Technical support, verification &amp; compliance
                  </p>
                </div>
              </a>

              <a
                href={`mailto:${APP_CONFIG.COMPANY.SALES_EMAIL}`}
                className="flex items-center gap-2.5 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2.5 transition hover:border-[var(--lg-accent-primary)]/50"
              >
                <Clock className="h-4 w-4 text-[var(--lg-status-success)]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[var(--lg-text-primary)]">
                    {APP_CONFIG.COMPANY.SALES_EMAIL}
                  </p>
                  <p className="text-[11px] text-[var(--lg-text-muted)]">
                    Subscriptions, contact credits &amp; enterprise onboarding
                  </p>
                </div>
              </a>

              <div className="flex items-center gap-2 px-1 pt-1 text-[11px] text-[var(--lg-text-muted)]">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {APP_CONFIG.COMPANY.NAME} · {APP_CONFIG.COMPANY.ADDRESS}
                </span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[var(--lg-accent-primary)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                Quick Help &amp; Guidelines
              </h2>
            </div>

            <div className="divide-y divide-[var(--lg-border-subtle)]">
              {SUPPORT_FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--lg-text-primary)] hover:text-[var(--lg-accent-primary)]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          'h-3.5 w-3.5 shrink-0 text-[var(--lg-text-muted)] transition-transform',
                          isOpen && 'rotate-180 text-[var(--lg-accent-primary)]',
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Create New Ticket Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-ticket-modal-title"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="lg-glass-elevated w-full max-w-xl overflow-hidden shadow-[var(--lg-shadow-xl)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--lg-border-subtle)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--lg-border-glass)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                  <LifeBuoy className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="create-ticket-modal-title"
                    className="text-base font-semibold text-[var(--lg-text-primary)]"
                  >
                    Create New Support Ticket
                  </h2>
                  <p className="text-xs text-[var(--lg-text-muted)]">
                    Average desk response time is under 4 business hours
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-[var(--lg-radius-sm)] text-[var(--lg-text-muted)] transition hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitTicket(e)}
              className="space-y-3.5 p-5"
              noValidate
            >
              {modalError && (
                <div
                  role="alert"
                  className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]"
                >
                  {modalError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="support-category"
                    className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
                  >
                    Category
                  </label>
                  <select
                    id="support-category"
                    name="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SupportCategory)}
                    className="lg-glass-input h-9 w-full rounded-[var(--lg-radius-sm)] px-3 text-[13px] text-[var(--lg-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="support-priority"
                    className="block text-xs font-medium tracking-wide text-[var(--lg-text-secondary)]"
                  >
                    Priority
                  </label>
                  <select
                    id="support-priority"
                    name="priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as SupportPriority)}
                    className="lg-glass-input h-9 w-full rounded-[var(--lg-radius-sm)] px-3 text-[13px] text-[var(--lg-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent (Trade / Compliance Blocker)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <GlassInput
                    label="Subject"
                    name="subject"
                    value={subject}
                    error={fieldErrors.subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Briefly describe your request"
                  />
                </div>
                <GlassInput
                  label="Reference ID (Optional)"
                  name="referenceCode"
                  value={referenceCode}
                  error={fieldErrors.referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  placeholder="e.g. INQ-2026-045"
                />
              </div>

              <GlassTextarea
                label="Details"
                name="description"
                rows={4}
                value={description}
                error={fieldErrors.description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share steps, CAS number, inquiry context, or verification certificate details..."
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <GlassButton
                  type="button"
                  size="sm"
                  variant="glass"
                  disabled={submitting}
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </GlassButton>
                <GlassButton type="submit" size="sm" variant="primary" disabled={submitting}>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Create Support Ticket'}</span>
                </GlassButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
