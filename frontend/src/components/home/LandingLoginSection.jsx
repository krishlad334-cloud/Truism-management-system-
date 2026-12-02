import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { extractApiError } from '../../services/api';
import { ErrorBanner } from '../Feedback';

export function LandingLoginSection() {
  const { isAuthenticated, isAdmin, user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const loggedUser = await login({ email: email.trim(), password });
      setEmail('');
      setPassword('');
      if (loggedUser.role === 'admin') {
        navigate('/admin');
      }
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="landing-login"
      className="relative overflow-hidden bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#0F766E] py-16 text-white"
    >
      <div
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative tn-container grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-center">
        <div className="lg:col-span-6 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 border border-teal-400/30 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-teal-300">
            Direct Portal Access
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight font-display">
            {isAuthenticated
              ? `Welcome back, ${user?.name}!`
              : 'Sign In Directly From the Storefront'}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            {isAuthenticated
              ? isAdmin
                ? 'Signed in with Administrator privileges. Jump into the TMS Operations Console to manage departures, fleet, and customer requests.'
                : 'Your traveller session is active. Explore upcoming departures, complete instant demo bookings, and download PDF slips.'
              : 'Customers can sign in right here to unlock checkout and booking slips. Admins signing in are routed straight to the Admin Console.'}
          </p>

          <div className="pt-2 grid grid-cols-2 gap-3 max-w-md text-xs text-slate-300">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <p className="font-bold text-white">Bcrypt Security</p>
              <p className="text-slate-400 mt-0.5">Hashed credentials + JWT memory</p>
            </div>
            <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
              <p className="font-bold text-white">Role Aware Routing</p>
              <p className="text-slate-400 mt-0.5">Traveller account &amp; Admin console</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          {isAuthenticated ? (
            <div className="rounded-3xl bg-white text-slate-900 p-7 shadow-2xl border border-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-teal-700">
                  Active {user?.role} session
                </span>
                <p className="mt-2.5 text-xl font-extrabold font-display text-slate-900">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  to={isAdmin ? '/admin' : '/account/bookings'}
                  className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-5 py-2.5 text-xs font-extrabold text-white hover:from-orange-600 hover:to-orange-700 shadow-sm"
                >
                  {isAdmin ? 'Open Admin Console →' : 'Go to My Bookings →'}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl bg-white text-slate-900 p-6 sm:p-7 shadow-2xl space-y-4 border border-white/80"
            >
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 font-display">Quick Storefront Sign In</h3>
                <p className="text-xs text-slate-500">Access saved bookings, PDF passes, or TMS console</p>
              </div>

              <ErrorBanner error={error} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="landing-email">
                    Email Address
                  </label>
                  <input
                    id="landing-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5" htmlFor="landing-password">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="landing-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 pr-14 text-sm text-slate-900 focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-500 hover:text-teal-700 cursor-pointer"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-500">
                  New traveller?{' '}
                  <Link to="/register" className="font-bold text-teal-700 hover:underline">
                    Create an account →
                  </Link>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-sm shadow-orange-500/25 hover:from-orange-600 hover:to-orange-700 disabled:opacity-60 transition-all cursor-pointer"
                >
                  {submitting ? 'Signing in...' : 'Sign In →'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
