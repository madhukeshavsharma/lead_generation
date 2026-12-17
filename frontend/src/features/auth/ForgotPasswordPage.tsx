import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { authGateway } from '@/shared/api/authGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { ForgotPasswordRequestSchema } from '@/shared/contracts/auth';

interface ForgotPasswordPageProps {
  onNavigate: (to: string) => void;
}

export function ForgotPasswordPage({ onNavigate }: ForgotPasswordPageProps) {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldError(undefined);
    setFormError(null);

    const parsed = ForgotPasswordRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Enter a valid email');
      return;
    }

    setSubmitting(true);
    try {
      const response = await authGateway.forgotPassword(parsed.data);
      setSubmittedMessage(response.message);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to send reset request. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Account Recovery"
      title="Forgot your password?"
      subtitle="Enter your registered work email and we will send you a secure, time-limited password reset link."
      onNavigate={onNavigate}
    >
      <h2 className="mb-2 text-xl font-semibold text-[var(--lg-text-primary)]">
        Reset your password
      </h2>
      <p className="mb-5 text-xs text-[var(--lg-text-secondary)]">
        We never confirm whether an email exists in our system for your security.
      </p>

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]"
        >
          {formError}
        </div>
      )}

      {submittedMessage ? (
        <div className="space-y-4">
          <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] p-4 text-xs text-[var(--lg-text-primary)]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-status-success)]" />
              <p className="leading-relaxed">{submittedMessage}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <GlassButton variant="glass" onClick={() => onNavigate('/login')}>
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Sign In</span>
            </GlassButton>
            <GlassButton variant="ghost" onClick={() => onNavigate('/reset-password')}>
              Have a reset token?
            </GlassButton>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <GlassInput
            label="Work Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldError}
          />

          <GlassButton
            type="submit"
            variant="primary"
            className="w-full"
            disabled={submitting}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Sending link...' : 'Send Reset Link'}</span>
          </GlassButton>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/reset-password')}
              className="cursor-pointer font-medium text-[var(--lg-accent-primary)] hover:underline"
            >
              Enter token manually
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
