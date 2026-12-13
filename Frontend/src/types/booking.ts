// Shared TypeScript types for ticket bookings, snapshots, notifications, and cancellation flows.
import type { EventCategory, EventItem } from './event';

export type BookingStatus = 'confirmed' | 'cancelled';
export type CancellationReason = 'user_cancelled' | 'event_deleted';
export type RefundStatus = 'none' | 'processing';

export interface BookingEventSnapshot {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
}

export interface BookingItem {
  _id: string;
  user: string;
  event: EventItem | string | null;
  eventSnapshot?: BookingEventSnapshot;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  cancellationReason?: CancellationReason;
  refundStatus?: RefundStatus;
  notificationMessage?: string;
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
