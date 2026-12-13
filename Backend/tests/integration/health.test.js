const request = require('supertest');
const app = require('../../app');

describe('API Health & Error Handling Smoke Tests', () => {
  it('GET /api/health returns 200 with ok status', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      status: 'ok',
      message: 'Event Ticket Booking API is running',
    });
  });

  it('returns 404 JSON error for unknown routes', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Route not found: /api/unknown-route',
    });
  });

  it('matches CORS origins cleanly even when CLIENT_URL has a trailing slash or comma-separated list', async () => {
    const previousClientUrl = process.env.CLIENT_URL;
    process.env.CLIENT_URL = 'http://localhost:5173/, https://eventpass-pearl-rho.vercel.app/';

    try {
      const response = await request(app)
        .options('/api/auth/login')
        .set('Origin', 'https://eventpass-pearl-rho.vercel.app')
        .set('Access-Control-Request-Method', 'POST');

      expect(response.status).toBe(204);
      expect(response.headers['access-control-allow-origin']).toBe(
        'https://eventpass-pearl-rho.vercel.app'
      );
    } finally {
      if (previousClientUrl === undefined) {
        delete process.env.CLIENT_URL;
      } else {
        process.env.CLIENT_URL = previousClientUrl;
      }
    }
  });
});
