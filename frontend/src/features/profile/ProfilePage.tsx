import {
  CheckCircle2,
  KeyRound,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { useAuth } from '@/features/auth/useAuth';
import { authGateway } from '@/shared/api/authGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import {
  ChangePasswordRequestSchema,
  UpdateProfileRequestSchema,
} from '@/shared/contracts/auth';
import { cn } from '@/shared/utils/cn';

interface ProfilePageProps {
  onNavigate: (to: string) => void;
}

export function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, updateProfile } = useAuth();

  // Profile form state (keyed from user values on mount; ProfilePage renders when user is loaded)
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [companyName, setCompanyName] = useState(user?.companyName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [country, setCountry] = useState(user?.country ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');

  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change state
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

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const handleProfileSave = async (event: FormEvent) => {
    event.preventDefault();
    setProfileErrors({});
    setProfileFeedback(null);

    const parsed = UpdateProfileRequestSchema.safeParse({
      fullName,
      companyName,
      phone: phone.trim() || null,
      city: city.trim() || null,
      country: country.trim() || null,
      bio: bio.trim() || null,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setProfileErrors(nextErrors);
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile(parsed.data);
      setProfileFeedback({ type: 'success', text: 'Profile changes saved.' });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof ApiRequestError ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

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
      activeNav="profile"
      title="Account & Company Profile"
      subtitle="Manage your Sofons identity, company profile, and security credentials"
      onNavigate={onNavigate}
    >
      {/* Bento Grid */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Summary Card */}
          <GlassCard className="xl:col-span-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--lg-accent-primary)] to-[var(--lg-accent-supplier)] text-lg font-semibold text-white shadow-sm">
                {initials || 'SF'}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-[var(--lg-text-primary)]">
                  {user.fullName}
                </h2>
                <p className="truncate text-xs text-[var(--lg-text-secondary)]">{user.email}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <GlassBadge tone={user.emailVerified ? 'success' : 'warning'}>
                    <ShieldCheck className="h-3 w-3" />
                    <span>{user.emailVerified ? 'Verified' : 'Pending Verification'}</span>
                  </GlassBadge>
                </div>
              </div>
            </div>

            <dl className="mt-6 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] pb-2">
                <dt className="text-[var(--lg-text-muted)]">Company</dt>
                <dd className="font-medium text-[var(--lg-text-primary)]">{user.companyName}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--lg-border-subtle)] pb-2">
                <dt className="text-[var(--lg-text-muted)]">Location</dt>
                <dd className="text-[var(--lg-text-primary)]">
                  {[user.city, user.country].filter(Boolean).join(', ') || 'Not set'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--lg-text-muted)]">Mobile</dt>
                <dd className="lg-tabular font-mono text-[var(--lg-text-primary)]">
                  {user.phone ?? 'Not set'}
                </dd>
              </div>
            </dl>
          </GlassCard>

          {/* Edit Profile Card */}
          <GlassCard className="xl:col-span-8">
            <h2 className="text-lg font-semibold text-[var(--lg-text-primary)]">
              Profile Details
            </h2>
            <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
              Keep your personal, company, and trade contact details up to date.
            </p>

            {profileFeedback && (
              <div
                role="status"
                className={cn(
                  'mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border px-3.5 py-2.5 text-xs',
                  profileFeedback.type === 'success'
                    ? 'border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
                    : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
                )}
              >
                {profileFeedback.type === 'success' && <CheckCircle2 className="h-4 w-4" />}
                <span>{profileFeedback.text}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleProfileSave(e)} className="mt-5 space-y-4" noValidate>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <GlassInput
                  label="Full Name"
                  name="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={profileErrors.fullName}
                />
                <GlassInput
                  label="Company Name"
                  name="companyName"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  error={profileErrors.companyName}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <GlassInput
                  label="Mobile Phone"
                  name="phone"
                  value={phone}
                  placeholder="+91 9522990120"
                  onChange={(e) => setPhone(e.target.value)}
                  error={profileErrors.phone}
                />
                <GlassInput
                  label="City"
                  name="city"
                  value={city}
                  placeholder="Bengaluru"
                  onChange={(e) => setCity(e.target.value)}
                  error={profileErrors.city}
                />
                <GlassInput
                  label="Country"
                  name="country"
                  value={country}
                  placeholder="India"
                  onChange={(e) => setCountry(e.target.value)}
                  error={profileErrors.country}
                />
              </div>

              <GlassTextarea
                label="Business Summary / Bio"
                name="bio"
                placeholder="Describe your APIs, chemicals, GMP/ISO certifications, DMF status, or sourcing needs..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                error={profileErrors.bio}
              />

              <div className="flex justify-end">
                <GlassButton type="submit" variant="primary" disabled={savingProfile}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                </GlassButton>
              </div>
            </form>
          </GlassCard>

          {/* Change Password Card */}
          <GlassCard className="xl:col-span-12">
            <h2 className="text-lg font-semibold text-[var(--lg-text-primary)]">
              Security & Password
            </h2>
            <p className="mt-1 text-xs text-[var(--lg-text-secondary)]">
              Update your account password to keep your workspace secure.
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
                <GlassButton type="submit" variant="glass" disabled={savingPassword}>
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                </GlassButton>
              </div>
            </form>
          </GlassCard>
      </div>
    </WorkspaceShell>
  );
}
