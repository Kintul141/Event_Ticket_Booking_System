// Responsive light-frosted navigation bar with strict Admin vs User navigation separation.
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, Menu, Ticket, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/80'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const homePath = isAdmin ? '/admin' : isAuthenticated ? '/events' : '/';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 text-slate-900 backdrop-blur-md shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={homePath}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 shadow-sm">
            <Ticket className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <span>EventPass</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {isAuthenticated ? (
            <>
              {isAdmin ? (
                <NavLink to="/admin" className={navLinkClasses}>
                  <LayoutDashboard className="h-4 w-4 text-violet-600" aria-hidden="true" />
                  Dashboard
                </NavLink>
              ) : (
                <>
                  <NavLink to="/events" className={navLinkClasses}>
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    Events
                  </NavLink>
                  <NavLink to="/bookings" className={navLinkClasses}>
                    <Ticket className="h-4 w-4" aria-hidden="true" />
                    My Bookings
                  </NavLink>
                </>
              )}

              <div className="ml-3 flex items-center gap-3 border-l border-slate-200 pl-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm text-slate-700">
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-purple-600 text-xs font-bold text-white"
                  >
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                  <span className="font-medium">{user?.name}</span>
                  {isAdmin && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">
                      Admin
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors"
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
                className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity"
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
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:hidden"
        >
          {mobileOpen ? (
            <X className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 space-y-2 md:hidden">
          {isAuthenticated ? (
            <>
              {isAdmin ? (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `block ${navLinkClasses({ isActive })}`}
                >
                  Dashboard
                </NavLink>
              ) : (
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
                </>
              )}
              <div className="border-t border-slate-200 pt-2 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">{user?.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700"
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
                className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-4 py-2 text-center text-sm font-semibold text-white"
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
