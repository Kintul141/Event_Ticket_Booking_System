// Default MSW request handlers mirroring backend REST contracts for frontend tests.
import { http, HttpResponse } from 'msw';
import { API_BASE_URL } from '../../api/client';
import type { EventItem } from '../../types/event';
import type { BookingItem } from '../../types/booking';

export const mockEvents: EventItem[] = [
  {
    _id: 'evt-1',
    eventCode: 'EVT-ROCK-01',
    name: 'Indie Rock Live',
    venue: 'DY Patil Stadium',
    category: 'concert',
    dateTime: '2027-06-15T18:00:00.000Z',
    ticketPrice: 1499,
    seatsAvailable: 80,
  },
  {
    _id: 'evt-2',
    eventCode: 'EVT-CONF-02',
    name: 'React India Summit',
    venue: 'Taj Lands End',
    category: 'conference',
    dateTime: '2027-07-10T09:30:00.000Z',
    ticketPrice: 2999,
    seatsAvailable: 0,
  },
];

export const mockBookings: BookingItem[] = [
  {
    _id: 'book-1',
    user: 'user-1',
    event: mockEvents[0],
    tickets: 2,
    unitPrice: 1499,
    totalPrice: 2998,
    status: 'confirmed',
    bookedAt: '2026-12-12T10:00:00.000Z',
  },
];

export const handlers = [
  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string };
    return HttpResponse.json({
      success: true,
      user: {
        _id: 'user-1',
        name: 'Alice User',
        email: body.email,
        role: body.email.includes('admin') ? 'admin' : 'user',
      },
      token: 'mock-jwt-token',
    });
  }),

  http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string };
    return HttpResponse.json(
      {
        success: true,
        user: {
          _id: 'user-2',
          name: body.name,
          email: body.email,
          role: 'user',
        },
        token: 'mock-register-token',
      },
      { status: 201 }
    );
  }),

  http.get(`${API_BASE_URL}/events`, () => {
    return HttpResponse.json({ success: true, events: mockEvents });
  }),

  http.get(`${API_BASE_URL}/events/search`, () => {
    return HttpResponse.json({ success: true, events: [mockEvents[0]] });
  }),

  http.post(`${API_BASE_URL}/events`, async ({ request }) => {
    const body = (await request.json()) as Omit<EventItem, '_id'>;
    return HttpResponse.json(
      {
        success: true,
        event: {
          _id: 'evt-created',
          ...body,
        },
      },
      { status: 201 }
    );
  }),

  http.put(`${API_BASE_URL}/events/:id`, async ({ params, request }) => {
    const body = (await request.json()) as Partial<EventItem>;
    const existing = mockEvents.find((e) => e._id === params.id) ?? mockEvents[0];
    return HttpResponse.json({
      success: true,
      event: {
        ...existing,
        ...body,
      },
    });
  }),

  http.delete(`${API_BASE_URL}/events/:id`, () => {
    return HttpResponse.json({
      success: true,
      affectedBookingsCount: 0,
      message: 'Event deleted successfully',
    });
  }),

  http.post(`${API_BASE_URL}/events/:id/add-seats`, async ({ params, request }) => {
    const body = (await request.json()) as { seats: number };
    const existing = mockEvents.find((e) => e._id === params.id) ?? mockEvents[0];
    return HttpResponse.json({
      success: true,
      event: {
        ...existing,
        seatsAvailable: existing.seatsAvailable + body.seats,
      },
    });
  }),

  http.post(`${API_BASE_URL}/events/:id/book`, async ({ params, request }) => {
    const body = (await request.json()) as { tickets: number };
    const event = mockEvents.find((e) => e._id === params.id) ?? mockEvents[0];
    return HttpResponse.json(
      {
        success: true,
        booking: {
          _id: 'book-new',
          user: 'user-1',
          event: event._id,
          tickets: body.tickets,
          unitPrice: event.ticketPrice,
          totalPrice: event.ticketPrice * body.tickets,
          status: 'confirmed',
          bookedAt: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  }),

  http.get(`${API_BASE_URL}/bookings/me`, () => {
    return HttpResponse.json({ success: true, bookings: mockBookings });
  }),

  http.post(`${API_BASE_URL}/bookings/:id/cancel`, ({ params }) => {
    return HttpResponse.json({
      success: true,
      booking: {
        ...mockBookings[0],
        _id: String(params.id),
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
      },
    });
  }),
];
