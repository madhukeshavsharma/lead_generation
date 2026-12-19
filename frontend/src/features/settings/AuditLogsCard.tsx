import { History, RefreshCw, Search, Shield } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { eventsGateway } from '@/shared/api/eventsGateway';
import type { AuditLogEntry } from '@/shared/contracts/events';
import { cn } from '@/shared/utils/cn';

function formatMetadata(meta: Record<string, unknown>): string {
  const entries = Object.entries(meta);
  if (entries.length === 0) return '—';
  return entries
    .map(([key, value]) => `${key}: ${typeof value === 'string' ? value : JSON.stringify(value)}`)
    .join(' · ');
}

export function AuditLogsCard() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsGateway.listAuditLogs();
      setLogs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace audit logs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    eventsGateway
      .listAuditLogs()
      .then((data) => {
        if (active) setLogs(data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load workspace audit logs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const actions = useMemo(
    () => Array.from(new Set(logs.map((item) => item.action))).sort(),
    [logs],
  );

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((entry) => {
      const matchesAction = actionFilter === 'ALL' || entry.action === actionFilter;
      if (!matchesAction) return false;
      if (!q) return true;
      return `${entry.action} ${entry.targetType} ${entry.targetId} ${entry.actorUserId} ${JSON.stringify(entry.metadata)}`
        .toLowerCase()
        .includes(q);
    });
  }, [logs, actionFilter, query]);

  return (
    <GlassCard className="xl:col-span-12" id="audit-logs-section">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-indigo-500/15 text-indigo-500">
            <History className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
              Compliance &amp; Security Audit Logs
            </h2>
            <p className="text-xs text-[var(--lg-text-secondary)]">
              Immutable activity trail covering KYC submissions, document reviews, contact unlocks, and security events.
            </p>
          </div>
        </div>

        <GlassButton
          size="sm"
          variant="glass"
          disabled={loading}
          onClick={() => void fetchLogs()}
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} aria-hidden="true" />
          <span>Refresh Logs</span>
        </GlassButton>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
        <div className="sm:col-span-8">
          <GlassInput
            label="Search Logs"
            placeholder="Search by action, document ID, target, or metadata..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rightSlot={<Search className="h-4 w-4 text-[var(--lg-text-muted)]" />}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-4">
          <label
            htmlFor="audit-action-filter"
            className="block text-xs font-medium text-[var(--lg-text-secondary)]"
          >
            Action Filter
          </label>
          <select
            id="audit-action-filter"
            aria-label="Filter by action type"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="lg-glass-input h-9 w-full px-3 text-[13px] text-[var(--lg-text-primary)] focus:outline-none"
          >
            <option value="ALL">All Audit Actions ({logs.length})</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]">
          {error}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)]">
        {loading ? (
          <div className="p-6 text-center text-xs text-[var(--lg-text-secondary)]">
            Loading workspace audit events...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-6 text-center">
            <Shield className="h-5 w-5 text-[var(--lg-text-muted)]" aria-hidden="true" />
            <p className="text-xs text-[var(--lg-text-secondary)]">
              No matching audit events recorded yet.
            </p>
          </div>
        ) : (
          <div className="max-h-80 overflow-x-auto overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] text-[11px] uppercase tracking-wider text-[var(--lg-text-muted)]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Action</th>
                  <th className="px-3.5 py-2.5 font-semibold">Target</th>
                  <th className="px-3.5 py-2.5 font-semibold">Details</th>
                  <th className="px-3.5 py-2.5 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={cn(
                      'border-b border-[var(--lg-border-subtle)] last:border-b-0',
                      idx % 2 === 0
                        ? 'bg-[var(--lg-row-even)]'
                        : 'bg-[var(--lg-row-odd)]',
                    )}
                  >
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <GlassBadge tone="primary">{entry.action}</GlassBadge>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--lg-text-primary)] whitespace-nowrap">
                      {entry.targetType}:{entry.targetId}
                    </td>
                    <td className="max-w-xs truncate px-3.5 py-2.5 text-[11px] text-[var(--lg-text-secondary)]">
                      {formatMetadata(entry.metadata)}
                    </td>
                    <td className="lg-tabular px-3.5 py-2.5 text-[11px] text-[var(--lg-text-muted)] whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
