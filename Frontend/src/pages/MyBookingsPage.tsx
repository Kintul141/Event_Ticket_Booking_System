// Authenticated user bookings page with eligible-only cancellation and ConfirmDialog.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { BookingCard } from '../components/bookings/BookingCard';
import { Button, ConfirmDialog, EmptyState, Skeleton } from '../components/ui';
import { useBookings } from '../hooks/useBookings';
import type { BookingItem } from '../types/booking';

export function MyBookingsPage() {
  const { bookings, isLoading, error, cancellingId, refetch, cancelBooking } = useBookings();
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);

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
    <div>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-indigo-600/35 via-violet-600/35 to-pink-500/30"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">My Bookings</h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">
            Review your ticket confirmations, price snapshots, and manage upcoming cancellations.
          </p>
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
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
              >
                Browse Events
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onRequestCancel={setBookingToCancel}
              />
            ))}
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
