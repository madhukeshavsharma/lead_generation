import { Activity, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { adminGateway } from '@/shared/api/adminGateway';
import { AdminShell } from '@/shared/components/AdminShell';
import type { AdminAuditLogItem } from '@/shared/contracts/admin';

interface AuditLogsPageProps {
  onNavigate: (to: string) => void;
}

export function AuditLogsPage({ onNavigate }: AuditLogsPageProps) {
  const [logs, setLogs] = useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');

  useEffect(() => {
    let active = true;
    adminGateway
      .listAuditLogs()
      .then((rows) => {
        if (active) setLogs(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return logs;
    return logs.filter(
      (l) =>
        l.action.toLowerCase().includes(query) ||
        l.companyName.toLowerCase().includes(query) ||
        l.companyId.toLowerCase().includes(query) ||
        l.targetId.toLowerCase().includes(query),
    );
  }, [logs, q]);

  return (
    <AdminShell
      activeNav="audit-logs"
      title="Platform Audit Logs"
      subtitle="Immutable compliance, subscription billing, and admin verification event ledger"
      onNavigate={onNavigate}
    >
      <div className="space-y-4">
        <GlassCard className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--lg-text-secondary)]">
            <Activity className="h-4 w-4 text-purple-500" />
            <span>Showing {filtered.length} recorded platform events</span>
          </div>
          <div className="relative w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lg-text-muted)]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter action or company..."
              className="lg-glass-input h-9 w-full pl-8 pr-3 text-xs"
            />
          </div>
        </GlassCard>

        <GlassCard className="overflow-hidden p-0">
          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
              Loading audit trail...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--lg-text-muted)]">
              No matching audit entries found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/70 text-[11px] uppercase tracking-wider text-[var(--lg-text-muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Timestamp</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Company</th>
                    <th className="px-4 py-3 font-medium">Target</th>
                    <th className="px-4 py-3 font-medium">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lg-border-subtle)]">
                  {filtered.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[var(--lg-surface-input)]/40">
                      <td className="lg-tabular whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[var(--lg-text-muted)]">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <GlassBadge tone="primary">{entry.action}</GlassBadge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--lg-text-primary)]">
                          {entry.companyName}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--lg-text-muted)]">
                          {entry.companyId}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {entry.targetType}: {entry.targetId}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[var(--lg-text-secondary)]">
                        {entry.actorUserId}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>
      </div>
    </AdminShell>
  );
}
