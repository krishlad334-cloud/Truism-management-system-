import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/Feedback';
import { AuthSplitShell } from '../components/auth/AuthSplitShell';
import { PasswordField } from '../components/auth/PasswordField';
import { useAuth } from '../context/useAuth';
import { extractApiError } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromLocation = location.state?.from;
  const intendedPath = fromLocation
    ? `${fromLocation.pathname || '/'}${fromLocation.search || ''}`
    : '/';

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const passwordsMatch =
    form.password.length > 0 &&
    form.confirmPassword.length > 0 &&
    form.password === form.confirmPassword;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate(intendedPath, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitShell
      badge="Customer Account"
      headline="Start Your Scenic Journey Today"
      subtitle="Create a verified traveller account to lock tour seats, save contact preferences, and download official booking slips."
      image="/images/dest-coastal-bay.jpg"
      imageAlt="Turquoise palm-fringed coastal bay at sunset"
      highlights={[
        'Atomic seat reservations with live remaining-seat protection',
        'Transparent INR pricing with zero surprise fees',
        'Submit reschedule or cancellation requests online',
      ]}
    >
      <div className="space-y-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-orange-700">
            New Traveller Sign Up
          </span>
          <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
            Create Your Account
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Passwords are encrypted securely using bcrypt hashing on the server.
          </p>
        </div>

        <ErrorBanner error={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Full Name *
              </label>
              <input
                id="reg-name"
                type="text"
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 transition-all focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Mobile Number *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="9876543210"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 transition-all focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Email Address *
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="aarav@example.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 transition-all focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField
              id="reg-password"
              label="Password *"
              minLength={8}
              showStrength
              autoComplete="new-password"
              placeholder="Min 8 characters"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
            />

            <div className="space-y-1.5">
              <PasswordField
                id="reg-confirm-password"
                label="Confirm Password *"
                minLength={8}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
              />
              {form.confirmPassword.length > 0 && (
                <p
                  className={`text-[11px] font-semibold ${
                    passwordsMatch ? 'text-teal-700' : 'text-rose-600'
                  }`}
                >
                  {passwordsMatch ? '✓ Passwords match' : 'Passwords do not match'}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm shadow-orange-500/25 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
          >
            {submitting ? 'Creating account...' : 'Create Customer Account →'}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>Already registered with TripNova?</span>
          <Link
            to="/login"
            state={{ from: fromLocation }}
            className="font-extrabold text-teal-700 hover:text-teal-600 hover:underline"
          >
            Sign in instead →
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}
