// Authenticated event discovery dashboard with hero strip, filters, grid, and BookingModal.
import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { BookingModal } from '../components/events/BookingModal';
import { EventCard } from '../components/events/EventCard';
import { EventFilters } from '../components/events/EventFilters';
import { Button, EmptyState, EventCardSkeleton } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useEvents } from '../hooks/useEvents';
import type { EventItem } from '../types/event';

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

  return (
    <div>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-indigo-600/35 via-violet-600/35 to-pink-500/30"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5 text-pink-300" aria-hidden="true" />
              Welcome back{user?.name ? `, ${user.name}` : ''}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="max-w-2xl text-sm text-slate-300 sm:text-base">
              Explore live concerts, conferences, sports fixtures, and theatre shows — reserve seats instantly with real-time availability.
            </p>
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
