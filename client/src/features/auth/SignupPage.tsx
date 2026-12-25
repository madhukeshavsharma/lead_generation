import { Clock, Eye, EyeOff, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { useAuth } from '@/features/auth/useAuth';
import { ApiRequestError } from '@/shared/api/httpClient';
import {
  isAuthSessionResponse,
  SignupRequestSchema,
  type SignupPendingResponse,
} from '@/shared/contracts/auth';

interface SignupPageProps {
  onNavigate: (to: string) => void;
}

export function SignupPage({ onNavigate }: SignupPageProps) {
  const { signup } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingHold, setPendingHold] = useState<SignupPendingResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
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
      const result = await signup({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        companyName: parsed.data.companyName,
        phone: parsed.data.phone,
        password: parsed.data.password,
      });
      if (isAuthSessionResponse(result)) {
        onNavigate('/profile');
      } else {
        setPendingHold(result);
      }
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(err.message);
      } else {
        setFormError('Could not create account right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Create Account"
      title="Join the Sofons Chemical & Pharma Portal"
      subtitle="Register once to showcase APIs, intermediates & chemicals as a supplier and post bulk sourcing RFQs as a buyer."
      formSize="lg"
      onNavigate={onNavigate}
    >
      <div className="mb-7">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--lg-text-primary)]">
          Create your account
        </h2>
        <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
          Enter your personal and company details to get started.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-6 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-4 py-3 text-xs text-[var(--lg-status-danger)]"
        >
          {formError}
        </div>
      )}

      {pendingHold ? (
        <div className="space-y-4 rounded-[var(--lg-radius-md)] border border-[var(--lg-status-warning)]/40 bg-[var(--lg-status-warning-soft)] p-5">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--lg-status-warning)]" aria-hidden="true" />
            <div className="space-y-1">
              <GlassBadge tone="warning">Pending Verification Hold</GlassBadge>
              <h3 className="text-base font-semibold text-[var(--lg-text-primary)]">
                Account Created — Awaiting Admin Approval
              </h3>
              <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)]">
                {pendingHold.message}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <GlassButton size="sm" variant="glass" onClick={() => onNavigate('/')}>
              Browse Public Leads
            </GlassButton>
            <GlassButton size="sm" variant="primary" onClick={() => onNavigate('/login')}>
              Go to Sign In
            </GlassButton>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6" noValidate>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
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

        <div className="pt-2">
          <GlassButton
            type="submit"
            variant="primary"
            className="w-full"
            disabled={submitting}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
          </GlassButton>
        </div>
      </form>
      )}

      <p className="mt-7 text-center text-xs text-[var(--lg-text-secondary)]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="cursor-pointer font-semibold text-[var(--lg-accent-primary)] hover:underline"
        >
          Sign in
        </button>
      </p>
    </AuthLayout>
  );
}
