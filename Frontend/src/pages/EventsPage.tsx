// Authenticated event discovery dashboard with violet color palette, white-shade cards, and BookingModal.
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Sparkles, Ticket } from 'lucide-react';
import { BookingModal } from '../components/events/BookingModal';
import { EventCard } from '../components/events/EventCard';
import { EventFilters } from '../components/events/EventFilters';
import { AtmosphericBackdrop } from '../components/layout/AtmosphericBackdrop';
import { EventDoodles } from '../components/layout/EventDoodles';
import { Button, EmptyState, EventCardSkeleton } from '../components/ui';
import { HERO_BACKGROUND_IMAGE_URL } from '../config/theme';
import { useAuth } from '../context/AuthContext';
import { useEvents } from '../hooks/useEvents';
import { EVENT_CATEGORIES, type EventCategory, type EventItem } from '../types/event';

const CATEGORY_CHIP_LABEL: Record<EventCategory, string> = {
  concert: 'Concerts',
  conference: 'Conferences',
  sports: 'Sports',
  theatre: 'Theatre',
};

export function EventsPage() {
  const { user } = useAuth();
  const {
    events,
    initialSeatsMap,
    filters,
    setFilters,
    resetFilters,
    activeFilterCount,
    isLoading,
    error,
    refetch,
    updateEventSeats,
  } = useEvents();

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const handleQuickCategory = (category: EventCategory | '') => {
    setFilters({ ...filters, category });
  };

  return (
    <div className="bg-violet-50/25 min-h-full">
      <section className="relative overflow-hidden border-b border-violet-100 bg-white text-slate-900">
        <AtmosphericBackdrop
          imageUrl={HERO_BACKGROUND_IMAGE_URL}
          variant="violet"
          imageOpacityClass="opacity-12"
        />
        <EventDoodles variant="subtle" />

        <div className="relative mx-auto flex max-w-7xl flex-col gap-5 px-4 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 animate-fade-in-up">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-violet-100/90 px-3 py-1 text-xs font-semibold text-violet-800 ring-1 ring-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />
              Welcome back{user?.name ? `, ${user.name}` : ''}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Upcoming{' '}
              <span className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 bg-clip-text text-transparent">
                Events
              </span>
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 sm:text-base">
              Explore live concerts, conferences, sports fixtures, and theatre shows — reserve seats instantly with real-time availability.
            </p>
          </div>

          <div className="flex items-center gap-3 animate-fade-in-up">
            {!isLoading && !error && (
              <div className="rounded-xl border border-violet-200/80 bg-white/90 px-4 py-2 text-xs shadow-sm backdrop-blur-sm">
                <span className="block text-slate-500">Showing</span>
                <span className="text-base font-bold text-violet-700">
                  {events.length} {events.length === 1 ? 'event' : 'events'}
                </span>
              </div>
            )}
            <Link
              to="/bookings"
              className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 shadow-sm hover:bg-violet-50 transition-colors"
            >
              <Ticket className="h-4 w-4 text-violet-600" aria-hidden="true" />
              My Bookings
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-12 lg:gap-7">
          <div className="lg:col-span-3">
            <EventFilters
              filters={filters}
              activeFilterCount={activeFilterCount}
              onChange={setFilters}
              onReset={resetFilters}
            />
          </div>

          <div className="lg:col-span-9">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-white px-4 py-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick category filter">
                <button
                  type="button"
                  onClick={() => handleQuickCategory('')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    !filters.category
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm'
                      : 'bg-violet-50/80 text-violet-700 hover:bg-violet-100'
                  }`}
                >
                  All
                </button>
                {EVENT_CATEGORIES.map((category) => {
                  const active = filters.category === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleQuickCategory(category)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-sm'
                          : 'bg-violet-50/80 text-violet-700 hover:bg-violet-100'
                      }`}
                    >
                      {CATEGORY_CHIP_LABEL[category]}
                    </button>
                  );
                })}
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-700"
                >
                  Reset filters ({activeFilterCount})
                </button>
              )}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <EventCardSkeleton key={idx} />
                ))}
              </div>
            ) : error ? (
              <EmptyState
                title="Unable to load events"
                description={error}
                action={
                  <Button variant="primary" onClick={() => void refetch()}>
                    Try Again
                  </Button>
                }
              />
            ) : events.length === 0 ? (
              <EmptyState
                title="No matching events found"
                description={
                  activeFilterCount > 0
                    ? 'Try clearing or broadening your search filters to see more upcoming events.'
                    : 'There are no upcoming events scheduled right now.'
                }
                action={
                  activeFilterCount > 0 ? (
                    <Button variant="secondary" onClick={resetFilters}>
                      Clear Filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event._id}
                    event={event}
                    initialSeats={initialSeatsMap[event._id]}
                    onBookClick={setSelectedEvent}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={updateEventSeats}
      />
    </div>
  );
}
