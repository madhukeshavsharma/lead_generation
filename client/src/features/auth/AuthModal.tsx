import { Clock, Eye, EyeOff, Layers, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { useAuth } from '@/features/auth/useAuth';
import { ApiRequestError } from '@/shared/api/httpClient';
import { clientEnv } from '@/shared/config/env';
import {
  isAuthSessionResponse,
  LoginRequestSchema,
  SignupRequestSchema,
  type SignupPendingResponse,
} from '@/shared/contracts/auth';
import { APP_CONFIG } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

export type AuthModalMode = 'login' | 'signup';

interface AuthModalProps {
  mode: AuthModalMode;
  notice?: string | null;
  onModeChange: (mode: AuthModalMode) => void;
  onClose: () => void;
  onSuccess: () => void;
  onForgotPassword: () => void;
}

function extractFieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>): Record<string, string> {
  const nextErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!nextErrors[key]) {
      nextErrors[key] = issue.message;
    }
  }
  return nextErrors;
}

/** Liquid Glass modal supporting both Sign In and Create Account without leaving the current page. */
export function AuthModal({
  mode,
  notice,
  onModeChange,
  onClose,
  onSuccess,
  onForgotPassword,
}: AuthModalProps) {
  const { login, signup } = useAuth();

  // Shared / Login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Signup-only fields
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPendingHoldError, setIsPendingHoldError] = useState(false);
  const [pendingSignupInfo, setPendingSignupInfo] = useState<SignupPendingResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const switchMode = (nextMode: AuthModalMode) => {
    if (nextMode === mode) return;
    setFieldErrors({});
    setFormError(null);
    setIsPendingHoldError(false);
    setPendingSignupInfo(null);
    onModeChange(nextMode);
  };

  const handleLoginSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setIsPendingHoldError(false);
    setFieldErrors({});

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      onSuccess();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setIsPendingHoldError(err.code === 'ACCOUNT_PENDING_VERIFICATION');
        setFormError(err.message);
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setIsPendingHoldError(false);
    setFieldErrors({});

    const parsed = SignupRequestSchema.safeParse({
      fullName,
      email,
      companyName,
      phone,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    setSubmitting(true);
    try {
      const result = await signup({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        companyName: parsed.data.companyName,
        phone: parsed.data.phone,
        password: parsed.data.password,
      });
      if (isAuthSessionResponse(result)) {
        onSuccess();
      } else {
        setPendingSignupInfo(result);
      }
    } catch (err) {
      setFormError(
        err instanceof ApiRequestError
          ? err.message
          : 'Could not create account right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isSignup = mode === 'signup';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-xs" onClick={onClose} />

      <div
        className={cn(
          'lg-glass-elevated lg-animate-fade-up relative z-10 max-h-[90vh] w-full overflow-y-auto p-6 sm:p-8',
          isSignup ? 'max-w-2xl' : 'max-w-md',
        )}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary)] text-white shadow-sm">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-[var(--lg-text-primary)]">
                {clientEnv.appName}
              </p>
              <p className="text-[11px] text-[var(--lg-text-muted)]">{APP_CONFIG.DOMAIN}</p>
            </div>
          </div>

          <GlassButton size="sm" variant="ghost" aria-label="Close authentication modal" onClick={onClose}>
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        <div className="mt-5">
          <h2
            id="auth-modal-title"
            className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)]"
          >
            {isSignup ? 'Create your Sofons account' : 'Welcome back to Sofons'}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--lg-text-secondary)]">
            {isSignup
              ? 'Register once to list APIs, intermediates & chemicals and post bulk sourcing RFQs.'
              : 'Sign in to access your Supplier Catalog, Buyer Catalog, Smart Matches, and Profile.'}
          </p>
        </div>

        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border border-[var(--lg-accent-primary)]/30 bg-[var(--lg-accent-primary-soft)]/50 px-3.5 py-2.5 text-xs text-[var(--lg-text-primary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--lg-accent-primary)]" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className={cn(
              'mt-4 rounded-[var(--lg-radius-sm)] border px-3.5 py-2.5 text-xs',
              isPendingHoldError
                ? 'border-[var(--lg-status-warning)]/45 bg-[var(--lg-status-warning-soft)] text-[var(--lg-text-primary)]'
                : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
            )}
          >
            {isPendingHoldError && (
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--lg-status-warning)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Account On Hold — Pending Verification</span>
              </p>
            )}
            <p>{formError}</p>
          </div>
        )}

        {pendingSignupInfo ? (
          <div className="mt-5 space-y-4 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-warning)]/40 bg-[var(--lg-status-warning-soft)] p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-[var(--lg-status-warning)]">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <GlassBadge tone="warning">Pending Admin Verification</GlassBadge>
                </div>
                <h3 className="text-base font-semibold text-[var(--lg-text-primary)]">
                  Account Created &amp; Placed on Hold
                </h3>
                <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                  {pendingSignupInfo.message}
                </p>
              </div>
            </div>

            <div className="lg-glass-input space-y-1.5 p-3 text-xs">
              <p className="font-semibold text-[var(--lg-text-primary)]">
                {pendingSignupInfo.user.companyName} ({pendingSignupInfo.user.email})
              </p>
              <p className="text-[var(--lg-text-secondary)]">
                Once verified, your account automatically receives the <strong>Free Tier</strong>:
                10 Buyer Leads · 1 Supplier Lead · 1 Company Contact · 0 Company Views.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2">
              <GlassButton
                size="sm"
                variant="glass"
                onClick={() => {
                  setPendingSignupInfo(null);
                  switchMode('login');
                }}
              >
                Return to Sign In
              </GlassButton>
              <GlassButton size="sm" variant="primary" onClick={onClose}>
                Done
              </GlassButton>
            </div>
          </div>
        ) : !isSignup ? (
          <form onSubmit={(e) => void handleLoginSubmit(e)} className="mt-5 space-y-4" noValidate>
            <GlassInput
              label="Work Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />

            <GlassInput
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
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

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onForgotPassword}
                className="cursor-pointer text-xs font-medium text-[var(--lg-accent-primary)] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <GlassButton
              type="submit"
              variant="primary"
              className="lg-glass-shine w-full"
              disabled={submitting}
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </GlassButton>

            <p className="pt-1 text-center text-xs text-[var(--lg-text-secondary)]">
              New to Sofons?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="cursor-pointer font-semibold text-[var(--lg-accent-primary)] hover:underline"
              >
                Create an account
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={(e) => void handleSignupSubmit(e)} className="mt-5 space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <GlassInput
                label="Full Name"
                name="fullName"
                placeholder="Aarav Mehta"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldErrors.fullName}
              />
              <GlassInput
                label="Company Name"
                name="companyName"
                placeholder="zcel India LLP"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                error={fieldErrors.companyName}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <GlassInput
                label="Work Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
              />
              <GlassInput
                label="Mobile (Optional)"
                name="phone"
                type="tel"
                placeholder="+91 9522990120"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <GlassInput
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                hint="Use 8+ chars with upper, lower & a number."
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
              <GlassInput
                label="Confirm Password"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={fieldErrors.confirmPassword}
              />
            </div>

            <div className="pt-1">
              <GlassButton
                type="submit"
                variant="primary"
                className="lg-glass-shine w-full"
                disabled={submitting}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
              </GlassButton>
            </div>

            <p className="pt-1 text-center text-xs text-[var(--lg-text-secondary)]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="cursor-pointer font-semibold text-[var(--lg-accent-primary)] hover:underline"
              >
                Sign in
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
