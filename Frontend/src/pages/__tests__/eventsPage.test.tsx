// Integration tests for EventsPage, EventCard states, search filters, and BookingModal.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { EventCard } from '../../components/events/EventCard';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import { server } from '../../test/mocks/server';
import type { EventItem } from '../../types/event';

const renderEventsRoute = () => {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt-token');
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ _id: 'user-1', name: 'Alice', email: 'alice@example.com', role: 'user' })
  );

  return render(
    <MemoryRouter initialEntries={['/events']}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
};

describe('EventsPage, EventCard & BookingModal', () => {
  it('renders upcoming events with INR prices, category colors, and Sold out / Started disabled Book states', async () => {
    const sampleEvents: EventItem[] = [
      {
        _id: 'evt-live',
        eventCode: 'EVT-01',
        name: 'Indie Rock Live',
        venue: 'DY Patil Stadium',
        category: 'concert',
        dateTime: '2027-06-15T18:00:00.000Z',
        ticketPrice: 1499,
        seatsAvailable: 80,
      },
      {
        _id: 'evt-soldout',
        eventCode: 'EVT-02',
        name: 'Sold Out Conf',
        venue: 'Grand Hall',
        category: 'conference',
        dateTime: '2027-07-10T09:30:00.000Z',
        ticketPrice: 2999,
        seatsAvailable: 0,
      },
      {
        _id: 'evt-started',
        eventCode: 'EVT-03',
        name: 'Past Derby',
        venue: 'National Arena',
        category: 'sports',
        dateTime: '2020-01-01T10:00:00.000Z',
        ticketPrice: 799,
        seatsAvailable: 15,
      },
    ];

    server.use(
      http.get(`${API_BASE_URL}/events`, () =>
        HttpResponse.json({ success: true, events: sampleEvents })
      )
    );

    renderEventsRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    expect(screen.getByText(/1,499/)).toBeInTheDocument();
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.getByText('Started')).toBeInTheDocument();

    const liveCard = screen.getByText('Indie Rock Live').closest('article')!;
    expect(within(liveCard).getByRole('button', { name: /book indie rock live/i })).toBeEnabled();

    const soldOutCard = screen.getByText('Sold Out Conf').closest('article')!;
    const soldOutBtn = within(soldOutCard).getByRole('button', { name: /book unavailable/i });
    expect(soldOutBtn).toBeDisabled();
    expect(soldOutBtn.parentElement).toHaveAttribute('title', 'This event is sold out');

    const startedCard = screen.getByText('Past Derby').closest('article')!;
    const startedBtn = within(startedCard).getByRole('button', { name: /book unavailable/i });
    expect(startedBtn).toBeDisabled();
    expect(startedBtn.parentElement).toHaveAttribute('title', 'This event has already started');
  });

  it('colors seat availability bar green (>50%), amber (20-50%), and red (<20%)', () => {
    const baseEvent: EventItem = {
      _id: 'evt-bar',
      eventCode: 'BAR-1',
      name: 'Bar Check',
      venue: 'Hall',
      category: 'theatre',
      dateTime: '2027-08-01T18:00:00.000Z',
      ticketPrice: 500,
      seatsAvailable: 80,
    };

    const { rerender } = render(
      <EventCard event={baseEvent} initialSeats={100} onBookClick={() => {}} />
    );
    expect(screen.getByTestId('seat-bar')).toHaveClass('bg-emerald-500');

    rerender(
      <EventCard event={{ ...baseEvent, seatsAvailable: 35 }} initialSeats={100} onBookClick={() => {}} />
    );
    expect(screen.getByTestId('seat-bar')).toHaveClass('bg-amber-500');

    rerender(
      <EventCard event={{ ...baseEvent, seatsAvailable: 10 }} initialSeats={100} onBookClick={() => {}} />
    );
    expect(screen.getByTestId('seat-bar')).toHaveClass('bg-rose-500');
  });

  it('triggers /api/events/search when filter values change', async () => {
    const user = userEvent.setup();
    renderEventsRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    expect(screen.getByText('React India Summit')).toBeInTheDocument();

    const quickFilterGroup = screen.getByRole('group', { name: 'Quick category filter' });
    await user.click(within(quickFilterGroup).getByRole('button', { name: 'Concerts' }));
    await waitFor(() => {
      expect(screen.queryByText('React India Summit')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Indie Rock Live')).toBeInTheDocument();

    await user.click(within(quickFilterGroup).getByRole('button', { name: 'All' }));
    expect(await screen.findByText('React India Summit')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search Event'), 'Rock');

    await waitFor(() => {
      expect(screen.queryByText('React India Summit')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Indie Rock Live')).toBeInTheDocument();
  });

  it('handles BookingModal stepper, validation, live total, and updates seats on success', async () => {
    const user = userEvent.setup();
    renderEventsRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    const liveCard = screen.getByText('Indie Rock Live').closest('article')!;
    await user.click(within(liveCard).getByRole('button', { name: /book indie rock live/i }));

    const dialog = screen.getByRole('dialog', { name: /book tickets — indie rock live/i });
    expect(within(dialog).getByTestId('booking-live-total')).toHaveTextContent(/1,499/);

    await user.click(within(dialog).getByRole('button', { name: 'Increase tickets' }));
    expect(within(dialog).getByTestId('booking-live-total')).toHaveTextContent(/2,998/);

    const countInput = within(dialog).getByLabelText('Number of Tickets');
    fireEvent.change(countInput, { target: { value: '0' } });
    expect(within(dialog).getByText('You must book at least 1 ticket')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Confirm Booking' })).toBeDisabled();

    fireEvent.change(countInput, { target: { value: '1.5' } });
    expect(within(dialog).getByText('Ticket count must be a whole number')).toBeInTheDocument();

    fireEvent.change(countInput, { target: { value: '3' } });
    expect(within(dialog).getByTestId('booking-live-total')).toHaveTextContent(/4,497/);

    await user.click(within(dialog).getByRole('button', { name: 'Confirm Booking' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Booked 3 tickets for Indie Rock Live!')).toBeInTheDocument();
    expect(within(liveCard).getByText('77 seats left')).toBeInTheDocument();
  });

  it('keeps BookingModal open and shows backend error toast when booking fails', async () => {
    server.use(
      http.post(`${API_BASE_URL}/events/:id/book`, () =>
        HttpResponse.json(
          { success: false, message: 'Insufficient available seats' },
          { status: 409 }
        )
      )
    );

    const user = userEvent.setup();
    renderEventsRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    const liveCard = screen.getByText('Indie Rock Live').closest('article')!;
    await user.click(within(liveCard).getByRole('button', { name: /book indie rock live/i }));

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm Booking' }));

    expect(await screen.findByText('Insufficient available seats')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
