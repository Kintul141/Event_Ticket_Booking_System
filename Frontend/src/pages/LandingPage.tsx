// Public landing page in crisp white shades with animated event doodles, custom backdrop URL, and live preview.
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarSearch,
  CheckCircle2,
  MapPin,
  Mic2,
  MonitorPlay,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Theater,
} from 'lucide-react';
import { AtmosphericBackdrop } from '../components/layout/AtmosphericBackdrop';
import { EventDoodles } from '../components/layout/EventDoodles';
import { HERO_BACKGROUND_IMAGE_URL } from '../config/theme';
import { useAuth } from '../context/AuthContext';

const HIGHLIGHTS = [
  {
    title: 'Instant Event Discovery',
    description: 'Search live concerts, conferences, sports, and theatre by venue, date, or INR budget.',
    icon: CalendarSearch,
    color: 'bg-violet-50 text-violet-600 ring-1 ring-violet-100',
  },
  {
    title: 'Real-Time Seat Integrity',
    description: 'Live seat availability bars and atomic booking reservations prevent overselling.',
    icon: Ticket,
    color: 'bg-purple-50 text-purple-600 ring-1 ring-purple-100',
  },
  {
    title: 'Hassle-Free Cancellations',
    description: 'Manage your booking history and cancel eligible upcoming tickets in one click.',
    icon: ShieldCheck,
    color: 'bg-fuchsia-50 text-fuchsia-600 ring-1 ring-fuchsia-100',
  },
];

const CATEGORIES = [
  { label: 'Concerts', icon: Mic2, accent: 'bg-violet-50 text-violet-700 ring-violet-200' },
  { label: 'Conferences', icon: MonitorPlay, accent: 'bg-blue-50 text-blue-700 ring-blue-200' },
  { label: 'Sports', icon: Trophy, accent: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  { label: 'Theatre', icon: Theater, accent: 'bg-rose-50 text-rose-700 ring-rose-200' },
];

export function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const authenticatedTarget = isAdmin ? '/admin' : '/events';

  return (
    <div className="bg-white">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white text-slate-900">
        <AtmosphericBackdrop
          imageUrl={HERO_BACKGROUND_IMAGE_URL}
          variant="white"
          imageOpacityClass="opacity-15"
        />
        <EventDoodles variant="hero" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7 animate-fade-in-up">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-violet-700 ring-1 ring-violet-200/80">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
              Live Events & Instant Tickets
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Discover unforgettable events,{' '}
              <span className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 bg-clip-text text-transparent">
                book seats in seconds.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-600 sm:text-lg">
              Browse upcoming concerts, tech conferences, sports matches, and theatre shows with transparent INR pricing and live seat tracking.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                isAdmin ? (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    Open Admin Dashboard
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/events"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition-all hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      Browse Upcoming Events
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/bookings"
                      className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-50"
                    >
                      My Bookings
                    </Link>
                  </>
                )
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-violet-200 transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    Create Free Account
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-50"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>

            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200/80 pt-6 text-xs sm:text-sm">
              <div>
                <dt className="text-slate-500">Pricing</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">Transparent INR</dd>
              </div>
              <div>
                <dt className="text-slate-500">Seat Locks</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">Zero Overselling</dd>
              </div>
              <div>
                <dt className="text-slate-500">Flexibility</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">1-Click Cancel</dd>
              </div>
            </dl>
          </div>

          <div className="mt-10 lg:col-span-5 lg:mt-0 animate-fade-in-up">
            <div className="rounded-3xl border border-violet-100 bg-white/95 p-6 text-slate-900 shadow-xl shadow-slate-200/70 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-violet-600">
                    Live Pass Preview
                  </span>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                    Indie Rock Concert Night
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Available
                </span>
              </div>

              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-violet-500" aria-hidden="true" />
                    DY Patil Stadium, Mumbai
                  </span>
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700 ring-1 ring-violet-200/70">
                    Concert
                  </span>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-500">Real-time seat capacity</span>
                    <span className="font-semibold text-emerald-700">80 seats left</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full w-4/5 rounded-full bg-emerald-500 transition-all duration-700" />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl bg-violet-50/60 px-4 py-3 border border-violet-100">
                <div>
                  <span className="block text-xs text-slate-500">Ticket Price</span>
                  <span className="text-lg font-bold text-violet-700">₹1,499</span>
                </div>
                <Link
                  to={isAuthenticated ? authenticatedTarget : '/register'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 transition-colors"
                >
                  {isAdmin ? 'Manage Events' : isAuthenticated ? 'Book Now' : 'Join & Book'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-sm">
            <span className="text-sm font-semibold text-slate-700">
              Explore curated categories:
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                return (
                  <Link
                    key={category.label}
                    to={isAuthenticated ? authenticatedTarget : '/login'}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition-transform hover:-translate-y-0.5 ${category.accent}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {category.label}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-md"
                >
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h2>
                  <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
