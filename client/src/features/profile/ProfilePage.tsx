import {
  Building2,
  Calendar,
  CheckCircle2,
  Crown,
  FlaskConical,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import businessCollaborationImg from '@/assets/business-collaboration.jpg';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { GlassInput } from '@/design-system/primitives/GlassInput';
import { GlassTextarea } from '@/design-system/primitives/GlassTextarea';
import { useAuth } from '@/features/auth/useAuth';
import { authGateway } from '@/shared/api/authGateway';
import { ApiRequestError } from '@/shared/api/httpClient';
import { BusinessDetailsSection } from '@/features/profile/BusinessDetailsSection';
import { KycComplianceCard } from '@/features/profile/KycComplianceCard';
import { UpgradeSubscriptionModal } from '@/shared/components/UpgradeSubscriptionModal';
import { WorkspaceShell } from '@/shared/components/WorkspaceShell';
import {
  type BusinessDetails,
  ChangePasswordRequestSchema,
  UpdateProfileRequestSchema,
} from '@/shared/contracts/auth';
import { cn } from '@/shared/utils/cn';

interface ProfilePageProps {
  onNavigate: (to: string) => void;
}

function extractFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>,
): Record<string, string> {
  const nextErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!nextErrors[key]) {
      nextErrors[key] = issue.message;
    }
  }
  return nextErrors;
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
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);

  const profileCompletion = useMemo(() => {
    if (!user) return 0;
    const checks = [
      Boolean(fullName.trim()),
      Boolean(companyName.trim()),
      Boolean(user.email.trim()),
      Boolean(phone.trim()),
      Boolean(city.trim()),
      Boolean(country.trim()),
      Boolean(bio.trim()),
      Boolean(user.emailVerified),
      Boolean(user.businessDetails?.gstVatNumber || user.businessDetails?.drugLicenseNo),
      Boolean((user.businessDetails?.certifications.length ?? 0) > 0),
      Boolean((user.businessDetails?.documents.length ?? 0) > 0),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [user, fullName, companyName, phone, city, country, bio]);

  if (!user) {
    return null;
  }

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const locationLabel = [city.trim(), country.trim()].filter(Boolean).join(', ') || 'Location not set';
  const memberSince = new Date(user.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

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
      setProfileErrors(extractFieldErrors(parsed.error.issues));
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        ...parsed.data,
        ...(user.businessDetails ? { businessDetails: user.businessDetails } : {}),
      });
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

  const handleSaveBusinessDetails = async (details: BusinessDetails) => {
    await updateProfile({
      fullName: fullName.trim() || user.fullName,
      companyName: companyName.trim() || user.companyName,
      phone: phone.trim() || null,
      city: city.trim() || null,
      country: country.trim() || null,
      bio: bio.trim() || null,
      businessDetails: details,
    });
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
      setPwErrors(extractFieldErrors(parsed.error.issues));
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

  const contactTiles = [
    {
      label: 'Company',
      value: companyName || user.companyName,
      icon: Building2,
      iconWrap: 'bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]',
    },
    {
      label: 'Work Email',
      value: user.email,
      icon: Mail,
      iconWrap: 'bg-[var(--lg-accent-buyer-soft)] text-[var(--lg-accent-buyer)]',
    },
    {
      label: 'Mobile',
      value: phone.trim() || 'Not set',
      icon: Phone,
      iconWrap: 'bg-[var(--lg-accent-supplier-soft)] text-[var(--lg-accent-supplier)]',
      mono: true,
    },
    {
      label: 'Location',
      value: locationLabel,
      icon: MapPin,
      iconWrap: 'bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]',
    },
  ];

  return (
    <WorkspaceShell
      activeNav="profile"
      title="Account & Company Profile"
      subtitle="Manage your Sofons identity, organization credentials, and account security"
      onNavigate={onNavigate}
    >
      <div className="space-y-4">
        {/* Vibrant Photographic Identity Banner */}
        <section
          aria-label="Organization Profile Banner"
          className="lg-animate-fade-up group relative overflow-hidden rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)]"
        >
          <img
            src={businessCollaborationImg}
            alt="Chemical, API and Pharma partner collaboration"
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#060d1f]/95 via-[#0b1936]/86 to-[#0b2738]/75"
          />

          <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center">
            {/* Avatar + Name + Badges */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative shrink-0 self-start sm:self-auto">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--lg-accent-primary)] via-[var(--lg-accent-buyer)] to-[var(--lg-accent-supplier)] p-[2px] shadow-xl">
                  <div className="flex h-full w-full items-center justify-center rounded-[14px] bg-slate-950/75 text-2xl font-bold tracking-tight text-white backdrop-blur-md">
                    {initials || 'SF'}
                  </div>
                </div>
                <span
                  title={user.emailVerified ? 'Verified Account' : 'Pending Verification'}
                  className={cn(
                    'absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#081226] text-white shadow-sm',
                    user.emailVerified
                      ? 'bg-[var(--lg-status-success)]'
                      : 'bg-[var(--lg-status-warning)]',
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>

              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md',
                      user.emailVerified
                        ? 'border-emerald-300/30 bg-emerald-500/20 text-emerald-200'
                        : 'border-amber-300/30 bg-amber-500/20 text-amber-200',
                    )}
                  >
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>{user.emailVerified ? 'Verified Partner' : 'Pending Verification'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-500/20 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200 backdrop-blur-md">
                    <FlaskConical className="h-3 w-3" aria-hidden="true" />
                    <span>Chemical, API &amp; Pharma</span>
                  </span>
                </div>

                <div>
                  <h2 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    {fullName || user.fullName}
                  </h2>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-200/90 sm:text-sm">
                    <span className="font-medium text-sky-200">{companyName || user.companyName}</span>
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                      <span>{locationLabel}</span>
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Profile Readiness Card */}
            <div className="w-full shrink-0 rounded-[var(--lg-radius-md)] border border-white/20 bg-slate-950/60 p-4 backdrop-blur-xl lg:w-64">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-200">Profile Readiness</span>
                <span className="lg-tabular font-mono text-sm font-bold text-cyan-300">
                  {profileCompletion}%
                </span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="lg-progress-fill h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400"
                  style={{ width: `${profileCompletion}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-sky-300" aria-hidden="true" />
                  <span>Joined {memberSince}</span>
                </span>
                <span className="text-emerald-300">Buyer &amp; Supplier</span>
              </div>
            </div>
          </div>
        </section>

        {/* Colorful Bento Grid */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left Column: Snapshot & Capabilities */}
          <div className="space-y-4 xl:col-span-4">
            {/* Contact Snapshot Card */}
            <GlassCard className="relative overflow-hidden p-5">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--lg-accent-primary)] via-[var(--lg-accent-buyer)] to-[var(--lg-status-success)]"
              />
              <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                Organization Snapshot
              </h3>
              <p className="mt-0.5 text-xs text-[var(--lg-text-muted)]">
                Verified trade identity shared on matched RFQs
              </p>

              <div className="mt-4 space-y-2.5">
                {contactTiles.map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <div
                      key={tile.label}
                      className="flex items-center gap-3 rounded-[var(--lg-radius-sm)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/65 p-2.5"
                    >
                      <div
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)]',
                          tile.iconWrap,
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--lg-text-muted)]">{tile.label}</p>
                        <p
                          className={cn(
                            'truncate text-xs font-semibold text-[var(--lg-text-primary)]',
                            tile.mono && 'lg-tabular font-mono',
                          )}
                        >
                          {tile.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>

            {/* Subscription & Quotas Card */}
            {user.subscription && (
              <GlassCard className="relative overflow-hidden p-5">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                      <Crown className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                        Subscription &amp; Quotas
                      </h3>
                      <p className="text-[11px] text-[var(--lg-text-muted)]">
                        {user.subscription.planName}
                      </p>
                    </div>
                  </div>
                  <GlassButton
                    size="sm"
                    variant="primary"
                    onClick={() => setUpgradeModalOpen(true)}
                  >
                    Upgrade
                  </GlassButton>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    {
                      label: 'Buyer Leads',
                      counter: user.subscription.buyerLeads,
                      bar: 'from-cyan-500 to-blue-500',
                    },
                    {
                      label: 'Supplier Leads',
                      counter: user.subscription.supplierLeads,
                      bar: 'from-indigo-500 to-violet-500',
                    },
                    {
                      label: 'Company Contacts',
                      counter: user.subscription.companyContacts,
                      bar: 'from-emerald-500 to-teal-500',
                    },
                    {
                      label: 'Company Views',
                      counter: user.subscription.companyViews,
                      bar: 'from-amber-500 to-orange-500',
                    },
                  ].map((item) => {
                    const pct =
                      item.counter.limit > 0
                        ? Math.round((item.counter.remaining / item.counter.limit) * 100)
                        : 0;
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--lg-text-secondary)]">{item.label}</span>
                          <span
                            className={cn(
                              'lg-tabular font-mono font-semibold',
                              item.counter.remaining === 0
                                ? 'text-[var(--lg-status-danger)]'
                                : 'text-[var(--lg-text-primary)]',
                            )}
                          >
                            {item.counter.remaining} / {item.counter.limit} left
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--lg-surface-input)]">
                          <div
                            className={cn('h-full rounded-full bg-gradient-to-r', item.bar)}
                            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            )}

            {/* Security & Password Card */}
            <GlassCard className="relative overflow-hidden p-5">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--lg-accent-supplier)] to-[var(--lg-status-success)]"
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-[var(--lg-accent-supplier)] to-[var(--lg-status-success)] text-white shadow-sm">
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--lg-text-primary)]">
                      Security &amp; Password
                    </h3>
                    <p className="text-[11px] text-[var(--lg-text-muted)]">
                      Keep your workspace credentials secure
                    </p>
                  </div>
                </div>
                <GlassBadge tone="success">Protected</GlassBadge>
              </div>

              {pwFeedback && (
                <div
                  role="status"
                  className={cn(
                    'mt-3 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border px-3 py-2 text-xs',
                    pwFeedback.type === 'success'
                      ? 'border-[var(--lg-status-success)]/40 bg-[var(--lg-status-success-soft)] text-[var(--lg-status-success)]'
                      : 'border-[var(--lg-status-danger)]/40 bg-[var(--lg-status-danger-soft)] text-[var(--lg-status-danger)]',
                  )}
                >
                  {pwFeedback.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                  <span>{pwFeedback.text}</span>
                </div>
              )}

              <form onSubmit={(e) => void handlePasswordChange(e)} className="mt-4 space-y-3" noValidate>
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
                <div className="flex justify-end pt-1">
                  <GlassButton
                    type="submit"
                    size="sm"
                    variant="glass"
                    className="w-full"
                    disabled={savingPassword}
                  >
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
                  </GlassButton>
                </div>
              </form>
            </GlassCard>
          </div>

          {/* Right Column: Profile & Business Details */}
          <div className="space-y-4 xl:col-span-8">
            {/* Edit Profile Card */}
            <GlassCard className="relative overflow-hidden p-6">
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[var(--lg-accent-primary)] to-[var(--lg-accent-buyer)]"
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-[var(--lg-accent-primary)] to-[var(--lg-accent-buyer)] text-white shadow-sm">
                    <UserCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-[var(--lg-text-primary)]">
                      Profile &amp; Organization Details
                    </h2>
                    <p className="text-xs text-[var(--lg-text-secondary)]">
                      Keep your personal, company, and trade contact details up to date.
                    </p>
                  </div>
                </div>
                <GlassBadge tone="primary">Public Card</GlassBadge>
              </div>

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
                  <GlassButton
                    type="submit"
                    variant="primary"
                    className="lg-glass-shine"
                    disabled={savingProfile}
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
                  </GlassButton>
                </div>
              </form>
            </GlassCard>

            {/* Pharma & Chemical Business Details + Document Uploads */}
            <BusinessDetailsSection
              key={user.id}
              initialDetails={user.businessDetails}
              onSaveBusinessDetails={handleSaveBusinessDetails}
            />

            {/* Organization KYC & Admin Verification */}
            <KycComplianceCard key={`kyc-${user.id}`} />
          </div>
        </div>
      </div>

      <UpgradeSubscriptionModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        onNavigate={onNavigate}
      />
    </WorkspaceShell>
  );
}
