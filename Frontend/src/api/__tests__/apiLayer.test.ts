// Tests for Axios JWT interceptor, API client modules, and backend error extraction.
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { authApi } from '../authApi';
import { API_BASE_URL, TOKEN_STORAGE_KEY } from '../client';
import { eventsApi } from '../eventsApi';
import { server } from '../../test/mocks/server';
import { getApiErrorMessage } from '../../types/api';

describe('API layer and Axios client', () => {
  it('attaches Bearer token from localStorage on protected requests', async () => {
    let capturedAuthHeader: string | null = null;

    server.use(
      http.get(`${API_BASE_URL}/events`, ({ request }) => {
        capturedAuthHeader = request.headers.get('authorization');
        return HttpResponse.json({ success: true, events: [] });
      })
    );

    localStorage.setItem(TOKEN_STORAGE_KEY, 'secret-jwt-123');
    await eventsApi.listEvents();

    expect(capturedAuthHeader).toBe('Bearer secret-jwt-123');
  });

  it('omits blank query params when calling searchEvents', async () => {
    let capturedUrl = '';

    server.use(
      http.get(`${API_BASE_URL}/events/search`, ({ request }) => {
        capturedUrl = request.url;
        return HttpResponse.json({ success: true, events: [] });
      })
    );

    await eventsApi.searchEvents({
      name: '  rock  ',
      venue: '',
      category: 'concert',
      minPrice: '',
    });

    const parsed = new URL(capturedUrl);
    expect(parsed.searchParams.get('name')).toBe('rock');
    expect(parsed.searchParams.get('category')).toBe('concert');
    expect(parsed.searchParams.has('venue')).toBe(false);
    expect(parsed.searchParams.has('minPrice')).toBe(false);
  });

  it('extracts backend error messages cleanly from Axios errors', async () => {
    server.use(
      http.post(`${API_BASE_URL}/auth/login`, () => {
        return HttpResponse.json(
          { success: false, message: 'Invalid email or password' },
          { status: 401 }
        );
      })
    );

    try {
      await authApi.login({ email: 'user@example.com', password: 'wrong' });
      throw new Error('Expected login to reject');
    } catch (error) {
      expect(getApiErrorMessage(error)).toBe('Invalid email or password');
    }
  });
});
