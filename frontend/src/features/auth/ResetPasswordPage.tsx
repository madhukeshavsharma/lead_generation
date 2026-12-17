import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { authGateway } from '@/shared/api/authGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { ResetPasswordRequestSchema } from '@/shared/contracts/auth';

interface ResetPasswordPageProps {
  initialToken: string;
  onNavigate: (to: string) => void;
}

export function ResetPasswordPage({ initialToken, onNavigate }: ResetPasswordPageProps) {
  const [token, setToken] = useState(initialToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = ResetPasswordRequestSchema.safeParse({
      token,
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
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await authGateway.resetPassword({
        token: parsed.data.token,
        newPassword: parsed.data.newPassword,
      });
      setSuccessMessage(res.message);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(err.message);
      } else {
        setFormError('Could not reset password. Please check your token and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Password Reset"
      title="Set a new password"
      subtitle="Choose a strong password with at least 8 characters, uppercase, lowercase, and a number."
      onNavigate={onNavigate}
    >
      <h2 className="mb-5 text-xl font-semibold text-[var(--lg-text-primary)]">
        Choose new password
      </h2>

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] px-3.5 py-2.5 text-xs text-[var(--lg-status-danger)]"
        >
          {formError}
        </div>
      )}

      {successMessage ? (
        <div className="space-y-4">
          <div className="rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] p-4 text-xs text-[var(--lg-text-primary)]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lg-status-success)]" />
              <p className="leading-relaxed">{successMessage}</p>
            </div>
          </div>

          <GlassButton variant="primary" className="w-full" onClick={() => onNavigate('/login')}>
            Continue to Sign In
          </GlassButton>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <GlassInput
            label="Reset Token"
            name="token"
            placeholder="Paste reset token from your email"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            error={fieldErrors.token}
          />

          <GlassInput
            label="New Password"
            name="newPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min 8 chars, upper, lower, digit"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors.newPassword}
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
            label="Confirm New Password"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
          />

          <GlassButton
            type="submit"
            variant="primary"
            className="w-full"
            disabled={submitting}
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Updating password...' : 'Reset Password'}</span>
          </GlassButton>

          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--lg-text-secondary)] hover:text-[var(--lg-text-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
