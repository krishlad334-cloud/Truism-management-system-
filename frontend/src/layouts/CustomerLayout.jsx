import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/useAuth';

const CURRENT_YEAR = new Date().getFullYear();

export function CustomerLayout() {
  const { user, isAuthenticated, isCustomer, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-teal-50 text-teal-700 border border-teal-200/80 shadow-2xs'
        : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100/80'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-slate-900 overflow-x-clip">
      {/* Minimal Status Ribbon */}
      <div className="bg-[#0B1120] text-slate-300 text-[11px] sm:text-xs py-2 border-b border-slate-800/80">
        <div className="tn-container flex items-center justify-between gap-2">
          <p className="font-medium flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" aria-hidden="true" />
            Verified Fixed-Departure Tours <span className="text-slate-600">·</span> Assigned Highway Fleet{' '}
            <span className="hidden sm:inline text-slate-600">·</span>{' '}
            <span className="hidden sm:inline">Instant Digital Boarding Slips</span>
          </p>
          <span className="hidden sm:inline text-slate-400 font-medium">INR (₹) Standard · IST Dispatch</span>
        </div>
      </div>

      {/* Single Clean Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 glass-panel border-b border-slate-200/80 shadow-xs">
        <div className="tn-container">
          <div className="flex h-16 sm:h-[70px] items-center justify-between gap-4">
            <Link to="/" onClick={() => setMobileOpen(false)} className="shrink-0">
              <BrandLogo size="md" showTagline />
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/destinations" className={navLinkClass}>
                Destinations
              </NavLink>
              <NavLink to="/packages" className={navLinkClass}>
                Packages
              </NavLink>
              <NavLink to="/about" className={navLinkClass}>
                About
              </NavLink>
              <NavLink to="/contact" className={navLinkClass}>
                Contact
              </NavLink>
              {isCustomer && (
                <NavLink to="/account/bookings" className={navLinkClass}>
                  My Bookings
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin Console
                </NavLink>
              )}
            </nav>

            <div className="hidden md:flex items-center gap-2.5">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/login"
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:border-teal-300 hover:text-teal-700 hover:bg-teal-50/40 transition-all"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm shadow-orange-500/20 hover:from-orange-600 hover:to-orange-700 transition-all"
                  >
                    Register
                  </Link>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  {isCustomer && (
                    <Link
                      to="/account/profile"
                      className="inline-flex items-center gap-2 rounded-full bg-teal-50 border border-teal-200/80 pl-1.5 pr-3.5 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100/70 transition-colors"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-[11px] font-extrabold text-white uppercase">
                        {(user?.name || 'T').charAt(0)}
                      </span>
                      <span className="max-w-[110px] truncate">{user?.name?.split(' ')[0] || 'Profile'}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                {mobileOpen ? (
                  <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden animate-fade-up border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
            <div className="flex flex-col gap-1">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/destinations" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Destinations
              </NavLink>
              <NavLink to="/packages" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Packages
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                About
              </NavLink>
              <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Contact
              </NavLink>
              {isCustomer && (
                <>
                  <NavLink to="/account/bookings" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    My Bookings
                  </NavLink>
                  <NavLink to="/account/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Profile Settings
                  </NavLink>
                </>
              )}
              {isAdmin && (
                <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                  Admin Console
                </NavLink>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-3 py-2.5 text-xs font-extrabold text-white"
                  >
                    Register
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs font-bold text-rose-700 cursor-pointer"
                >
                  Sign Out ({user?.name})
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Clean Minimal Dark Footer */}
      <footer className="bg-[#0B1120] text-slate-300 mt-16 border-t border-slate-800">
        <div className="h-1 w-full bg-gradient-to-r from-teal-500 via-cyan-400 to-orange-500" />
        <div className="tn-container py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-3.5">
            <BrandLogo variant="light" size="md" showTagline />
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              Fixed-departure tour planning engineered with live seat availability, verified touring fleet, and
              instant digital boarding passes.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-white mb-3.5">
              Quick Directory
            </h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link to="/destinations" className="hover:text-teal-300 transition-colors">
                  Destinations Directory
                </Link>
              </li>
              <li>
                <Link to="/packages" className="hover:text-teal-300 transition-colors">
                  Tour Packages Catalog
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-teal-300 transition-colors">
                  Fleet &amp; Standards
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-teal-300 transition-colors">
                  Support Desk
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-white mb-3.5">
              Operations Notice
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-3">
              Fares displayed in INR (₹). Checkout runs through our built-in demo settlement gateway—zero real card
              charges apply during exploration.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 border border-slate-800 px-3 py-1 text-[11px] font-semibold text-teal-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
              API &amp; Inventory Connected
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800/80 py-5">
          <div className="tn-container flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>© {CURRENT_YEAR} TripNova Tours &amp; Travel Management System. All rights reserved.</p>
            <p>Timezone: Asia/Kolkata (IST)</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
