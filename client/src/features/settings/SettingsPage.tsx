import {
  CheckCircle2,
  KeyRound,
  Palette,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { useTheme } from '@/design-system/useTheme';
import { useAuth } from '@/features/auth/useAuth';
import { authGateway } from '@/shared/api/authGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { AuditLogsCard } from '@/features/settings/AuditLogsCard';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import { ChangePasswordRequestSchema } from '@/shared/contracts/auth';
import { cn } from '@/shared/utils/cn';

interface SettingsPageProps {
  onNavigate: (to: string) => void;
}

export function SettingsPage({ onNavigate }: SettingsPageProps) {
  const { user } = useAuth();
  const { mode, resolvedTheme } = useTheme();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwFeedback, setPwFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) {
    return null;
  }

  const handlePasswordChange = async (event: FormEvent) => {
    event.preventDefault();
    setPwErrors({});
    setPwFeedback(null);

    const parsed = ChangePasswordRequestSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setPwErrors(nextErrors);
      return;
    }

    setSavingPassword(true);
    try {
      const res = await authGateway.changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setPwFeedback({
        type: 'error',
        text: err instanceof ApiRequestError ? err.message : 'Failed to update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <WorkspaceShell
      activeNav="settings"
      title="Workspace Settings"
      subtitle="Configure Liquid Glass appearance and password security"
      onNavigate={onNavigate}
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Appearance & Theme Mode */}
          <GlassCard className="xl:col-span-12">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
                  <Palette className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
                    Appearance &amp; Theme Mode
                  </h2>
                  <p className="text-xs text-[var(--lg-text-secondary)]">
                    Switch between Light, Dark, or OS Auto Liquid Glass mode
                  </p>
                </div>
              </div>
              <GlassBadge tone="primary">{resolvedTheme.toUpperCase()}</GlassBadge>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] p-4">
              <div className="text-xs">
                <p className="font-medium text-[var(--lg-text-primary)]">Active Preference</p>
                <p className="mt-0.5 text-[var(--lg-text-secondary)]">
                  Selected: <code className="font-mono">{mode}</code> • Resolved:{' '}
                  <code className="font-mono">{resolvedTheme}</code>
                </p>
              </div>
              <ThemeToggle />
            </div>
          </GlassCard>

          {/* Password Security */}
          <GlassCard className="xl:col-span-12">
            <h2 className="text-lg font-semibold text-[var(--lg-text-primary)]">
              Change Password
            </h2>
            <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
              Update your account password regularly to keep your workspace protected.
            </p>

            {pwFeedback && (
              <div
                role="status"
                className={cn(
                  'mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border px-3.5 py-2.5 text-xs',
                  pwFeedback.type === 'success'
                    ? 'border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
                    : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
                )}
              >
                {pwFeedback.type === 'success' && <CheckCircle2 className="h-4 w-4" />}
                <span>{pwFeedback.text}</span>
              </div>
            )}

            <form
              onSubmit={(e) => void handlePasswordChange(e)}
              className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3"
              noValidate
            >
              <GlassInput
                label="Current Password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                error={pwErrors.currentPassword}
              />
              <GlassInput
                label="New Password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={pwErrors.newPassword}
              />
              <GlassInput
                label="Confirm New Password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={pwErrors.confirmPassword}
              />
              <div className="flex justify-end md:col-span-3">
                <GlassButton type="submit" variant="primary" disabled={savingPassword}>
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                </GlassButton>
              </div>
            </form>
          </GlassCard>

          {/* Compliance & Security Audit Logs */}
          <AuditLogsCard />
      </div>
    </WorkspaceShell>
  );
}
