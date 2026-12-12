// Shared TypeScript types for ticket bookings and cancellation flows.
import type { EventItem } from './event';

export type BookingStatus = 'confirmed' | 'cancelled';

export interface BookingItem {
  _id: string;
  user: string;
  event: EventItem | string | null;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string;
}

export interface BookTicketsPayload {
  tickets: number;
}

export interface BookingResponse {
  success: boolean;
  booking: BookingItem;
}

export interface BookingsListResponse {
  success: boolean;
  bookings: BookingItem[];
}
