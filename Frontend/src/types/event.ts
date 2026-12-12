// Shared TypeScript types for events, categories, search filters, and admin mutations.
export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface EventItem {
  _id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  includePast?: boolean;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface EventsListResponse {
  success: boolean;
  events: EventItem[];
}

export interface EventResponse {
  success: boolean;
  event: EventItem;
}
