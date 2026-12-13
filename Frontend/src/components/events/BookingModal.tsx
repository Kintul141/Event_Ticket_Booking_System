// Ticket booking modal with stepper controls, live INR total, validation, and error persistence.
import { useEffect, useState } from 'react';
import { Calendar, MapPin, Minus, Plus } from 'lucide-react';
import { eventsApi } from '../../api/eventsApi';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../types/api';
import type { EventItem } from '../../types/event';
import { formatDateTime, formatINR } from '../../utils/formatters';
import { Button, Modal } from '../ui';

export interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (eventId: string, remainingSeats: number) => void;
}

export function BookingModal({ event, onClose, onBooked }: BookingModalProps) {
  const [ticketInput, setTicketInput] = useState('1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (event) {
      setTicketInput('1');
      setValidationError(null);
      setIsSubmitting(false);
    }
  }, [event]);

  if (!event) return null;

  const numericValue = Number(ticketInput);
  const isWholeValidNumber =
    ticketInput.trim() !== '' &&
    Number.isInteger(numericValue) &&
    numericValue >= 1 &&
    numericValue <= event.seatsAvailable;

  const validateCount = (rawValue: string): string | null => {
    if (rawValue.trim() === '') {
      return 'Please enter the number of tickets';
    }
    const parsed = Number(rawValue);
    if (!Number.isInteger(parsed)) {
      return 'Ticket count must be a whole number';
    }
    if (parsed < 1) {
      return 'You must book at least 1 ticket';
    }
    if (parsed > event.seatsAvailable) {
      return `Only ${event.seatsAvailable} seats are available`;
    }
    return null;
  };

  const handleInputChange = (rawValue: string) => {
    setTicketInput(rawValue);
    setValidationError(validateCount(rawValue));
  };

  const handleStep = (delta: number) => {
    const current = Number.isInteger(numericValue) ? numericValue : 1;
    const next = Math.min(event.seatsAvailable, Math.max(1, current + delta));
    const nextStr = String(next);
    setTicketInput(nextStr);
    setValidationError(validateCount(nextStr));
  };

  const handleConfirm = async () => {
    const errorMsg = validateCount(ticketInput);
    if (errorMsg) {
      setValidationError(errorMsg);
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await eventsApi.bookTickets(event._id, { tickets: numericValue });
      onBooked(event._id, event.seatsAvailable - booking.tickets);
      toast.success(
        `Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}!`
      );
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to complete booking'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const liveTotal = isWholeValidNumber ? numericValue * event.ticketPrice : 0;

  return (
    <Modal isOpen={Boolean(event)} onClose={onClose} title={`Book Tickets — ${event.name}`}>
      <div className="space-y-5">
        <div className="rounded-xl bg-violet-50/50 p-4 text-sm text-slate-700 space-y-1.5 border border-violet-100">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-violet-500" aria-hidden="true" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-violet-500" aria-hidden="true" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <p className="pt-1 text-xs font-medium text-slate-500">
            {formatINR(event.ticketPrice)} per ticket • {event.seatsAvailable} seats available
          </p>
        </div>

        <div>
          <label
            htmlFor="booking-ticket-count"
            className="block text-sm font-medium text-slate-700"
          >
            Number of Tickets
          </label>
          <div className="mt-2 flex items-center gap-3">
            <Button
              variant="secondary"
              size="md"
              aria-label="Decrease tickets"
              disabled={isSubmitting || (isWholeValidNumber && numericValue <= 1)}
              onClick={() => handleStep(-1)}
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </Button>

            <input
              id="booking-ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={ticketInput}
              disabled={isSubmitting}
              onChange={(e) => handleInputChange(e.target.value)}
              aria-invalid={validationError ? true : undefined}
              className={`w-24 rounded-xl border px-3 py-2 text-center text-base font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                validationError ? 'border-rose-500' : 'border-slate-300'
              }`}
            />

            <Button
              variant="secondary"
              size="md"
              aria-label="Increase tickets"
              disabled={isSubmitting || (isWholeValidNumber && numericValue >= event.seatsAvailable)}
              onClick={() => handleStep(1)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          {validationError && (
            <p role="alert" className="mt-2 text-xs font-medium text-rose-600">
              {validationError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between rounded-xl bg-violet-50/80 px-4 py-3 border border-violet-200/80">
          <span className="text-sm font-medium text-slate-700">Total Amount</span>
          <span data-testid="booking-live-total" className="text-xl font-bold text-violet-700">
            {formatINR(liveTotal)}
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            isLoading={isSubmitting}
            disabled={isSubmitting || Boolean(validationError)}
            onClick={() => void handleConfirm()}
          >
            Confirm Booking
          </Button>
        </div>
      </div>
    </Modal>
  );
}
