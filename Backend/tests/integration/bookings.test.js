// Integration tests for atomic ticket booking, concurrency protection, booking history, and cancellation.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const request = require('supertest');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const app = require('../../app');
const User = require('../../models/User');
const { Event } = require('../../models/Event');
const Booking = require('../../models/Booking');
const { signToken } = require('../../utils/jwt');
const { connectTestDB, clearTestDB, disconnectTestDB } = require('../helpers/testDb');

const futureDate = (daysAhead = 7) => new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
const pastDate = (daysAgo = 2) => new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

describe('Bookings & Cancellation API', () => {
  let adminUser;
  let userOne;
  let userTwo;
  let adminToken;
  let userOneToken;
  let userTwoToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    const passwordHash = await bcrypt.hash('password123', 10);
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash,
      role: 'admin',
    });
    userOne = await User.create({
      name: 'User One',
      email: 'user1@example.com',
      passwordHash,
      role: 'user',
    });
    userTwo = await User.create({
      name: 'User Two',
      email: 'user2@example.com',
      passwordHash,
      role: 'user',
    });

    adminToken = signToken({ userId: adminUser._id.toString(), role: 'admin' });
    userOneToken = signToken({ userId: userOne._id.toString(), role: 'user' });
    userTwoToken = signToken({ userId: userTwo._id.toString(), role: 'user' });
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  const createSampleEvent = (overrides = {}) =>
    Event.create({
      eventCode: 'BOOK-EVT-01',
      name: 'Symphony Gala',
      venue: 'Royal Hall',
      category: 'concert',
      dateTime: futureDate(10),
      ticketPrice: 49.99,
      seatsAvailable: 10,
      createdBy: adminUser._id,
      ...overrides,
    });

  describe('POST /api/events/:id/book', () => {
    it('rejects unauthenticated requests with 401, invalid ID with 400, and missing event with 404', async () => {
      const event = await createSampleEvent();

      const unauthRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .send({ tickets: 1 });
      expect(unauthRes.status).toBe(401);

      const badIdRes = await request(app)
        .post('/api/events/not-an-id/book')
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });
      expect(badIdRes.status).toBe(400);

      const missingId = new mongoose.Types.ObjectId();
      const notFoundRes = await request(app)
        .post(`/api/events/${missingId}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });
      expect(notFoundRes.status).toBe(404);
    });

    it('rejects invalid ticket counts (0, -1, 2.5, string, missing) with 400 without changing seats', async () => {
      const event = await createSampleEvent({ seatsAvailable: 8 });

      for (const invalidTickets of [0, -1, 2.5, 'abc', null, undefined]) {
        const res = await request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: invalidTickets });
        expect(res.status).toBe(400);
      }

      const unchanged = await Event.findById(event._id);
      expect(unchanged.seatsAvailable).toBe(8);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('rejects booking for past events with 400 and insufficient seats with 409 without changing seats', async () => {
      const pastEvent = await createSampleEvent({
        eventCode: 'PAST-BOOK',
        dateTime: pastDate(1),
        seatsAvailable: 5,
      });

      const pastRes = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(400);

      const limitedEvent = await createSampleEvent({
        eventCode: 'LOW-SEATS',
        seatsAvailable: 2,
      });

      const overRes = await request(app)
        .post(`/api/events/${limitedEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });
      expect(overRes.status).toBe(409);

      const unchanged = await Event.findById(limitedEvent._id);
      expect(unchanged.seatsAvailable).toBe(2);
    });

    it('books tickets, deducts seats, and preserves price snapshot even if event price changes later', async () => {
      const event = await createSampleEvent({
        eventCode: 'PRICE-SNAP',
        ticketPrice: 19.99,
        seatsAvailable: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.success).toBe(true);
      expect(bookRes.body.booking).toMatchObject({
        user: userOne._id.toString(),
        event: event._id.toString(),
        tickets: 3,
        unitPrice: 19.99,
        totalPrice: 59.97,
        status: 'confirmed',
      });

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.seatsAvailable).toBe(7);

      await request(app)
        .put(`/api/events/${event._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 99.99 })
        .expect(200);

      const persistedBooking = await Booking.findById(bookRes.body.booking._id);
      expect(persistedBooking.unitPrice).toBe(19.99);
      expect(persistedBooking.totalPrice).toBe(59.97);
      expect(persistedBooking.eventSnapshot.eventCode).toBe('PRICE-SNAP');
    });

    it('prevents overselling under concurrent booking requests for the same seats', async () => {
      const event = await createSampleEvent({
        eventCode: 'CONC-BOOK',
        seatsAvailable: 4,
      });

      const [resOne, resTwo] = await Promise.all([
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${userTwoToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [resOne.status, resTwo.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const finalEvent = await Event.findById(event._id);
      expect(finalEvent.seatsAvailable).toBe(1);
      expect(await Booking.countDocuments({ event: event._id, status: 'confirmed' })).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('returns only the authenticated user bookings sorted newest first with populated event details', async () => {
      const evtA = await createSampleEvent({ eventCode: 'MY-A', name: 'First Event' });
      const evtB = await createSampleEvent({ eventCode: 'MY-B', name: 'Second Event' });

      await Booking.create({
        user: userOne._id,
        event: evtA._id,
        tickets: 1,
        unitPrice: 49.99,
        totalPrice: 49.99,
        status: 'confirmed',
        bookedAt: new Date(Date.now() - 60000),
      });
      await Booking.create({
        user: userOne._id,
        event: evtB._id,
        tickets: 2,
        unitPrice: 49.99,
        totalPrice: 99.98,
        status: 'confirmed',
        bookedAt: new Date(),
      });
      await Booking.create({
        user: userTwo._id,
        event: evtA._id,
        tickets: 1,
        unitPrice: 49.99,
        totalPrice: 49.99,
        status: 'confirmed',
      });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.bookings).toHaveLength(2);
      expect(res.body.bookings[0].event.eventCode).toBe('MY-B');
      expect(res.body.bookings[1].event.eventCode).toBe('MY-A');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('rejects unauthenticated requests with 401, invalid ID with 400, and missing booking with 404', async () => {
      const fakeId = new mongoose.Types.ObjectId();

      const unauthRes = await request(app).post(`/api/bookings/${fakeId}/cancel`);
      expect(unauthRes.status).toBe(401);

      const badIdRes = await request(app)
        .post('/api/bookings/bad-id/cancel')
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(badIdRes.status).toBe(400);

      const notFoundRes = await request(app)
        .post(`/api/bookings/${fakeId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(notFoundRes.status).toBe(404);
    });

    it('rejects cancellation by non-owner (including admin) with 403 Forbidden', async () => {
      const event = await createSampleEvent({ eventCode: 'OWN-CHK', seatsAvailable: 8 });
      const booking = await Booking.create({
        user: userOne._id,
        event: event._id,
        tickets: 2,
        unitPrice: 49.99,
        totalPrice: 99.98,
        status: 'confirmed',
      });

      const otherUserRes = await request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);
      expect(otherUserRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(403);

      const unchangedBooking = await Booking.findById(booking._id);
      expect(unchangedBooking.status).toBe('confirmed');
      const unchangedEvent = await Event.findById(event._id);
      expect(unchangedEvent.seatsAvailable).toBe(8);
    });

    it('rejects cancellation after the event has started with 400 without restoring seats', async () => {
      const startedEvent = await createSampleEvent({
        eventCode: 'STARTED-EVT',
        dateTime: pastDate(1),
        seatsAvailable: 5,
      });
      const booking = await Booking.create({
        user: userOne._id,
        event: startedEvent._id,
        tickets: 2,
        unitPrice: 49.99,
        totalPrice: 99.98,
        status: 'confirmed',
      });

      const res = await request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(400);
      expect((await Booking.findById(booking._id)).status).toBe('confirmed');
      expect((await Event.findById(startedEvent._id)).seatsAvailable).toBe(5);
    });

    it('cancels confirmed booking, restores seats atomically, and blocks double cancellation', async () => {
      const event = await createSampleEvent({ eventCode: 'CANCEL-OK', seatsAvailable: 6 });
      const booking = await Booking.create({
        user: userOne._id,
        event: event._id,
        tickets: 3,
        unitPrice: 49.99,
        totalPrice: 149.97,
        status: 'confirmed',
      });

      const [firstRes, secondRes] = await Promise.all([
        request(app)
          .post(`/api/bookings/${booking._id}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
        request(app)
          .post(`/api/bookings/${booking._id}/cancel`)
          .set('Authorization', `Bearer ${userOneToken}`),
      ]);

      const statuses = [firstRes.status, secondRes.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 409]);

      const updatedBooking = await Booking.findById(booking._id);
      expect(updatedBooking.status).toBe('cancelled');
      expect(updatedBooking.cancelledAt).toBeInstanceOf(Date);

      const updatedEvent = await Event.findById(event._id);
      expect(updatedEvent.seatsAvailable).toBe(9);
    });
  });
});
