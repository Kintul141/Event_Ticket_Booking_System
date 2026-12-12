// Booking history card displaying price snapshot, status, and eligible-only Cancel button.
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { Badge, Button } from '../ui';
import type { BookingItem } from '../../types/booking';
import type { EventItem } from '../../types/event';
import { formatDateTime, formatINR, isEventPast } from '../../utils/formatters';

export interface BookingCardProps {
  booking: BookingItem;
  onRequestCancel: (booking: BookingItem) => void;
}

const getPopulatedEvent = (eventRef: BookingItem['event']): EventItem | null => {
  if (eventRef && typeof eventRef === 'object') {
    return eventRef;
  }
  return null;
};

export function BookingCard({ booking, onRequestCancel }: BookingCardProps) {
  const event = getPopulatedEvent(booking.event);
  const hasStarted = event ? isEventPast(event.dateTime) : false;
  const isConfirmed = booking.status === 'confirmed';
  const canCancel = isConfirmed && !hasStarted;

  return (
    <article
      className={`flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 border-l-4 bg-white p-5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md sm:flex-row sm:items-center ${
        isConfirmed ? 'border-l-emerald-500' : 'border-l-slate-300'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isConfirmed ? 'success' : 'danger'}>{booking.status}</Badge>
          {event && <Badge variant={event.category}>{event.category}</Badge>}
          {event && (
            <span className="text-xs font-mono font-medium text-slate-400">
              {event.eventCode}
            </span>
          )}
        </div>

        <h2 className="text-lg font-bold text-slate-900">
          {event ? event.name : 'Event details unavailable'}
        </h2>

        <dl className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
          {event && (
            <>
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Venue</dt>
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <dd>{event.venue}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Event Date</dt>
                <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <dd>{formatDateTime(event.dateTime)}</dd>
              </div>
            </>
          )}
          <div className="flex items-center gap-1.5">
            <dt className="sr-only">Tickets</dt>
            <Ticket className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <dd>
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} ×{' '}
              {formatINR(booking.unitPrice)}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-slate-500">
          Booked on {formatDateTime(booking.bookedAt)}
          {booking.cancelledAt && ` • Cancelled on ${formatDateTime(booking.cancelledAt)}`}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="sm:text-right">
          <span className="block text-xs text-slate-500">Total Paid</span>
          <span className="text-xl font-bold text-slate-900">
            {formatINR(booking.totalPrice)}
          </span>
        </div>

        {canCancel ? (
          <Button
            variant="danger"
            size="sm"
            onClick={() => onRequestCancel(booking)}
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Cancel Booking
          </Button>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            {isConfirmed ? 'Event started — non-cancellable' : 'Cancelled'}
          </span>
        )}
      </div>
    </article>
  );
}
