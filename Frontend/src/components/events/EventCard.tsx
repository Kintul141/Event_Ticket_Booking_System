// Responsive event card with category badge, INR pricing, seat health bar, and booking state.
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { Badge, Button } from '../ui';
import type { EventItem } from '../../types/event';
import {
  formatDateTime,
  formatINR,
  getSeatAvailabilityState,
  isEventPast,
  type SeatHealthLevel,
} from '../../utils/formatters';

export interface EventCardProps {
  event: EventItem;
  initialSeats?: number;
  onBookClick: (event: EventItem) => void;
}

const SEAT_BAR_COLORS: Record<SeatHealthLevel, string> = {
  high: 'bg-emerald-500',
  medium: 'bg-amber-500',
  low: 'bg-rose-500',
};

const CATEGORY_TOP_STRIPE: Record<EventItem['category'], string> = {
  concert: 'bg-violet-500',
  conference: 'bg-blue-500',
  sports: 'bg-emerald-500',
  theatre: 'bg-rose-500',
};

export function EventCard({ event, initialSeats, onBookClick }: EventCardProps) {
  const isSoldOut = event.seatsAvailable === 0;
  const hasStarted = isEventPast(event.dateTime);
  const isBookDisabled = isSoldOut || hasStarted;

  const baselineSeats = initialSeats && initialSeats > 0 ? initialSeats : event.seatsAvailable;
  const { percentage, level } = getSeatAvailabilityState(event.seatsAvailable, baselineSeats);

  const disabledReason = hasStarted
    ? 'This event has already started'
    : isSoldOut
      ? 'This event is sold out'
      : undefined;

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg hover:shadow-violet-100/60">
      <div className={`h-1.5 w-full ${CATEGORY_TOP_STRIPE[event.category]}`} aria-hidden="true" />
      <div className="flex flex-1 flex-col justify-between p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={event.category}>{event.category}</Badge>
            {isSoldOut && <Badge variant="danger">Sold out</Badge>}
            {hasStarted && <Badge variant="neutral">Started</Badge>}
          </div>
          <span className="text-xs font-mono font-medium text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold text-slate-900 line-clamp-2">{event.name}</h2>

        <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Venue</dt>
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Date and Time</dt>
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{formatDateTime(event.dateTime)}</dd>
          </div>
        </dl>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-600">Seat Availability</span>
            <span className={isSoldOut ? 'font-semibold text-rose-600' : 'text-slate-700'}>
              {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} left
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Seat availability"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              data-testid="seat-bar"
              className={`h-full rounded-full transition-all duration-300 ${SEAT_BAR_COLORS[level]}`}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-violet-100/70 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket Price</span>
          <span className="text-lg font-bold text-violet-700">
            {formatINR(event.ticketPrice)}
          </span>
        </div>

        <span title={disabledReason}>
          <Button
            variant="primary"
            size="md"
            disabled={isBookDisabled}
            aria-label={disabledReason ? `Book unavailable: ${disabledReason}` : `Book ${event.name}`}
            onClick={() => onBookClick(event)}
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            Book
          </Button>
        </span>
      </div>
      </div>
    </article>
  );
}
