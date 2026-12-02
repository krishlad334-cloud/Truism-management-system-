import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/useAuth';

const ADMIN_GROUPS = [
  {
    label: 'Overview',
    items: [
      {
        to: '/admin',
        label: 'Dashboard',
        end: true,
        icon: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
      },
    ],
  },
  {
    label: 'Catalog & Fleet',
    items: [
      {
        to: '/admin/destinations',
        label: 'Destinations',
        icon: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z',
      },
      {
        to: '/admin/vehicles',
        label: 'Fleet Vehicles',
        icon: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-8l-2.08-5.99zM6.5 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm11 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM5 11l1.5-4.5h11L19 11H5z',
      },
      {
        to: '/admin/packages',
        label: 'Tour Packages',
        icon: 'M20 6h-3V4c0-1.11-.89-2-2-2H9c-1.11 0-2 .89-2 2v2H4c-1.11 0-2 .89-2 2v11c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5 0H9V4h6v2z',
      },
    ],
  },
  {
    label: 'Operations & CRM',
    items: [
      {
        to: '/admin/bookings',
        label: 'Bookings',
        icon: 'M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z',
      },
      {
        to: '/admin/customers',
        label: 'Customers',
        icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z',
      },
      {
        to: '/admin/requests',
        label: 'Requests Queue',
        icon: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z',
      },
    ],
  },
];

function getRouteMeta(pathname) {
  if (pathname === '/admin') return 'Operations Overview';
  if (pathname.startsWith('/admin/destinations')) return 'Destinations Catalog';
  if (pathname.startsWith('/admin/vehicles')) return 'Tour Fleet Directory';
  if (pathname.startsWith('/admin/packages/new')) return 'Create Tour Package';
  if (pathname.includes('/edit')) return 'Edit Package & Departures';
  if (pathname.startsWith('/admin/packages')) return 'Tour Packages';
  if (pathname.startsWith('/admin/bookings/')) return 'Booking Manifest Inspection';
  if (pathname.startsWith('/admin/bookings')) return 'Customer Bookings';
  if (pathname.startsWith('/admin/customers/')) return 'Customer Profile & History';
  if (pathname.startsWith('/admin/customers')) return 'Customer Directory';
  if (pathname.startsWith('/admin/requests')) return 'Cancellation & Reschedule Queue';
  return 'Operations Workspace';
}

function SidebarContent({ user, onNavigate, onLogout }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
      isActive
        ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-xs'
        : 'text-slate-400 hover:bg-slate-800/70 hover:text-white border border-transparent'
    }`;

  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1 flex items-center justify-between">
          <Link to="/admin" onClick={onNavigate}>
            <BrandLogo variant="light" size="sm" showTagline />
          </Link>
          <span className="rounded-md bg-teal-500/15 border border-teal-500/30 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-300">
            TMS
          </span>
        </div>

        <nav className="space-y-5">
          {ADMIN_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={linkClass}
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0 opacity-90">
                      <path d={item.icon} />
                    </svg>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-800 space-y-2.5">
        <div className="rounded-2xl bg-slate-800/60 border border-slate-700/60 p-3 flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 text-xs font-extrabold text-white uppercase">
            {(user?.name || 'A').charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user?.name || 'Administrator'}</p>
            <p className="text-[11px] text-teal-300 truncate">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/"
            onClick={onNavigate}
            className="text-center rounded-xl border border-slate-700 bg-slate-800/50 px-2.5 py-2 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            Public Site
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-2.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const pageTitle = getRouteMeta(location.pathname);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F1F5F9] text-slate-900 overflow-x-clip">
      {/* Desktop Midnight SaaS Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 bg-[#0B1120] border-r border-slate-800 sticky top-0 h-screen overflow-y-auto">
        <SidebarContent user={user} onNavigate={() => {}} onLogout={handleLogout} />
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 bg-[#0B1120] border-r border-slate-800 h-full overflow-y-auto shadow-2xl">
            <SidebarContent user={user} onNavigate={() => setSidebarOpen(false)} onLogout={handleLogout} />
          </div>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setSidebarOpen(false)}
            className="flex-1 bg-slate-950/60 backdrop-blur-xs cursor-pointer"
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-lg border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="hidden sm:inline-block rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                Admin Console
              </span>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 font-display truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Live Operations
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 xl:px-10 max-w-[1720px] w-full mx-auto space-y-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
