// Responsive dark navy navigation bar with role-aware links and mobile menu toggle.
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-white/15 text-white'
      : 'text-slate-300 hover:bg-white/10 hover:text-white'
  }`;

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/90 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? '/events' : '/'}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500 shadow-sm ring-1 ring-white/20">
            <Ticket className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span>EventPass</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {isAuthenticated ? (
            <>
              <NavLink to="/events" className={navLinkClasses}>
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Events
              </NavLink>
              <NavLink to="/bookings" className={navLinkClasses}>
                <Ticket className="h-4 w-4" aria-hidden="true" />
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClasses}>
                  <ShieldCheck className="h-4 w-4 text-pink-400" aria-hidden="true" />
                  Admin
                </NavLink>
              )}
              <div className="ml-3 flex items-center gap-3 border-l border-white/15 pl-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-sm text-slate-200">
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-bold text-white"
                  >
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                  <span>{user?.name}</span>
                  {isAdmin && (
                    <span className="rounded-full bg-indigo-500/25 px-2 py-0.5 text-xs font-semibold text-indigo-200">
                      Admin
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink to="/login" className={navLinkClasses}>
                Sign In
              </NavLink>
              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 px-4 py-2 text-sm font-semibold text-white shadow-sm ring-1 ring-white/15 hover:opacity-95 transition-opacity"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white md:hidden"
        >
          {mobileOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-navy-800 px-4 py-3 space-y-2 md:hidden">
          {isAuthenticated ? (
            <>
              <NavLink
                to="/events"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `block ${navLinkClasses({ isActive })}`}
              >
                Events
              </NavLink>
              <NavLink
                to="/bookings"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `block ${navLinkClasses({ isActive })}`}
              >
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `block ${navLinkClasses({ isActive })}`}
                >
                  Admin
                </NavLink>
              )}
              <div className="border-t border-slate-700 pt-2 flex items-center justify-between">
                <span className="text-sm text-slate-300">{user?.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium text-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <NavLink
                to="/login"
                onClick={() => setMobileOpen(false)}
                className={navLinkClasses}
              >
                Sign In
              </NavLink>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 px-4 py-2 text-center text-sm font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
