import { Clock, Eye, EyeOff, LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { useAuth } from '@/features/auth/useAuth';
import { ApiRequestError } from '@/shared/api/httpClient';
import { LoginRequestSchema } from '@/shared/contracts/auth';
import { cn } from '@/shared/utils/cn';

interface LoginPageProps {
  onNavigate: (to: string) => void;
}

export function LoginPage({ onNavigate }: LoginPageProps) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPendingHold, setIsPendingHold] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setIsPendingHold(false);
    setFieldErrors({});

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      const rawHash = window.location.hash;
      const rawPath = rawHash.startsWith('#/')
        ? rawHash.slice(1).split('?')[0] ?? '/'
        : window.location.pathname;
      const currentPath = rawPath.replace(/\/+$/, '') || '/';
      const protectedRoutes = new Set(['/profile', '/catalog', '/buyer-catalog', '/matches', '/settings']);
      onNavigate(protectedRoutes.has(currentPath) ? currentPath : '/profile');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setIsPendingHold(err.code === 'ACCOUNT_PENDING_VERIFICATION');
        setFormError(err.message);
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Portal Sign In"
      title="Welcome back to Sofons"
      subtitle="Sign in to manage your Chemical, API & Pharma sourcing RFQs, supplier catalog, and account settings."
      onNavigate={onNavigate}
    >
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-[var(--lg-text-primary)]">Sign in</h2>
      </div>

      {formError && (
        <div
          role="alert"
          className={cn(
            'mb-4 rounded-[var(--lg-radius-sm)] border px-3.5 py-2.5 text-xs',
            isPendingHold
              ? 'border-[var(--lg-status-warning)]/45 bg-[var(--lg-status-warning-soft)] text-[var(--lg-text-primary)]'
              : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
          )}
        >
          {isPendingHold && (
            <p className="mb-1 flex items-center gap-1.5 font-semibold text-[var(--lg-status-warning)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Account On Hold — Pending Verification</span>
            </p>
          )}
          <p>{formError}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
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
            onClick={() => onNavigate('/forgot-password')}
            className="cursor-pointer text-xs font-medium text-[var(--lg-accent-primary)] hover:underline"
          >
            Forgot password?
          </button>
        </div>

        <GlassButton
          type="submit"
          variant="primary"
          className="w-full"
          disabled={submitting}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
        </GlassButton>
      </form>

      <p className="mt-5 text-center text-xs text-[var(--lg-text-secondary)]">
        New to Sofons?{' '}
        <button
          type="button"
          onClick={() => onNavigate('/signup')}
          className="cursor-pointer font-semibold text-[var(--lg-accent-primary)] hover:underline"
        >
          Create an account
        </button>
      </p>
    </AuthLayout>
  );
}
