import { CheckCircle2, Eye, EyeOff, KeyRound, Server, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { useAuth } from '@/features/auth/useAuth';
import { adminGateway } from '@/shared/api/adminGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { AdminShell } from '@/shared/components/AdminShell';
import { adminEnv } from '@/shared/config/env';
import { ChangePasswordFormSchema } from '@/shared/contracts/auth';

interface AdminSettingsPageProps {
  onNavigate: (to: string) => void;
}

export function AdminSettingsPage({ onNavigate }: AdminSettingsPageProps) {
  const { adminUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFeedback(null);

    const parsed = ChangePasswordFormSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setSavingPassword(true);
    try {
      const res = await adminGateway.changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiRequestError ? err.message : 'Unable to update admin password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminShell
      activeNav="settings"
      title="Admin Preferences"
      subtitle="Console appearance, administrator identity, security credentials, and API endpoint"
      onNavigate={onNavigate}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GlassCard className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                Theme Mode
              </h2>
              <p className="text-xs text-[var(--lg-text-muted)]">
                Switch between Frosted Light, Obsidian Dark, or OS System theme.
              </p>
            </div>
            <ThemeToggle />
          </div>

          <div className="lg-glass-input flex items-center justify-between gap-3 p-3.5 text-xs">
            <div className="flex items-center gap-2.5">
              <Server className="h-4 w-4 text-sky-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[var(--lg-text-primary)]">Backend API Base</p>
                <p className="font-mono text-[11px] text-[var(--lg-text-muted)]">
                  {adminEnv.apiBaseUrl}
                </p>
              </div>
            </div>
            <GlassBadge tone={adminEnv.useMockApi ? 'warning' : 'success'}>
              {adminEnv.useMockApi ? 'Mock Mode' : 'Live API'}
            </GlassBadge>
          </div>
        </GlassCard>

        {adminUser && (
          <GlassCard className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                Active Administrator Session
              </h2>
              <GlassBadge tone="success">
                <ShieldCheck className="h-3 w-3" /> {adminUser.role ?? 'ADMIN'}
              </GlassBadge>
            </div>
            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="lg-glass-input p-2.5">
                <dt className="text-[10px] text-[var(--lg-text-muted)]">Name</dt>
                <dd className="mt-0.5 font-semibold">{adminUser.fullName}</dd>
              </div>
              <div className="lg-glass-input p-2.5">
                <dt className="text-[10px] text-[var(--lg-text-muted)]">Email</dt>
                <dd className="mt-0.5 font-mono">{adminUser.email}</dd>
              </div>
              <div className="lg-glass-input p-2.5">
                <dt className="text-[10px] text-[var(--lg-text-muted)]">User ID</dt>
                <dd className="mt-0.5 font-mono">{adminUser.id}</dd>
              </div>
              <div className="lg-glass-input p-2.5">
                <dt className="text-[10px] text-[var(--lg-text-muted)]">Company ID</dt>
                <dd className="mt-0.5 font-mono">{adminUser.companyId}</dd>
              </div>
            </dl>
          </GlassCard>
        )}

        <GlassCard className="space-y-4 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-xs">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                  Security &amp; Password
                </h2>
                <p className="text-xs text-[var(--lg-text-muted)]">
                  Update your administrator password (minimum 8 characters with uppercase, lowercase, and number).
                </p>
              </div>
            </div>
            <GlassButton
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowPasswords((prev) => !prev)}
            >
              {showPasswords ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Show</span>
                </>
              )}
            </GlassButton>
          </div>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={
                feedback.type === 'success'
                  ? 'flex items-center gap-2 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-success)]'
                  : 'rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]'
              }
            >
              {feedback.type === 'success' && (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form
            onSubmit={(e) => void handlePasswordSubmit(e)}
            className="grid grid-cols-1 gap-3 md:grid-cols-3"
            noValidate
          >
            <GlassInput
              label="Current Password"
              name="currentPassword"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={fieldErrors.currentPassword}
            />
            <GlassInput
              label="New Password"
              name="newPassword"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 chars, mixed case + number"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={fieldErrors.newPassword}
            />
            <GlassInput
              label="Confirm New Password"
              name="confirmPassword"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
            />

            <div className="flex justify-end md:col-span-3">
              <GlassButton type="submit" variant="primary" size="sm" disabled={savingPassword}>
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingPassword ? 'Updating Password...' : 'Update Admin Password'}</span>
              </GlassButton>
            </div>
          </form>
        </GlassCard>
      </div>
    </AdminShell>
  );
}
