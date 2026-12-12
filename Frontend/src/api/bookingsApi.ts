// Booking history and cancellation API calls.
import { apiClient } from './client';
import type { BookingItem, BookingResponse, BookingsListResponse } from '../types/booking';

export const bookingsApi = {
  async getMyBookings(): Promise<BookingItem[]> {
    const { data } = await apiClient.get<BookingsListResponse>('/bookings/me');
    return data.bookings;
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingResponse>(`/bookings/${bookingId}/cancel`);
    return data.booking;
  },
};
