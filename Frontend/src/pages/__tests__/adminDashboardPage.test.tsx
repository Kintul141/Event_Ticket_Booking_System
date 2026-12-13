// Integration tests for AdminDashboardPage, EventFormModal, AddSeatsModal, and delete ConfirmDialog.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import { server } from '../../test/mocks/server';

const renderAdminRoute = () => {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-jwt-token');
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ _id: 'admin-1', name: 'System Admin', email: 'admin@example.com', role: 'admin' })
  );

  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
};

describe('AdminDashboardPage, EventFormModal & AddSeatsModal', () => {
  it('loads events with includePast=true and validates/creates a new event', async () => {
    let sawIncludePast = false;
    server.use(
      http.get(`${API_BASE_URL}/events`, ({ request }) => {
        sawIncludePast = new URL(request.url).searchParams.get('includePast') === 'true';
        return HttpResponse.json({ success: true, events: [] });
      })
    );

    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findByText('No events created yet')).toBeInTheDocument();
    expect(sawIncludePast).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Create First Event' }));
    const dialog = screen.getByRole('dialog', { name: 'Create New Event' });

    await user.click(within(dialog).getByRole('button', { name: 'Create Event' }));
    expect(
      await within(dialog).findByText('Event code must be at least 2 characters')
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Event Code'), 'evt-new-01');
    await user.type(within(dialog).getByLabelText('Event Name'), 'Jazz Gala');
    await user.type(within(dialog).getByLabelText('Venue'), 'Blue Note Hall');
    await user.selectOptions(within(dialog).getByLabelText('Category'), 'concert');
    fireEvent.change(within(dialog).getByLabelText('Date & Time'), {
      target: { value: '2027-09-20T19:00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Ticket Price (₹)'), {
      target: { value: '1200' },
    });
    fireEvent.change(within(dialog).getByLabelText('Seats Available'), {
      target: { value: '60' },
    });

    await user.click(within(dialog).getByRole('button', { name: 'Create Event' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Event created successfully.')).toBeInTheDocument();
    expect(screen.getAllByText('Jazz Gala').length).toBeGreaterThan(0);
    expect(screen.getAllByText('EVT-NEW-01').length).toBeGreaterThan(0);
  });

  it('edits an existing event and shows 409 error toast if duplicate eventCode returned', async () => {
    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findAllByText('Indie Rock Live')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Edit Indie Rock Live' }));
    const dialog = screen.getByRole('dialog', { name: /edit event/i });

    const nameInput = within(dialog).getByLabelText('Event Name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Indie Rock Finale');

    await user.click(within(dialog).getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Event updated successfully.')).toBeInTheDocument();
    expect(screen.getAllByText('Indie Rock Finale').length).toBeGreaterThan(0);

    server.use(
      http.put(`${API_BASE_URL}/events/:id`, () =>
        HttpResponse.json(
          { success: false, message: 'An event with eventCode "EVT-CONF-02" already exists' },
          { status: 409 }
        )
      )
    );

    await user.click(screen.getByRole('button', { name: 'Edit Indie Rock Finale' }));
    const retryDialog = screen.getByRole('dialog');
    await user.click(within(retryDialog).getByRole('button', { name: 'Save Changes' }));

    expect(
      await screen.findByText('An event with eventCode "EVT-CONF-02" already exists')
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('adds seats via AddSeatsModal, tracks Full House summary, and validates integer >= 1', async () => {
    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findByText('Indie Rock Live')).toBeInTheDocument();
    const summarySection = screen.getByRole('region', { name: 'Event inventory summary' });
    expect(within(summarySection).getAllByText('Full House').length).toBeGreaterThan(0);

    const card = screen.getByText('Indie Rock Live').closest('article')!;
    expect(within(card).getByText('80 seats left')).toBeInTheDocument();

    const fullHouseCard = screen.getByText('React India Summit').closest('article')!;
    expect(within(fullHouseCard).getByText('Full House')).toBeInTheDocument();

    await user.click(within(card).getByRole('button', { name: 'Add Seats' }));

    const dialog = screen.getByRole('dialog', { name: /add seats — indie rock live/i });
    const seatsInput = within(dialog).getByLabelText('Seats to Add');

    fireEvent.change(seatsInput, { target: { value: '0' } });
    await user.click(within(dialog).getByRole('button', { name: 'Add Seats' }));
    expect(await within(dialog).findByText('Must add at least 1 seat')).toBeInTheDocument();

    fireEvent.change(seatsInput, { target: { value: '20' } });
    await user.click(within(dialog).getByRole('button', { name: 'Add Seats' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Added 20 seats to Indie Rock Live.')).toBeInTheDocument();
    expect(within(card).getByText('100 seats left')).toBeInTheDocument();
  });

  it('deletes events with and without bookings and shows refund notification feedback', async () => {
    const user = userEvent.setup();
    renderAdminRoute();

    expect(await screen.findAllByText('React India Summit')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Delete React India Summit' }));
    const confirmDialog = screen.getByRole('dialog', { name: 'Delete Event' });
    await user.click(within(confirmDialog).getByRole('button', { name: 'Delete Event' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Deleted event "React India Summit".')).toBeInTheDocument();
    expect(screen.queryByText('React India Summit')).not.toBeInTheDocument();

    server.use(
      http.delete(`${API_BASE_URL}/events/:id`, () =>
        HttpResponse.json({
          success: true,
          affectedBookingsCount: 2,
          message: 'Event deleted. 2 booking(s) marked for refund within 2-4 working days.',
        })
      )
    );

    await user.click(screen.getByRole('button', { name: 'Delete Indie Rock Live' }));
    const bookedDialog = screen.getByRole('dialog', { name: 'Delete Event' });
    await user.click(within(bookedDialog).getByRole('button', { name: 'Delete Event' }));

    expect(
      await screen.findByText('Event deleted. 2 booking(s) marked for refund within 2-4 working days.')
    ).toBeInTheDocument();
    expect(screen.queryByText('Indie Rock Live')).not.toBeInTheDocument();
  });
});
