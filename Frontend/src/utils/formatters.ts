// Formatting and seat-status helpers shared across event cards, modals, and booking views.
const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatINR = (amount: number): string => {
  if (!Number.isFinite(amount)) return inrFormatter.format(0);
  return inrFormatter.format(amount);
};

export const formatDateTime = (isoDate: string): string => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Invalid date';
  return dateTimeFormatter.format(parsed);
};

export const isEventPast = (isoDate: string, now: number = Date.now()): boolean => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() <= now;
};

export type SeatHealthLevel = 'high' | 'medium' | 'low';

export const getSeatAvailabilityState = (
  currentSeats: number,
  initialSeats: number
): { percentage: number; level: SeatHealthLevel } => {
  if (currentSeats <= 0 || initialSeats <= 0) {
    return { percentage: 0, level: 'low' };
  }

  const ratio = Math.min(1, Math.max(0, currentSeats / initialSeats));
  const percentage = Math.round(ratio * 100);

  if (percentage > 50) {
    return { percentage, level: 'high' };
  }
  if (percentage >= 20) {
    return { percentage, level: 'medium' };
  }
  return { percentage, level: 'low' };
};
