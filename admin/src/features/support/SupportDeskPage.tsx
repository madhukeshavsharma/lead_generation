import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  LifeBuoy,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import type {
  AdminAccountSummary,
  AdminPublicContactItem,
  AdminSupportTicketItem,
  CreateAdminSupportTicketPayload,
} from '@/shared/contracts/admin';
import { cn } from '@/shared/utils/cn';

interface SupportDeskPageProps {
  onNavigate: (to: string) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  SUBSCRIPTION_CREDITS: 'Subscription & Credits',
  ACCOUNT_VERIFICATION: 'Account & KYC Verification',
  PARTNER_COMPLIANCE: 'Compliance / Dispute',
  CATALOG_LEADS: 'Catalog & Leads',
  TECHNICAL_ISSUE: 'Technical Issue',
};

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function SupportDeskPage({ onNavigate }: SupportDeskPageProps) {
  const [activeTab, setActiveTab] = useState<'tickets' | 'contacts'>('tickets');

  // Partner Support Tickets state
  const [allTickets, setAllTickets] = useState<AdminSupportTicketItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'IN_REVIEW' | 'RESOLVED'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | 'NORMAL' | 'HIGH' | 'URGENT'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [ticketQuery, setTicketQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [nextStatus, setNextStatus] = useState<'OPEN' | 'IN_REVIEW' | 'RESOLVED'>('IN_REVIEW');
  const [submitting, setSubmitting] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Admin Create Ticket modal state
  const [companies, setCompanies] = useState<AdminAccountSummary[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createCompanyId, setCreateCompanyId] = useState('');
  const [createCategory, setCreateCategory] =
    useState<CreateAdminSupportTicketPayload['category']>('SUBSCRIPTION_CREDITS');
  const [createPriority, setCreatePriority] =
    useState<CreateAdminSupportTicketPayload['priority']>('NORMAL');
  const [createStatus, setCreateStatus] = useState<'OPEN' | 'IN_REVIEW' | 'RESOLVED'>('OPEN');
  const [createSubject, setCreateSubject] = useState('');
  const [createReferenceCode, setCreateReferenceCode] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creatingTicket, setCreatingTicket] = useState(false);

  // Public Contact Requests state
  const [contacts, setContacts] = useState<AdminPublicContactItem[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [contactsError, setContactsError] = useState<string | null>(null);
  const [topicFilter, setTopicFilter] = useState('ALL');
  const [contactQuery, setContactQuery] = useState('');

  const applyFetchedData = useCallback(
    (
      tktResult: PromiseSettledResult<AdminSupportTicketItem[]>,
      cntResult: PromiseSettledResult<AdminPublicContactItem[]>,
    ) => {
      if (tktResult.status === 'fulfilled') {
        const rows = tktResult.value;
        setAllTickets(rows);
        setTicketsError(null);
        setActiveId((prev) => {
          if (prev && rows.some((t) => t.id === prev)) return prev;
          const first = rows[0] ?? null;
          if (first) {
            setNextStatus(first.status === 'OPEN' ? 'IN_REVIEW' : first.status);
            setReplyText(first.latestResponse ?? '');
          }
          return first?.id ?? null;
        });
      } else {
        const msg =
          tktResult.reason instanceof Error
            ? tktResult.reason.message
            : 'Failed to load partner support tickets.';
        setTicketsError(msg);
      }
      setLoadingTickets(false);

      if (cntResult.status === 'fulfilled') {
        setContacts(cntResult.value);
        setContactsError(null);
      } else {
        const msg =
          cntResult.reason instanceof Error
            ? cntResult.reason.message
            : 'Failed to load public contact requests.';
        setContactsError(msg);
      }
      setLoadingContacts(false);
    },
    [],
  );

  const loadAll = useCallback(async () => {
    setLoadingTickets(true);
    setLoadingContacts(true);
    setTicketsError(null);
    setContactsError(null);

    const [tktResult, cntResult] = await Promise.allSettled([
      adminGateway.listSupportTickets({ status: 'ALL' }),
      adminGateway.listPublicContacts({ topic: 'ALL' }),
    ]);

    applyFetchedData(tktResult, cntResult);
  }, [applyFetchedData]);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      adminGateway.listSupportTickets({ status: 'ALL' }),
      adminGateway.listPublicContacts({ topic: 'ALL' }),
    ]).then(([tktResult, cntResult]) => {
      if (!active) return;
      applyFetchedData(tktResult, cntResult);
    });
    return () => {
      active = false;
    };
  }, [applyFetchedData]);

  useEffect(() => {
    let active = true;
    adminGateway
      .listAccounts({ accountStatus: 'ALL', tier: 'ALL' })
      .then((rows) => {
        if (active) setCompanies(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const statusCounts = useMemo(() => {
    return {
      ALL: allTickets.length,
      OPEN: allTickets.filter((t) => t.status === 'OPEN').length,
      IN_REVIEW: allTickets.filter((t) => t.status === 'IN_REVIEW').length,
      RESOLVED: allTickets.filter((t) => t.status === 'RESOLVED').length,
    };
  }, [allTickets]);

  const filteredTickets = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase();
    return allTickets.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.companyName.toLowerCase().includes(q) ||
        t.companyId.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        (t.referenceCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [allTickets, statusFilter, priorityFilter, categoryFilter, ticketQuery]);

  const filteredContacts = useMemo(() => {
    const q = contactQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (topicFilter !== 'ALL' && c.topic !== topicFilter) return false;
      if (!q) return true;
      return (
        c.referenceId.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.companyName ?? '').toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
      );
    });
  }, [contacts, topicFilter, contactQuery]);

  const activeTicket =
    filteredTickets.find((t) => t.id === activeId) ??
    allTickets.find((t) => t.id === activeId) ??
    null;

  const selectTicket = (tkt: AdminSupportTicketItem) => {
    setActiveId(tkt.id);
    setNextStatus(tkt.status === 'OPEN' ? 'IN_REVIEW' : tkt.status);
    setReplyText(tkt.latestResponse ?? '');
    setSaveFeedback(null);
  };

  const openCreateModal = () => {
    setCreateError(null);
    setShowCreateModal(true);
  };

  const handleCreateTicketSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (createSubject.trim().length < 5) {
      setCreateError('Subject must be at least 5 characters.');
      return;
    }
    if (createDescription.trim().length < 15) {
      setCreateError('Description must be at least 15 characters.');
      return;
    }

    setCreatingTicket(true);
    try {
      const created = await adminGateway.createSupportTicket({
        companyId: createCompanyId || undefined,
        category: createCategory,
        priority: createPriority,
        status: createStatus,
        subject: createSubject.trim(),
        description: createDescription.trim(),
        referenceCode: createReferenceCode.trim() || undefined,
      });
      setAllTickets((prev) => [created, ...prev]);
      setActiveTab('tickets');
      setStatusFilter('ALL');
      setActiveId(created.id);
      setNextStatus(created.status === 'OPEN' ? 'IN_REVIEW' : created.status);
      setReplyText(created.latestResponse ?? '');
      setSaveFeedback(`Created ticket ${created.ticketNumber} as Admin.`);
      setCreateCompanyId('');
      setCreateSubject('');
      setCreateReferenceCode('');
      setCreateDescription('');
      setCreateStatus('OPEN');
      setShowCreateModal(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create support ticket.');
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTicket || replyText.trim().length < 2) return;
    setSubmitting(true);
    setSaveFeedback(null);
    setTicketsError(null);
    try {
      const updated = await adminGateway.updateSupportTicket(activeTicket.id, {
        status: nextStatus,
        latestResponse: replyText.trim(),
      });
      setAllTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyText(updated.latestResponse ?? '');
      setSaveFeedback(`Saved response on ${updated.ticketNumber} (${updated.status}).`);
    } catch (err) {
      setTicketsError(err instanceof Error ? err.message : 'Unable to save ticket response.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell
      activeNav="support"
      title="Support Tickets"
      subtitle="All partner support tickets and public contact requests submitted by users"
      onNavigate={onNavigate}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton size="sm" variant="primary" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Ticket</span>
          </GlassButton>
          <GlassButton
            size="sm"
            variant="glass"
            onClick={() => void loadAll()}
            disabled={loadingTickets || loadingContacts}
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5', (loadingTickets || loadingContacts) && 'animate-spin')}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </GlassButton>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Source Switcher: Partner Support Tickets vs Public Contact Requests */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-[var(--lg-radius-sm)] px-4 py-2 text-xs font-semibold transition-all',
              activeTab === 'tickets'
                ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                : 'lg-glass text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
            )}
          >
            <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Partner Support Tickets</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px]',
                activeTab === 'tickets'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-primary)]',
              )}
            >
              {allTickets.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contacts')}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-[var(--lg-radius-sm)] px-4 py-2 text-xs font-semibold transition-all',
              activeTab === 'contacts'
                ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                : 'lg-glass text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]',
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public Contact Requests</span>
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px]',
                activeTab === 'contacts'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-primary)]',
              )}
            >
              {contacts.length}
            </span>
          </button>
        </div>

        {activeTab === 'tickets' ? (
          <>
            {ticketsError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-4 py-2.5 text-xs text-[var(--lg-status-danger)]"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {ticketsError}
                </span>
                <GlassButton size="sm" variant="glass" onClick={() => void loadAll()}>
                  Retry
                </GlassButton>
              </div>
            )}

            <GlassCard className="flex flex-wrap items-center gap-2.5 p-4">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      'cursor-pointer rounded-[var(--lg-radius-sm)] px-3 py-1.5 text-xs font-medium',
                      statusFilter === status
                        ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                        : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)]',
                    )}
                  >
                    {status} ({statusCounts[status]})
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as 'ALL' | 'NORMAL' | 'HIGH' | 'URGENT')
                }
                className="lg-glass-input h-9 px-3 text-xs"
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="NORMAL">Normal</option>
              </select>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="lg-glass-input h-9 px-3 text-xs"
              >
                <option value="ALL">All Categories</option>
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>

              <div className="relative min-w-[220px] flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search support tickets"
                  value={ticketQuery}
                  onChange={(e) => setTicketQuery(e.target.value)}
                  placeholder="Search ticket #, subject, user, company ID..."
                  className="lg-glass-input h-9 w-full pr-3 pl-8 text-xs placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                />
              </div>
            </GlassCard>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                {loadingTickets ? (
                  <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                    Loading user support tickets...
                  </GlassCard>
                ) : filteredTickets.length === 0 ? (
                  <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                    No support tickets match the current filters.
                  </GlassCard>
                ) : (
                  filteredTickets.map((tkt) => (
                    <GlassCard
                      key={tkt.id}
                      interactive
                      onClick={() => selectTicket(tkt)}
                      className={cn(
                        'cursor-pointer space-y-2 p-4',
                        activeId === tkt.id && 'ring-2 ring-[var(--lg-accent-primary)]/50',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-[var(--lg-text-primary)]">
                            {tkt.ticketNumber}
                          </span>
                          <GlassBadge
                            tone={
                              tkt.status === 'RESOLVED'
                                ? 'success'
                                : tkt.status === 'IN_REVIEW'
                                  ? 'primary'
                                  : 'warning'
                            }
                          >
                            {tkt.status}
                          </GlassBadge>
                          <GlassBadge
                            tone={
                              tkt.priority === 'URGENT'
                                ? 'danger'
                                : tkt.priority === 'HIGH'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {tkt.priority}
                          </GlassBadge>
                          <GlassBadge tone="neutral">
                            {CATEGORY_LABELS[tkt.category] ?? tkt.category}
                          </GlassBadge>
                        </div>
                        <span className="text-[11px] text-[var(--lg-text-muted)]">
                          {formatDateTime(tkt.createdAt)}
                        </span>
                      </div>

                      <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                        {tkt.subject}
                      </h2>
                      <p className="line-clamp-2 text-xs text-[var(--lg-text-secondary)]">
                        {tkt.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--lg-border-subtle)] pt-2 text-[11px] text-[var(--lg-text-muted)]">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" aria-hidden="true" />
                          <span className="font-medium text-[var(--lg-text-primary)]">
                            {tkt.createdByAdmin ? 'Admin' : tkt.userName}
                          </span>
                          {tkt.createdByAdmin && <GlassBadge tone="primary">Admin</GlassBadge>}
                          <span>({tkt.userEmail})</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" aria-hidden="true" />
                          {tkt.companyName} • <span className="font-mono">{tkt.companyId}</span>
                        </span>
                        {tkt.referenceCode && (
                          <span className="flex items-center gap-1 font-mono">
                            <Tag className="h-3 w-3" aria-hidden="true" />
                            {tkt.referenceCode}
                          </span>
                        )}
                      </div>
                    </GlassCard>
                  ))
                )}
              </div>

              <div className="lg:col-span-5">
                {!activeTicket ? (
                  <GlassCard className="flex min-h-[280px] flex-col items-center justify-center p-8 text-center">
                    <LifeBuoy className="h-8 w-8 text-[var(--lg-text-muted)]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-[var(--lg-text-primary)]">
                      Select a support ticket
                    </p>
                    <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
                      Inspect creator &amp; company metadata and send an official resolution.
                    </p>
                  </GlassCard>
                ) : (
                  <GlassCard variant="elevated" className="space-y-4 p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--lg-text-muted)]">
                          {activeTicket.ticketNumber}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <GlassBadge
                            tone={
                              activeTicket.priority === 'URGENT'
                                ? 'danger'
                                : activeTicket.priority === 'HIGH'
                                  ? 'warning'
                                  : 'neutral'
                            }
                          >
                            {activeTicket.priority}
                          </GlassBadge>
                          <GlassBadge
                            tone={
                              activeTicket.status === 'RESOLVED'
                                ? 'success'
                                : activeTicket.status === 'IN_REVIEW'
                                  ? 'primary'
                                  : 'warning'
                            }
                          >
                            {activeTicket.status}
                          </GlassBadge>
                        </div>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-[var(--lg-text-primary)]">
                        {activeTicket.subject}
                      </h3>
                      <div className="mt-2 space-y-1 rounded-[var(--lg-radius-sm)] bg-[var(--lg-surface-input)] p-2.5 text-xs text-[var(--lg-text-secondary)]">
                        <p className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-medium text-[var(--lg-text-primary)]">
                            <span>
                              {activeTicket.createdByAdmin ? 'Admin' : activeTicket.userName}
                            </span>
                            {activeTicket.createdByAdmin && (
                              <GlassBadge tone="primary">Admin</GlassBadge>
                            )}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                            {activeTicket.userId}
                          </span>
                        </p>
                        <p className="flex flex-wrap items-center gap-3 text-[11px]">
                          <a
                            href={`mailto:${activeTicket.userEmail}`}
                            className="flex items-center gap-1 text-[var(--lg-accent-primary)] hover:underline"
                          >
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            {activeTicket.userEmail}
                          </a>
                          {activeTicket.userPhone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              {activeTicket.userPhone}
                            </span>
                          )}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-1.5 text-[11px]">
                          <span>
                            {activeTicket.companyName} (
                            <span className="font-mono">{activeTicket.companyId}</span>)
                          </span>
                          <button
                            type="button"
                            onClick={() => onNavigate('/companies')}
                            className="cursor-pointer font-medium text-[var(--lg-accent-primary)] hover:underline"
                          >
                            Manage Plan →
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[var(--lg-text-muted)]">
                        <span>
                          Category: {CATEGORY_LABELS[activeTicket.category] ?? activeTicket.category}
                        </span>
                        {activeTicket.referenceCode && (
                          <span className="font-mono">Ref: {activeTicket.referenceCode}</span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Created {formatDateTime(activeTicket.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="lg-glass-input p-3 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                      {activeTicket.description}
                    </div>

                    {activeTicket.latestResponse && (
                      <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/35 bg-[var(--lg-status-success-soft)] p-3 text-xs">
                        <p className="flex items-center gap-1 font-semibold text-[var(--lg-status-success)]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Latest Admin
                          Response
                        </p>
                        <p className="mt-1 text-[var(--lg-text-primary)]">
                          {activeTicket.latestResponse}
                        </p>
                      </div>
                    )}

                    {saveFeedback && (
                      <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] px-3 py-2 text-xs text-[var(--lg-status-success)]">
                        {saveFeedback}
                      </div>
                    )}

                    <form onSubmit={(e) => void handleReplySubmit(e)} className="space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                          Next Ticket Status
                        </label>
                        <select
                          value={nextStatus}
                          onChange={(e) =>
                            setNextStatus(e.target.value as 'OPEN' | 'IN_REVIEW' | 'RESOLVED')
                          }
                          className="lg-glass-input h-9 w-full px-3 text-xs"
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="IN_REVIEW">IN_REVIEW</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                          Official Admin Response
                        </label>
                        <textarea
                          rows={4}
                          required
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write guidance or resolution notes for the partner..."
                          className="lg-glass-input w-full p-3 text-xs"
                        />
                      </div>
                      <GlassButton
                        type="submit"
                        variant="primary"
                        className="w-full"
                        disabled={submitting || replyText.trim().length < 2}
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{submitting ? 'Sending...' : 'Save Response & Update Status'}</span>
                      </GlassButton>
                    </form>
                  </GlassCard>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            {contactsError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-4 py-2.5 text-xs text-[var(--lg-status-danger)]"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {contactsError}
                </span>
                <GlassButton size="sm" variant="glass" onClick={() => void loadAll()}>
                  Retry
                </GlassButton>
              </div>
            )}

            <GlassCard className="flex flex-wrap items-center gap-2.5 p-4">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'SALES', 'SUPPORT', 'PARTNERSHIP', 'GENERAL'] as const).map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setTopicFilter(topic)}
                    className={cn(
                      'cursor-pointer rounded-[var(--lg-radius-sm)] px-3 py-1.5 text-xs font-medium',
                      topicFilter === topic
                        ? 'bg-[var(--lg-accent-primary)] text-white shadow-sm'
                        : 'bg-[var(--lg-surface-input)] text-[var(--lg-text-secondary)]',
                    )}
                  >
                    {topic}
                  </button>
                ))}
              </div>
              <div className="relative min-w-[220px] flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search public contact requests"
                  value={contactQuery}
                  onChange={(e) => setContactQuery(e.target.value)}
                  placeholder="Search reference ID, sender, email, company..."
                  className="lg-glass-input h-9 w-full pr-3 pl-8 text-xs placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                />
              </div>
            </GlassCard>

            {loadingContacts ? (
              <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                Loading public contact requests...
              </GlassCard>
            ) : filteredContacts.length === 0 ? (
              <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
                No public contact requests submitted yet.
              </GlassCard>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredContacts.map((item) => (
                  <GlassCard key={item.id} className="flex flex-col justify-between space-y-3 p-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-[var(--lg-text-primary)]">
                            {item.referenceId}
                          </span>
                          <GlassBadge tone="primary">{item.topic}</GlassBadge>
                        </div>
                        <span className="text-[11px] text-[var(--lg-text-muted)]">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[var(--lg-text-primary)]">
                          {item.fullName}
                        </p>
                        {item.companyName && (
                          <p className="text-xs text-[var(--lg-text-secondary)]">
                            {item.companyName}
                          </p>
                        )}
                      </div>

                      <p className="lg-glass-input p-2.5 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                        {item.message}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--lg-border-subtle)] pt-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-3 text-[var(--lg-text-muted)]">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          {item.email}
                        </span>
                        {item.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            {item.phone}
                          </span>
                        )}
                      </div>
                      <a
                        href={`mailto:${item.email}?subject=${encodeURIComponent(`[${item.referenceId}] Re: Sofons Inquiry`)}`}
                        className="font-medium text-[var(--lg-accent-primary)] hover:underline"
                      >
                        Reply via Email →
                      </a>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-create-ticket-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setShowCreateModal(false)}
          />
          <form
            onSubmit={(e) => void handleCreateTicketSubmit(e)}
            className="lg-glass-elevated relative z-10 w-full max-w-lg space-y-4 p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="admin-create-ticket-title"
                  className="text-base font-semibold text-[var(--lg-text-primary)]"
                >
                  Create Support Ticket
                </h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Ticket will be logged with creator name <strong className="text-[var(--lg-text-primary)]">Admin</strong>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreateModal(false)}
                className="cursor-pointer rounded-md p-1 text-[var(--lg-text-muted)] hover:bg-[var(--lg-surface-input)] hover:text-[var(--lg-text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {createError && (
              <div
                role="alert"
                className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3 py-2 text-xs text-[var(--lg-status-danger)]"
              >
                {createError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                  Target Organization (Optional)
                </label>
                <select
                  value={createCompanyId}
                  onChange={(e) => setCreateCompanyId(e.target.value)}
                  className="lg-glass-input h-9 w-full px-3 text-xs"
                >
                  <option value="">Admin Internal (Sofons Operations Console)</option>
                  {companies.map((c) => (
                    <option key={c.companyId} value={c.companyId}>
                      {c.companyName} ({c.companyId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                    Category
                  </label>
                  <select
                    value={createCategory}
                    onChange={(e) =>
                      setCreateCategory(e.target.value as CreateAdminSupportTicketPayload['category'])
                    }
                    className="lg-glass-input h-9 w-full px-2.5 text-xs"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                    Priority
                  </label>
                  <select
                    value={createPriority}
                    onChange={(e) =>
                      setCreatePriority(e.target.value as CreateAdminSupportTicketPayload['priority'])
                    }
                    className="lg-glass-input h-9 w-full px-2.5 text-xs"
                  >
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                    Initial Status
                  </label>
                  <select
                    value={createStatus}
                    onChange={(e) =>
                      setCreateStatus(e.target.value as 'OPEN' | 'IN_REVIEW' | 'RESOLVED')
                    }
                    className="lg-glass-input h-9 w-full px-2.5 text-xs"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="IN_REVIEW">IN_REVIEW</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={140}
                    value={createSubject}
                    onChange={(e) => setCreateSubject(e.target.value)}
                    placeholder="Concise summary of the ticket"
                    className="lg-glass-input h-9 w-full px-3 text-xs placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                    Ref Code (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={createReferenceCode}
                    onChange={(e) => setCreateReferenceCode(e.target.value)}
                    placeholder="INQ / INV ID"
                    className="lg-glass-input h-9 w-full px-3 text-xs placeholder:text-[var(--lg-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--lg-accent-primary)]/40"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--lg-text-secondary)]">
                  Description
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={15}
                  maxLength={2000}
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  placeholder="Provide issue details, compliance context, or follow-up steps..."
                  className="lg-glass-input w-full p-3 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--lg-border-subtle)] pt-3">
              <GlassButton
                type="button"
                variant="glass"
                onClick={() => setShowCreateModal(false)}
                disabled={creatingTicket}
              >
                Cancel
              </GlassButton>
              <GlassButton type="submit" variant="primary" disabled={creatingTicket}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{creatingTicket ? 'Creating...' : 'Create Ticket'}</span>
              </GlassButton>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
