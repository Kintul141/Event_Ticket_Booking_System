// Public landing page with vibrant hero strip and core platform highlights.
import { Link } from 'react-router-dom';
import { CalendarSearch, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HIGHLIGHTS = [
  {
    title: 'Instant Event Discovery',
    description: 'Search live concerts, conferences, sports, and theatre by venue, date, or INR budget.',
    icon: CalendarSearch,
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    title: 'Real-Time Seat Integrity',
    description: 'Live seat availability bars and atomic booking reservations prevent overselling.',
    icon: Ticket,
    color: 'bg-violet-50 text-violet-600',
  },
  {
    title: 'Hassle-Free Cancellations',
    description: 'Manage your booking history and cancel eligible upcoming tickets in one click.',
    icon: ShieldCheck,
    color: 'bg-pink-50 text-pink-600',
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-indigo-600/30 via-violet-600/30 to-pink-500/30"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-200 ring-1 ring-white/15">
              Live Events & Instant Tickets
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Discover unforgettable events,{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-pink-300 bg-clip-text text-transparent">
                book seats in seconds.
              </span>
            </h1>
            <p className="mt-5 text-lg text-slate-300">
              Browse upcoming concerts, tech conferences, sports matches, and theatre shows with transparent INR pricing and live seat tracking.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {isAuthenticated ? (
                <Link
                  to="/events"
                  className="rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 px-6 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 transition-opacity"
                >
                  Browse Upcoming Events
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 px-6 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 transition-opacity"
                  >
                    Create Free Account
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600">{item.description}</p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
