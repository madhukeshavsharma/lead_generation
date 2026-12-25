import { Eye, EyeOff, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { ThemeToggle } from '@/design-system/primitives/ThemeToggle';
import { useAuth } from '@/features/auth/useAuth';
import { adminGateway } from '@/shared/api/adminGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { adminEnv } from '@/shared/config/env';
import { CreateAdminFormSchema, LoginRequestSchema } from '@/shared/contracts/auth';

export function AdminLoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // One-time bootstrap setup mode shown only when 0 admin accounts exist
  const [adminExists, setAdminExists] = useState(true);
  const [setupMode, setSetupMode] = useState(false);
  const [fullName, setFullName] = useState('Sofons Super Admin');
  const [companyName, setCompanyName] = useState('Sofons Operations Console (zcel India LLP)');

  useEffect(() => {
    let active = true;
    adminGateway
      .checkAdminExists()
      .then((exists) => {
        if (active) setAdminExists(exists);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
    } catch (err) {
      setFormError(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to sign in to Admin Console right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAdminSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSuccessNotice(null);
    setFieldErrors({});

    const parsed = CreateAdminFormSchema.safeParse({
      fullName,
      email,
      companyName,
      password,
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

    setSubmitting(true);
    try {
      const created = await adminGateway.createAdmin(parsed.data);
      setAdminExists(true);
      setSetupMode(false);
      setSuccessNotice(`${created.message} Sign in now with ${created.user.email}.`);
    } catch (err) {
      setFormError(
        err instanceof ApiRequestError ? err.message : 'Unable to create administrator account.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="lg-ambient-canvas relative flex min-h-screen flex-col justify-between overflow-hidden p-4 sm:p-6">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="lg-orb-drift absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[var(--lg-accent-primary-soft)] blur-3xl" />
        <div className="lg-orb-drift-slow absolute bottom-0 right-0 h-96 w-96 rounded-full bg-[var(--lg-accent-buyer-soft)] blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--lg-text-primary)]">{adminEnv.appName}</p>
            <p className="text-[11px] text-[var(--lg-text-muted)]">Operations &amp; Compliance Console</p>
          </div>
        </div>
        <ThemeToggle size="sm" />
      </header>

      <main className="relative z-10 mx-auto my-8 w-full max-w-md">
        <GlassCard variant="elevated" className="p-6 sm:p-8">
          <div className="space-y-2">
            <GlassBadge tone="primary">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Admin RBAC Protected</span>
            </GlassBadge>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
              {setupMode ? 'Create Primary Admin Account' : 'Sign in to Admin Console'}
            </h1>
            <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)]">
              {setupMode
                ? 'Initialize the sole administrator account for this platform (maximum 1 admin allowed).'
                : 'Approve pending accounts, verify KYC dossiers, allocate subscription quotas, and moderate platform activity.'}
            </p>
          </div>

          {successNotice && (
            <div
              role="status"
              className="mt-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-success)]"
            >
              {successNotice}
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="mt-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]"
            >
              {formError}
            </div>
          )}

          <form
            onSubmit={(e) => void (setupMode ? handleCreateAdminSubmit(e) : handleSubmit(e))}
            className="mt-5 space-y-4"
            noValidate
          >
            {setupMode && (
              <>
                <GlassInput
                  label="Administrator Name"
                  name="fullName"
                  placeholder="Sofons Super Admin"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={fieldErrors.fullName}
                />
                <GlassInput
                  label="Organization Name"
                  name="companyName"
                  placeholder="Sofons Operations Console (zcel India LLP)"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  error={fieldErrors.companyName}
                />
              </>
            )}

            <GlassInput
              label="Administrator Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@sofons.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />

            <GlassInput
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={setupMode ? 'new-password' : 'current-password'}
              placeholder="Enter administrator password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="cursor-pointer p-1 hover:text-[var(--lg-text-primary)]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />

            <GlassButton
              type="submit"
              variant="primary"
              className="w-full"
              disabled={submitting}
            >
              {setupMode ? (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'Creating Admin...' : 'Create Admin Account'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'Verifying Admin Session...' : 'Sign In as Admin'}</span>
                </>
              )}
            </GlassButton>
          </form>

          {!adminExists && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setFieldErrors({});
                  setSetupMode((prev) => !prev);
                }}
                className="cursor-pointer text-xs font-medium text-[var(--lg-accent-primary)] hover:underline"
              >
                {setupMode
                  ? 'Already have the admin account? Back to Sign In'
                  : 'First-time setup? Create primary admin account'}
              </button>
            </div>
          )}

          {adminEnv.useMockApi && (
            <p className="mt-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)] px-3 py-2 text-[11px] text-[var(--lg-text-muted)]">
              Mock Mode Credentials: <span className="font-mono">admin@sofons.com</span> /{' '}
              <span className="font-mono">Password123</span>
            </p>
          )}
        </GlassCard>
      </main>

      <footer className="relative z-10 text-center text-xs text-[var(--lg-text-muted)]">
        Sofons Admin Portal (Port 3000) • zcel India LLP
      </footer>
    </div>
  );
}
