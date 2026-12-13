// Integration tests for MyBookingsPage, BookingCard eligibility rules, and ConfirmDialog cancellation.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import { server } from '../../test/mocks/server';
import type { BookingItem } from '../../types/booking';

const renderBookingsRoute = () => {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt-token');
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ _id: 'user-1', name: 'Alice', email: 'alice@example.com', role: 'user' })
  );

  return render(
    <MemoryRouter initialEntries={['/bookings']}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
};

describe('MyBookingsPage & BookingCard', () => {
  it('shows Cancel button only for confirmed upcoming bookings and hides it for cancelled or started events', async () => {
    const bookingsFixture: BookingItem[] = [
      {
        _id: 'b-upcoming',
        user: 'user-1',
        event: {
          _id: 'e-1',
          eventCode: 'EVT-UP',
          name: 'Upcoming Concert',
          venue: 'Arena',
          category: 'concert',
          dateTime: '2027-08-01T18:00:00.000Z',
          ticketPrice: 1000,
          seatsAvailable: 40,
        },
        tickets: 2,
        unitPrice: 1000,
        totalPrice: 2000,
        status: 'confirmed',
        bookedAt: '2026-12-12T10:00:00.000Z',
      },
      {
        _id: 'b-cancelled',
        user: 'user-1',
        event: {
          _id: 'e-2',
          eventCode: 'EVT-CAN',
          name: 'Cancelled Show',
          venue: 'Club',
          category: 'theatre',
          dateTime: '2027-09-01T18:00:00.000Z',
          ticketPrice: 500,
          seatsAvailable: 20,
        },
        tickets: 1,
        unitPrice: 500,
        totalPrice: 500,
        status: 'cancelled',
        bookedAt: '2026-12-11T10:00:00.000Z',
        cancelledAt: '2026-12-11T12:00:00.000Z',
      },
      {
        _id: 'b-past',
        user: 'user-1',
        event: {
          _id: 'e-3',
          eventCode: 'EVT-PAST',
          name: 'Past Match',
          venue: 'Stadium',
          category: 'sports',
          dateTime: '2020-05-01T18:00:00.000Z',
          ticketPrice: 750,
          seatsAvailable: 10,
        },
        tickets: 1,
        unitPrice: 750,
        totalPrice: 750,
        status: 'confirmed',
        bookedAt: '2020-04-01T10:00:00.000Z',
      },
    ];

    server.use(
      http.get(`${API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json({ success: true, bookings: bookingsFixture })
      )
    );

    renderBookingsRoute();

    expect(await screen.findByText('Upcoming Concert')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Show')).toBeInTheDocument();
    expect(screen.getByText('Past Match')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel Booking' });
    expect(cancelButtons).toHaveLength(1);

    const upcomingCard = screen.getByText('Upcoming Concert').closest('article')!;
    expect(within(upcomingCard).getByRole('button', { name: 'Cancel Booking' })).toBeEnabled();
    expect(within(upcomingCard).getByText(/2,000/)).toBeInTheDocument();

    const pastCard = screen.getByText('Past Match').closest('article')!;
    expect(within(pastCard).getByText('Event started — non-cancellable')).toBeInTheDocument();

    const user = userEvent.setup();
    const tabGroup = screen.getByRole('group', { name: 'Filter bookings by status' });
    await user.click(within(tabGroup).getByRole('button', { name: /Cancelled/i }));
    expect(screen.getByText('Cancelled Show')).toBeInTheDocument();
    expect(screen.queryByText('Upcoming Concert')).not.toBeInTheDocument();

    await user.click(within(tabGroup).getByRole('button', { name: /All/i }));
    expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
  });

  it('cancels an eligible booking after ConfirmDialog confirmation and updates UI', async () => {
    const user = userEvent.setup();
    renderBookingsRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel Booking' }));

    const dialog = screen.getByRole('dialog', { name: 'Cancel Booking' });
    expect(within(dialog).getByText(/2 tickets for Indie Rock Live/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Yes, Cancel Booking' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Booking cancelled and seats restored.')).toBeInTheDocument();
    expect(screen.getByText('Indie Rock Live')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel Booking' })).not.toBeInTheDocument();
  });

  it('shows backend error toast if cancellation fails', async () => {
    server.use(
      http.post(`${API_BASE_URL}/bookings/:id/cancel`, () =>
        HttpResponse.json(
          { success: false, message: 'Cannot cancel a booking after the event has started' },
          { status: 400 }
        )
      )
    );

    const user = userEvent.setup();
    renderBookingsRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel Booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, Cancel Booking' }));

    expect(
      await screen.findByText('Cannot cancel a booking after the event has started')
    ).toBeInTheDocument();
  });

  it('renders EmptyState with Browse Events link when user has no bookings', async () => {
    server.use(
      http.get(`${API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json({ success: true, bookings: [] })
      )
    );

    renderBookingsRoute();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse Events' })).toHaveAttribute('href', '/events');
  });

  it('displays deleted event details from eventSnapshot and shows 2-4 working day refund notification', async () => {
    const deletedEventBooking: BookingItem = {
      _id: 'b-deleted-evt',
      user: 'user-1',
      event: null,
      eventSnapshot: {
        eventCode: 'DEL-CON',
        name: 'Midnight Symphony',
        venue: 'City Opera Hall',
        category: 'concert',
        dateTime: '2027-10-12T19:00:00.000Z',
      },
      tickets: 2,
      unitPrice: 1200,
      totalPrice: 2400,
      status: 'cancelled',
      cancellationReason: 'event_deleted',
      refundStatus: 'processing',
      notificationMessage:
        'Event "Midnight Symphony" has been deleted by the admin. Your refund is in process within 2-4 working days.',
      bookedAt: '2026-12-10T10:00:00.000Z',
      cancelledAt: '2026-12-13T10:00:00.000Z',
    };

    server.use(
      http.get(`${API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json({ success: true, bookings: [deletedEventBooking] })
      )
    );

    renderBookingsRoute();

    expect(await screen.findByText('Midnight Symphony')).toBeInTheDocument();
    expect(screen.getByText('DEL-CON')).toBeInTheDocument();
    expect(screen.getByText('City Opera Hall')).toBeInTheDocument();
    expect(screen.getByText('Event Deleted')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Event "Midnight Symphony" has been deleted by the admin. Your refund is in process within 2-4 working days.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/2-4 working days/i);
    expect(screen.queryByRole('button', { name: 'Cancel Booking' })).not.toBeInTheDocument();
  });
});
