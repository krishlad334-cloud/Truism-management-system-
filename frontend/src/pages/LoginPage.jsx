import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ErrorBanner } from '../components/Feedback';
import { AuthSplitShell } from '../components/auth/AuthSplitShell';
import { PasswordField } from '../components/auth/PasswordField';
import { useAuth } from '../context/useAuth';
import { extractApiError } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromLocation = location.state?.from;
  const intendedPath = fromLocation
    ? `${fromLocation.pathname || '/'}${fromLocation.search || ''}`
    : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate(intendedPath, { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitShell
      badge="Portal Access"
      headline="Sign In to Manage Your Trips"
      subtitle="Access confirmed tour departures, download instant PDF booking slips, or open the Admin Operations Console."
      image="/images/hero-alpine.jpg"
      imageAlt="Scenic alpine mountain valley and mountain rail"
      highlights={[
        'In-memory JWT session security with automatic refresh reset',
        'Role-aware access for Customers and Operations Admins',
        'Instant PDF boarding slips & cancellation/reschedule tracking',
      ]}
    >
      <div className="space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-teal-700">
            Account Sign In
          </span>
          <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-slate-900 font-display">
            Welcome Back to TripNova
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Enter your registered email address and password below.
          </p>
        </div>

        <ErrorBanner error={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-500/15 focus:outline-none"
            />
          </div>

          <PasswordField
            id="login-password"
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
            Need to rotate your password? Sign in and visit{' '}
            <span className="font-bold text-teal-700">Account Profile → Security Settings</span>.
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm shadow-orange-500/25 hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 transition-all cursor-pointer"
          >
            {submitting ? 'Signing in...' : 'Sign In →'}
          </button>
        </form>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>New traveller on TripNova?</span>
          <Link
            to="/register"
            state={{ from: fromLocation }}
            className="font-extrabold text-teal-700 hover:text-teal-600 hover:underline"
          >
            Create a customer account →
          </Link>
        </div>
      </div>
    </AuthSplitShell>
  );
}
