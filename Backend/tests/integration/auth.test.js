process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../../app');
const User = require('../../models/User');
const { connectTestDB, clearTestDB, disconnectTestDB } = require('../helpers/testDb');

describe('Auth API (/api/auth)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes the password, enforces role "user", and returns a JWT', async () => {
      const payload = {
        name: 'Alice Johnson',
        email: 'Alice@Example.com',
        password: 'password123',
      };

      const res = await request(app).post('/api/auth/register').send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();

      const savedUser = await User.findOne({ email: 'alice@example.com' }).select('+passwordHash');
      expect(savedUser).not.toBeNull();
      expect(savedUser.passwordHash).not.toBe('password123');
      const passwordMatches = await bcrypt.compare('password123', savedUser.passwordHash);
      expect(passwordMatches).toBe(true);
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await User.create({
        name: 'Existing User',
        email: 'dup@example.com',
        passwordHash: await bcrypt.hash('password123', 10),
        role: 'user',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another User',
        email: 'DUP@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/email/i);
    });

    it('blocks public registration from assigning admin role with 403 Forbidden', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Hacker',
        email: 'hacker@example.com',
        password: 'password123',
        role: 'admin',
      });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);

      const userInDb = await User.findOne({ email: 'hacker@example.com' });
      expect(userInDb).toBeNull();
    });

    it('rejects missing or invalid registration fields with 400 Bad Request', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'invalid-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await User.create({
        name: 'Bob Smith',
        email: 'bob@example.com',
        passwordHash: await bcrypt.hash('secret123', 10),
        role: 'user',
      });
    });

    it('logs in with valid credentials and returns JWT and safe user info', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'BOB@example.com',
        password: 'secret123',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'secret123',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
