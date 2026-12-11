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
});
