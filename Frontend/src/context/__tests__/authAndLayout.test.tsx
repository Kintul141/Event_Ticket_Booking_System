// Tests for AuthContext session persistence, Protected/Admin route guards, Navbar, Landing, and 404.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../../api/client';
import { AuthProvider, useAuth } from '../AuthContext';
import { ToastProvider } from '../ToastContext';

function AuthConsumerHarness() {
  const { user, isAuthenticated, isAdmin, login, register, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? 'authenticated' : 'anonymous'}</span>
      <span data-testid="admin-state">{isAdmin ? 'admin' : 'standard'}</span>
      <span data-testid="user-name">{user?.name || 'none'}</span>
      <button type="button" onClick={() => void login({ email: 'admin@example.com', password: 'secret' })}>
        Login Admin
      </button>
      <button
        type="button"
        onClick={() => void register({ name: 'New User', email: 'new@example.com', password: 'secret' })}
      >
        Register User
      </button>
      <button type="button" onClick={logout}>
        Do Logout
      </button>
    </div>
  );
}

const renderRoutesAt = (initialEntry: string) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );

describe('AuthContext, Route Guards & Layout', () => {
  it('persists session on login/register and clears it on logout', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthConsumerHarness />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-state')).toHaveTextContent('anonymous');

    await user.click(screen.getByRole('button', { name: 'Login Admin' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('authenticated');
      expect(screen.getByTestId('admin-state')).toHaveTextContent('admin');
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('mock-jwt-token');

    await user.click(screen.getByRole('button', { name: 'Do Logout' }));
    expect(screen.getByTestId('auth-state')).toHaveTextContent('anonymous');
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Register User' }));
    await waitFor(() => {
      expect(screen.getByTestId('user-name')).toHaveTextContent('New User');
      expect(screen.getByTestId('admin-state')).toHaveTextContent('standard');
    });
  });

  it('redirects unauthenticated users from protected and admin routes to /login', () => {
    renderRoutesAt('/events');
    expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
  });

  it('blocks standard user from /admin and hides Admin nav link, while allowing admin', async () => {
    const user = userEvent.setup();

    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-token');
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ _id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'user' })
    );

    const { unmount } = renderRoutesAt('/admin');
    expect(screen.getByRole('heading', { name: 'Upcoming Events' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument();
    unmount();

    localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-token');
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ _id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'admin' })
    );

    const { unmount: unmountAdmin } = renderRoutesAt('/events');
    expect(screen.getByRole('heading', { name: 'Admin Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Events' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'My Bookings' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
    unmountAdmin();
  });

  it('renders LandingPage and 404 NotFoundPage for unknown routes', () => {
    const { unmount } = renderRoutesAt('/');
    expect(screen.getByRole('heading', { name: /discover unforgettable events/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /indie rock concert night/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create Free Account' })).toBeInTheDocument();
    unmount();

    renderRoutesAt('/non-existent-page');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
