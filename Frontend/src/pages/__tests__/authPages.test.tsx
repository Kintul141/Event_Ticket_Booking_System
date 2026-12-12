// Integration tests for LoginPage and RegisterPage with React Hook Form, Zod, and MSW.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL, TOKEN_STORAGE_KEY } from '../../api/client';
import { AuthProvider } from '../../context/AuthContext';
import { ToastProvider } from '../../context/ToastContext';
import { server } from '../../test/mocks/server';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );

describe('LoginPage & RegisterPage', () => {
  it('validates login fields with Zod before calling the API', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Please enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('logs in via MSW, shows welcome toast, and redirects to /events', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.type(screen.getByLabelText('Email Address'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Upcoming Events' })).toBeInTheDocument();
    });
    expect(screen.getByText('Welcome back, Alice User!')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('mock-jwt-token');
  });

  it('shows backend 401 message in a toast on failed login', async () => {
    server.use(
      http.post(`${API_BASE_URL}/auth/login`, () =>
        HttpResponse.json({ success: false, message: 'Invalid email or password' }, { status: 401 })
      )
    );

    const user = userEvent.setup();
    renderAt('/login');

    await user.type(screen.getByLabelText('Email Address'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument();
  });

  it('validates registration fields with Zod and handles 409 duplicate email errors', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText('Full Name'), 'A');
    await user.type(screen.getByLabelText('Email Address'), 'bad-email');
    await user.type(screen.getByLabelText('Password'), '123');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 6 characters')).toBeInTheDocument();

    server.use(
      http.post(`${API_BASE_URL}/auth/register`, () =>
        HttpResponse.json(
          { success: false, message: 'An account with this email already exists' },
          { status: 409 }
        )
      )
    );

    await user.clear(screen.getByLabelText('Full Name'));
    await user.type(screen.getByLabelText('Full Name'), 'Alice Johnson');
    await user.clear(screen.getByLabelText('Email Address'));
    await user.type(screen.getByLabelText('Email Address'), 'dup@example.com');
    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(await screen.findByText('An account with this email already exists')).toBeInTheDocument();
  });

  it('registers a new account and redirects to /events', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText('Full Name'), 'Bob Smith');
    await user.type(screen.getByLabelText('Email Address'), 'bob@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Upcoming Events' })).toBeInTheDocument();
    });
    expect(screen.getByText('Welcome to EventPass, Bob Smith!')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('mock-register-token');
  });
});
