import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner, LoadingState, StatusBadge } from '../components/Feedback';
import { PasswordField } from '../components/auth/PasswordField';
import { useAuth } from '../context/useAuth';
import { useAsyncData } from '../hooks/useAsyncData';
import { apiClient, extractApiError } from '../services/api';

export function ProfilePage() {
  const { refreshProfile, setUser } = useAuth();
  const [draftProfile, setDraftProfile] = useState(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [profileSuccess, setProfileSuccess] = useState('');

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState(null);
  const [pwSuccess, setPwSuccess] = useState('');

  const fetchMe = useCallback(async () => {
    const u = await refreshProfile();
    return {
      name: u.name || '',
      phone: u.phone || '',
      address: u.address || '',
      email: u.email || '',
      role: u.role || '',
    };
  }, [refreshProfile]);

  const { data: fetchedProfile, loading, error: loadError, reload } = useAsyncData(
    fetchMe,
    'Failed to load profile'
  );

  const profileForm = draftProfile || fetchedProfile || {
    name: '',
    phone: '',
    address: '',
    email: '',
    role: '',
  };

  function updateProfileField(field, value) {
    setDraftProfile((prev) => ({ ...(prev || fetchedProfile), [field]: value }));
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess('');
    setProfileSaving(true);
    try {
      const res = await apiClient.patch('/auth/me', {
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
      });
      const updated = res.data.data.user;
      setUser(updated);
      setDraftProfile({
        name: updated.name || '',
        phone: updated.phone || '',
        address: updated.address || '',
        email: updated.email || '',
        role: updated.role || '',
      });
      setProfileSuccess('Profile updated successfully.');
    } catch (err) {
      setProfileError(extractApiError(err, 'Unable to update profile'));
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPwError(null);
    setPwSuccess('');

    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmNewPassword) {
      setPwError('New password and confirmation do not match');
      return;
    }

    setPwSaving(true);
    try {
      const res = await apiClient.patch('/auth/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess(res.data.data.message || 'Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      setPwError(extractApiError(err, 'Unable to update password'));
    } finally {
      setPwSaving(false);
    }
  }

  if (loading) return <LoadingState label="Loading your account profile..." />;
  if (loadError) {
    return (
      <div className="tn-container py-10">
        <ErrorBanner error={loadError} onRetry={reload} />
      </div>
    );
  }

  const initials = (profileForm.name || 'TN')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const pwMatches =
    pwForm.newPassword.length > 0 &&
    pwForm.confirmNewPassword.length > 0 &&
    pwForm.newPassword === pwForm.confirmNewPassword;

  return (
    <div className="bg-[#FAF9F6] min-h-[78vh]">
      {/* Dark Midnight & Teal Hero Header */}
      <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#0F766E] text-white py-11 border-b border-slate-800">
        <div className="tn-container flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-15 w-15 rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 text-slate-950 flex items-center justify-center text-xl font-extrabold shadow-lg shrink-0 font-display">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold font-display">{profileForm.name}</h1>
                <StatusBadge status="active" label={profileForm.role || 'customer'} />
              </div>
              <p className="text-xs sm:text-sm text-teal-200/80 mt-0.5">{profileForm.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/account/bookings"
              className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-bold text-white transition-colors"
            >
              My Bookings
            </Link>
            <Link
              to="/packages"
              className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 transition-all"
            >
              Explore Packages →
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="tn-container py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleProfileSubmit}
          className="lg:col-span-6 rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-5 animate-fade-up"
        >
          <div className="border-b border-slate-100 pb-4">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
              Contact Defaults
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 font-display mt-0.5">
              Personal Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pre-filled automatically during trip checkout and digital boarding slip creation.
            </p>
          </div>

          <ErrorBanner error={profileError} />
          {profileSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
              {profileSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5" htmlFor="prof-email">
                Email (Fixed)
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={profileForm.email}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5" htmlFor="prof-role">
                Account Role
              </label>
              <input
                id="prof-role"
                type="text"
                disabled
                value={profileForm.role}
                className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 capitalize cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5" htmlFor="prof-name">
              Full Name *
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => updateProfileField('name', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5" htmlFor="prof-phone">
              Phone Number *
            </label>
            <input
              id="prof-phone"
              type="tel"
              required
              value={profileForm.phone}
              onChange={(e) => updateProfileField('phone', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5" htmlFor="prof-address">
              Home / Pickup Address
            </label>
            <textarea
              id="prof-address"
              rows={2}
              value={profileForm.address}
              onChange={(e) => updateProfileField('address', e.target.value)}
              placeholder="City, Street, Landmark"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
          >
            {profileSaving ? 'Saving Profile...' : 'Save Personal Info'}
          </button>
        </form>

        {/* Password Update Panel */}
        <form
          onSubmit={handlePasswordSubmit}
          className="lg:col-span-6 rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-5 animate-fade-up-delay-1"
        >
          <div className="border-b border-slate-100 pb-4 flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                Security Settings
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 font-display mt-0.5">
                Reset / Update Password
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify your current password and store a fresh bcrypt-hashed secret.
              </p>
            </div>
            <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-1 text-[10px] font-extrabold uppercase text-teal-700">
              Bcrypt Protected
            </span>
          </div>

          <ErrorBanner error={pwError} />
          {pwSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
              {pwSuccess}
            </div>
          )}

          <PasswordField
            id="pw-current"
            label="Current Password *"
            autoComplete="current-password"
            value={pwForm.currentPassword}
            onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
          />

          <PasswordField
            id="pw-new"
            label="New Password *"
            minLength={8}
            showStrength
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={pwForm.newPassword}
            onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
          />

          <div className="space-y-1.5">
            <PasswordField
              id="pw-confirm"
              label="Confirm New Password *"
              minLength={8}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={pwForm.confirmNewPassword}
              onChange={(e) => setPwForm((p) => ({ ...p, confirmNewPassword: e.target.value }))}
            />
            {pwForm.confirmNewPassword.length > 0 && (
              <p
                className={`text-[11px] font-semibold ${
                  pwMatches ? 'text-teal-700' : 'text-rose-600'
                }`}
              >
                {pwMatches ? '✓ New passwords match' : 'Passwords do not match'}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={pwSaving}
            className="w-full sm:w-auto rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {pwSaving ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
