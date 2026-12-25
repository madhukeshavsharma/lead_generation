import { ShieldAlert, ShieldBan, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import { ConfirmTooltipButton } from '@/shared/components/ConfirmTooltipButton';
import type { AdminReportedInquiryItem } from '@/shared/contracts/admin';

interface ReportedInquiriesPageProps {
  onNavigate: (to: string) => void;
}

export function ReportedInquiriesPage({ onNavigate }: ReportedInquiriesPageProps) {
  const [reports, setReports] = useState<AdminReportedInquiryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    setLoading(true);
    try {
      setReports(await adminGateway.listReports());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminGateway
      .listReports()
      .then((rows) => {
        if (active) setReports(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAction = async (
    inquiryId: string,
    action: 'DISMISS_REPORT' | 'CLOSE_DEAL' | 'SUSPEND_TARGET',
  ) => {
    await adminGateway.resolveReport(inquiryId, {
      action,
      notes: `Admin action ${action}`,
    });
    await reload();
  };

  return (
    <AdminShell
      activeNav="moderation"
      title="Trust & Reported Chats"
      subtitle="Investigate flagged inquiries, fake documentation reports, and blocked partner conversations"
      onNavigate={onNavigate}
    >
      <div className="space-y-3">
        {loading ? (
          <GlassCard className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
            Loading trust &amp; safety queue...
          </GlassCard>
        ) : reports.length === 0 ? (
          <GlassCard className="flex flex-col items-center p-10 text-center">
            <ShieldCheck className="h-9 w-9 text-emerald-500" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--lg-text-primary)]">
              No reported or blocked inquiries right now
            </p>
            <p className="mt-1 text-xs text-[var(--lg-text-muted)]">
              All marketplace negotiations are clean.
            </p>
          </GlassCard>
        ) : (
          reports.map((rep) => (
            <GlassCard key={rep.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                      {rep.referenceCode}
                    </span>
                    {rep.isReported && (
                      <GlassBadge tone="warning">
                        <ShieldAlert className="h-3 w-3" /> {rep.reportReason || 'REPORTED'}
                      </GlassBadge>
                    )}
                    {rep.isBlocked && (
                      <GlassBadge tone="danger">
                        <ShieldBan className="h-3 w-3" /> Chat Blocked
                      </GlassBadge>
                    )}
                    <GlassBadge tone="neutral">{rep.dealStatus}</GlassBadge>
                  </div>
                  <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
                    {rep.subject}
                  </h2>
                  <p className="text-xs text-[var(--lg-text-secondary)]">
                    Reporter/Owner: <strong>{rep.ownerCompanyName}</strong> ({rep.ownerCompanyId}) →
                    Target: <strong>{rep.counterpartyCompanyName}</strong> ({rep.counterpartyCompanyId})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <ConfirmTooltipButton
                    label="Dismiss Report"
                    confirmTitle="Dismiss this moderation flag?"
                    confirmDetail={rep.referenceCode}
                    confirmLabel="Yes, Dismiss"
                    onConfirm={() => handleAction(rep.id, 'DISMISS_REPORT')}
                  />
                  <ConfirmTooltipButton
                    label="Force Close Deal"
                    confirmTitle="Mark this flagged inquiry Deal Declined?"
                    confirmDetail={rep.subject}
                    confirmLabel="Yes, Close"
                    confirmTone="danger"
                    onConfirm={() => handleAction(rep.id, 'CLOSE_DEAL')}
                  />
                  <ConfirmTooltipButton
                    label="Suspend Target"
                    confirmTitle="Suspend counterparty organization?"
                    confirmDetail={`${rep.counterpartyCompanyName} will lose platform access immediately.`}
                    confirmLabel="Yes, Suspend"
                    confirmTone="danger"
                    variant="danger"
                    onConfirm={() => handleAction(rep.id, 'SUSPEND_TARGET')}
                  />
                </div>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </AdminShell>
  );
}
