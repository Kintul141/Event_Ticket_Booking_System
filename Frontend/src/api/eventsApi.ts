// Event discovery, search, admin management, and ticket booking API calls.
import { apiClient } from './client';
import type {
  CreateEventPayload,
  EventItem,
  EventResponse,
  EventSearchParams,
  EventsListResponse,
  UpdateEventPayload,
} from '../types/event';
import type { BookTicketsPayload, BookingItem, BookingResponse } from '../types/booking';

const buildCleanQueryParams = (params: EventSearchParams): Record<string, string | number | boolean> => {
  const query: Record<string, string | number | boolean> = {};

  if (params.name?.trim()) query.name = params.name.trim();
  if (params.venue?.trim()) query.venue = params.venue.trim();
  if (params.category) query.category = params.category;
  if (params.startDate) query.startDate = params.startDate;
  if (params.endDate) query.endDate = params.endDate;
  if (params.minPrice !== undefined && params.minPrice !== '') query.minPrice = params.minPrice;
  if (params.maxPrice !== undefined && params.maxPrice !== '') query.maxPrice = params.maxPrice;
  if (params.includePast) query.includePast = true;

  return query;
};

export const eventsApi = {
  async listEvents(includePast = false): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventsListResponse>('/events', {
      params: includePast ? { includePast: true } : undefined,
    });
    return data.events;
  },

  async searchEvents(params: EventSearchParams): Promise<EventItem[]> {
    const { data } = await apiClient.get<EventsListResponse>('/events/search', {
      params: buildCleanQueryParams(params),
    });
    return data.events;
  },

  async createEvent(payload: CreateEventPayload): Promise<EventItem> {
    const { data } = await apiClient.post<EventResponse>('/events', payload);
    return data.event;
  },

  async updateEvent(eventId: string, payload: UpdateEventPayload): Promise<EventItem> {
    const { data } = await apiClient.put<EventResponse>(`/events/${eventId}`, payload);
    return data.event;
  },

  async deleteEvent(
    eventId: string
  ): Promise<{ message: string; affectedBookingsCount?: number }> {
    const { data } = await apiClient.delete<{
      success: boolean;
      message: string;
      affectedBookingsCount?: number;
    }>(`/events/${eventId}`);
    return {
      message: data.message,
      affectedBookingsCount: data.affectedBookingsCount,
    };
  },

  async addSeats(eventId: string, seats: number): Promise<EventItem> {
    const { data } = await apiClient.post<EventResponse>(`/events/${eventId}/add-seats`, { seats });
    return data.event;
  },

  async bookTickets(eventId: string, payload: BookTicketsPayload): Promise<BookingItem> {
    const { data } = await apiClient.post<BookingResponse>(`/events/${eventId}/book`, payload);
    return data.booking;
  },
};
