// Hook managing user booking history loading and atomic booking cancellation state.
import { useCallback, useEffect, useState } from 'react';
import { bookingsApi } from '../api/bookingsApi';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../types/api';
import type { BookingItem } from '../types/booking';

export function useBookings() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const toast = useToast();

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await bookingsApi.getMyBookings();
      setBookings(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your bookings'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  const cancelBooking = useCallback(
    async (bookingId: string): Promise<boolean> => {
      setCancellingId(bookingId);
      try {
        const updated = await bookingsApi.cancelBooking(bookingId);
        setBookings((prev) =>
          prev.map((item) =>
            item._id === bookingId
              ? {
                  ...item,
                  status: updated.status,
                  cancelledAt: updated.cancelledAt || new Date().toISOString(),
                }
              : item
          )
        );
        toast.success('Booking cancelled and seats restored.');
        return true;
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Unable to cancel booking'));
        return false;
      } finally {
        setCancellingId(null);
      }
    },
    [toast]
  );

  return {
    bookings,
    isLoading,
    error,
    cancellingId,
    refetch: fetchBookings,
    cancelBooking,
  };
}
