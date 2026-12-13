// Authenticated user bookings page in crisp white shades with status filters and ConfirmDialog.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CalendarDays, Ticket } from 'lucide-react';
import { BookingCard } from '../components/bookings/BookingCard';
import { AtmosphericBackdrop } from '../components/layout/AtmosphericBackdrop';
import { EventDoodles } from '../components/layout/EventDoodles';
import { Button, ConfirmDialog, EmptyState, Skeleton } from '../components/ui';
import { HERO_BACKGROUND_IMAGE_URL } from '../config/theme';
import { useBookings } from '../hooks/useBookings';
import type { BookingItem } from '../types/booking';

type StatusTab = 'all' | 'confirmed' | 'cancelled';

export function MyBookingsPage() {
  const { bookings, isLoading, error, cancellingId, refetch, cancelBooking } = useBookings();
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusTab>('all');

  const counts = useMemo(
    () => ({
      all: bookings.length,
      confirmed: bookings.filter((b) => b.status === 'confirmed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    }),
    [bookings]
  );

  const refundAlertsCount = useMemo(
    () =>
      bookings.filter(
        (b) => b.cancellationReason === 'event_deleted' || b.refundStatus === 'processing'
      ).length,
    [bookings]
  );

  const visibleBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    return bookings.filter((booking) => booking.status === statusFilter);
  }, [bookings, statusFilter]);

  const selectedEventName =
    bookingToCancel?.event && typeof bookingToCancel.event === 'object'
      ? bookingToCancel.event.name
      : 'this event';

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    const succeeded = await cancelBooking(bookingToCancel._id);
    if (succeeded) {
      setBookingToCancel(null);
    }
  };

  return (
    <div className="bg-slate-50/70 min-h-full">
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white text-slate-900">
        <AtmosphericBackdrop
          imageUrl={HERO_BACKGROUND_IMAGE_URL}
          variant="white"
          imageOpacityClass="opacity-10"
        />
        <EventDoodles variant="subtle" />

        <div className="relative mx-auto flex max-w-5xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
          <div className="animate-fade-in-up">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              My Bookings
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Review your ticket confirmations, price snapshots, and manage upcoming cancellations.
            </p>
          </div>

          <Link
            to="/events"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition-colors"
          >
            <CalendarDays className="h-4 w-4 text-violet-600" aria-hidden="true" />
            Discover Events
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                data-testid="booking-skeleton"
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <Skeleton className="h-5 w-32 rounded-full" />
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Unable to load bookings"
            description={error}
            action={
              <Button variant="primary" onClick={() => void refetch()}>
                Try Again
              </Button>
            }
          />
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            description="You haven't booked any tickets yet. Discover upcoming events and reserve your spot!"
            icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
            action={
              <Link
                to="/events"
                className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition-colors"
              >
                Browse Events
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            {refundAlertsCount > 0 && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-sm text-amber-900 shadow-sm"
              >
                <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Event Cancellation &amp; Refund Update ({refundAlertsCount}{' '}
                    {refundAlertsCount === 1 ? 'booking' : 'bookings'})
                  </p>
                  <p className="mt-0.5 text-xs text-amber-800">
                    One or more booked events were deleted by the admin. Your refund is in process and will be credited within 2-4 working days.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter bookings by status">
                {(['all', 'confirmed', 'cancelled'] as const).map((tab) => {
                  const active = statusFilter === tab;
                  const label = tab.charAt(0).toUpperCase() + tab.slice(1);
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStatusFilter(tab)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                          active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        {counts[tab]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleBookings.length === 0 ? (
              <EmptyState
                title={`No ${statusFilter} bookings`}
                description="Switch to All bookings to view your complete ticket history."
                action={
                  <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                    Show All Bookings
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {visibleBookings.map((booking) => (
                  <BookingCard
                    key={booking._id}
                    booking={booking}
                    onRequestCancel={setBookingToCancel}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        onClose={() => setBookingToCancel(null)}
        onConfirm={() => void handleConfirmCancel()}
        title="Cancel Booking"
        message={
          bookingToCancel
            ? `Are you sure you want to cancel your ${bookingToCancel.tickets} ${
                bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'
              } for ${selectedEventName}? Your seats will be released immediately.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        variant="danger"
        isLoading={Boolean(bookingToCancel && cancellingId === bookingToCancel._id)}
      />
    </div>
  );
}
