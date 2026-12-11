process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { authenticate, requireAdmin } = require('../../middleware/authMiddleware');
const errorHandler = require('../../middleware/errorHandler');

const buildTestApp = () => {
  const testApp = express();
  testApp.get('/protected', authenticate, (req, res) => {
    res.status(200).json({ success: true, user: req.user });
  });
  testApp.get('/admin-only', authenticate, requireAdmin, (req, res) => {
    res.status(200).json({ success: true, role: req.user.role });
  });
  testApp.use(errorHandler);
  return testApp;
};

describe('Auth & RBAC Middleware', () => {
  const testApp = buildTestApp();

  it('returns 401 when Authorization header is missing', async () => {
    const res = await request(testApp).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 when token is invalid or malformed', async () => {
    const res = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('allows authenticated user onto protected route and blocks admin-only route with 403', async () => {
    const userToken = jwt.sign(
      { userId: '507f1f77bcf86cd799439011', role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const protectedRes = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${userToken}`);

    expect(protectedRes.status).toBe(200);
    expect(protectedRes.body.user).toMatchObject({
      id: '507f1f77bcf86cd799439011',
      role: 'user',
    });

    const adminRes = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${userToken}`);

    expect(adminRes.status).toBe(403);
    expect(adminRes.body.success).toBe(false);
  });

  it('allows admin role onto admin-only route', async () => {
    const adminToken = jwt.sign(
      { userId: '507f1f77bcf86cd799439012', role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, role: 'admin' });
  });
});
