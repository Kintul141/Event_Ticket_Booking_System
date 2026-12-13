// Integration tests for admin event CRUD, RBAC guards, validation, and duplicate eventCode rules.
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

const futureDate = (daysAhead = 7) => new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
const pastDate = (daysAgo = 2) => new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

describe('Events API — Admin CRUD (/api/events)', () => {
  let adminUser;
  let normalUser;
  let adminToken;
  let userToken;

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
    normalUser = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      passwordHash,
      role: 'user',
    });

    adminToken = signToken({ userId: adminUser._id.toString(), role: 'admin' });
    userToken = signToken({ userId: normalUser._id.toString(), role: 'user' });
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  const buildEventPayload = (overrides = {}) => ({
    eventCode: 'EVT-2026-01',
    name: 'Rock Night Live',
    venue: 'City Arena',
    category: 'concert',
    dateTime: futureDate(10),
    ticketPrice: 49.99,
    seatsAvailable: 100,
    ...overrides,
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and normalizes eventCode to uppercase', async () => {
      const payload = buildEventPayload({ eventCode: 'evt-rock-01' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.event).toMatchObject({
        eventCode: 'EVT-ROCK-01',
        name: 'Rock Night Live',
        venue: 'City Arena',
        category: 'concert',
        ticketPrice: 49.99,
        seatsAvailable: 100,
        createdBy: adminUser._id.toString(),
      });
    });

    it('rejects unauthenticated requests with 401 and non-admin users with 403', async () => {
      const payload = buildEventPayload();

      const unauthRes = await request(app).post('/api/events').send(payload);
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);
      expect(userRes.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      await Event.create({
        ...buildEventPayload({ eventCode: 'DUP-101' }),
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ eventCode: 'dup-101' }));

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/eventCode|event code/i);
    });

    it('rejects past dateTime, invalid category, negative price, or non-integer seats with 400', async () => {
      const pastRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ eventCode: 'PAST-01', dateTime: pastDate(1) }));
      expect(pastRes.status).toBe(400);

      const categoryRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ eventCode: 'CAT-01', category: 'festival' }));
      expect(categoryRes.status).toBe(400);

      const priceRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ eventCode: 'PRICE-01', ticketPrice: -10 }));
      expect(priceRes.status).toBe(400);

      const seatsRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildEventPayload({ eventCode: 'SEAT-01', seatsAvailable: 12.5 }));
      expect(seatsRes.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows admin to update an existing event', async () => {
      const created = await Event.create({
        ...buildEventPayload({ eventCode: 'UPD-01' }),
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .put(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Rock Night Finale', ticketPrice: 75 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.event).toMatchObject({
        eventCode: 'UPD-01',
        name: 'Rock Night Finale',
        ticketPrice: 75,
      });
    });

    it('rejects non-admin users with 403 and duplicate eventCode on update with 409', async () => {
      await Event.create({
        ...buildEventPayload({ eventCode: 'CODE-A' }),
        createdBy: adminUser._id,
      });
      const second = await Event.create({
        ...buildEventPayload({ eventCode: 'CODE-B' }),
        createdBy: adminUser._id,
      });

      const userRes = await request(app)
        .put(`/api/events/${second._id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Blocked Update' });
      expect(userRes.status).toBe(403);

      const dupRes = await request(app)
        .put(`/api/events/${second._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'code-a' });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.success).toBe(false);
    });

    it('returns 400 for invalid ObjectId and 404 when event is not found', async () => {
      const badIdRes = await request(app)
        .put('/api/events/not-a-valid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated' });
      expect(badIdRes.status).toBe(400);

      const missingId = new mongoose.Types.ObjectId();
      const notFoundRes = await request(app)
        .put(`/api/events/${missingId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated' });
      expect(notFoundRes.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows admin to delete an event without bookings and blocks non-admin with 403', async () => {
      const created = await Event.create({
        ...buildEventPayload({ eventCode: 'DEL-01' }),
        createdBy: adminUser._id,
      });

      const userRes = await request(app)
        .delete(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.status).toBe(403);

      const res = await request(app)
        .delete(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.affectedBookingsCount).toBe(0);
      expect(await Event.findById(created._id)).toBeNull();
    });

    it('deletes event with confirmed bookings, preserves eventSnapshot, and sets 2-4 day refund notification', async () => {
      const created = await Event.create({
        ...buildEventPayload({
          eventCode: 'DEL-BOOKED',
          name: 'Symphony Gala',
          venue: 'Grand Opera House',
          category: 'concert',
        }),
        createdBy: adminUser._id,
      });

      const confirmedBooking = await Booking.create({
        user: normalUser._id,
        event: created._id,
        tickets: 2,
        unitPrice: 49.99,
        totalPrice: 99.98,
        status: 'confirmed',
      });

      const priorCancelledBooking = await Booking.create({
        user: normalUser._id,
        event: created._id,
        tickets: 1,
        unitPrice: 49.99,
        totalPrice: 49.99,
        status: 'cancelled',
        cancelledAt: new Date(),
      });

      const deleteRes = await request(app)
        .delete(`/api/events/${created._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.success).toBe(true);
      expect(deleteRes.body.affectedBookingsCount).toBe(1);
      expect(deleteRes.body.message).toMatch(/2-4 working days/i);
      expect(await Event.findById(created._id)).toBeNull();

      const updatedConfirmed = await Booking.findById(confirmedBooking._id);
      expect(updatedConfirmed.status).toBe('cancelled');
      expect(updatedConfirmed.cancellationReason).toBe('event_deleted');
      expect(updatedConfirmed.refundStatus).toBe('processing');
      expect(updatedConfirmed.notificationMessage).toMatch(/deleted/i);
      expect(updatedConfirmed.notificationMessage).toMatch(/2-4 working days/i);
      expect(updatedConfirmed.eventSnapshot.name).toBe('Symphony Gala');
      expect(updatedConfirmed.eventSnapshot.eventCode).toBe('DEL-BOOKED');

      const untouchedCancelled = await Booking.findById(priorCancelledBooking._id);
      expect(untouchedCancelled.refundStatus).toBe('none');
      expect(untouchedCancelled.eventSnapshot.name).toBe('Symphony Gala');

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(myBookingsRes.status).toBe(200);
      const returnedConfirmed = myBookingsRes.body.bookings.find(
        (b) => b._id === confirmedBooking._id.toString()
      );
      expect(returnedConfirmed.event).toBeNull();
      expect(returnedConfirmed.eventSnapshot.name).toBe('Symphony Gala');
      expect(returnedConfirmed.notificationMessage).toMatch(/2-4 working days/i);
    });
  });

  describe('GET /api/events', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events');

      expect(res.status).toBe(401);
    });

    it('returns upcoming events sorted ascending by dateTime (including sold-out) and excludes past events', async () => {
      await Event.create([
        {
          ...buildEventPayload({ eventCode: 'PAST-EVT', name: 'Past Show', dateTime: pastDate(2) }),
          createdBy: adminUser._id,
        },
        {
          ...buildEventPayload({ eventCode: 'LATER-EVT', name: 'Later Show', dateTime: futureDate(15), seatsAvailable: 0 }),
          createdBy: adminUser._id,
        },
        {
          ...buildEventPayload({ eventCode: 'SOON-EVT', name: 'Soon Show', dateTime: futureDate(3), seatsAvailable: 25 }),
          createdBy: adminUser._id,
        },
      ]);

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.events.map((evt) => evt.eventCode)).toEqual(['SOON-EVT', 'LATER-EVT']);
    });

    it('honors includePast=true for admin and ignores it for standard user', async () => {
      await Event.create([
        {
          ...buildEventPayload({ eventCode: 'PAST-ADM', dateTime: pastDate(1) }),
          createdBy: adminUser._id,
        },
        {
          ...buildEventPayload({ eventCode: 'FUT-ADM', dateTime: futureDate(5) }),
          createdBy: adminUser._id,
        },
      ]);

      const userRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.status).toBe(200);
      expect(userRes.body.events.map((evt) => evt.eventCode)).toEqual(['FUT-ADM']);

      const adminRes = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.events.map((evt) => evt.eventCode)).toEqual(['PAST-ADM', 'FUT-ADM']);
    });
  });

  describe('GET /api/events/search', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events/search?name=rock');

      expect(res.status).toBe(401);
    });

    it('filters upcoming events by name, venue, category, date range, and price range', async () => {
      const targetDate = '2027-06-15T18:00:00.000Z';
      await Event.create([
        {
          ...buildEventPayload({
            eventCode: 'SRCH-01',
            name: 'Indie Rock Festival',
            venue: 'Sunset Stadium',
            category: 'concert',
            dateTime: targetDate,
            ticketPrice: 150,
          }),
          createdBy: adminUser._id,
        },
        {
          ...buildEventPayload({
            eventCode: 'SRCH-02',
            name: 'Tech Summit',
            venue: 'Grand Hall',
            category: 'conference',
            dateTime: '2027-07-10T10:00:00.000Z',
            ticketPrice: 500,
          }),
          createdBy: adminUser._id,
        },
        {
          ...buildEventPayload({
            eventCode: 'SRCH-PAST',
            name: 'Indie Rock Classic',
            venue: 'Sunset Stadium',
            category: 'concert',
            dateTime: pastDate(3),
            ticketPrice: 120,
          }),
          createdBy: adminUser._id,
        },
      ]);

      const byCombo = await request(app)
        .get('/api/events/search?name=rock&venue=sunset&category=CONCERT&startDate=2027-06-01&endDate=2027-06-15&minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byCombo.status).toBe(200);
      expect(byCombo.body.success).toBe(true);
      expect(byCombo.body.events.map((evt) => evt.eventCode)).toEqual(['SRCH-01']);

      const byFromToAlias = await request(app)
        .get('/api/events/search?from=2027-07-01&to=2027-07-10&minPrice=400')
        .set('Authorization', `Bearer ${userToken}`);

      expect(byFromToAlias.status).toBe(200);
      expect(byFromToAlias.body.events.map((evt) => evt.eventCode)).toEqual(['SRCH-02']);
    });

    it('escapes regex metacharacters in name and venue filters', async () => {
      await Event.create([
        {
          ...buildEventPayload({ eventCode: 'RGX-01', name: 'Rock (Live) *Special*' }),
          createdBy: adminUser._id,
        },
        {
          ...buildEventPayload({ eventCode: 'RGX-02', name: 'Jazz Night' }),
          createdBy: adminUser._id,
        },
      ]);

      const wildcardRes = await request(app)
        .get('/api/events/search?name=.*')
        .set('Authorization', `Bearer ${userToken}`);
      expect(wildcardRes.status).toBe(200);
      expect(wildcardRes.body.events).toHaveLength(0);

      const literalRes = await request(app)
        .get('/api/events/search?name=' + encodeURIComponent('(Live)'))
        .set('Authorization', `Bearer ${userToken}`);
      expect(literalRes.status).toBe(200);
      expect(literalRes.body.events.map((evt) => evt.eventCode)).toEqual(['RGX-01']);
    });

    it('rejects invalid price ranges, date ranges, category, and operator injection with 400', async () => {
      const badPriceRange = await request(app)
        .get('/api/events/search?minPrice=300&maxPrice=100')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badPriceRange.status).toBe(400);

      const negPrice = await request(app)
        .get('/api/events/search?minPrice=-5')
        .set('Authorization', `Bearer ${userToken}`);
      expect(negPrice.status).toBe(400);

      const badDateRange = await request(app)
        .get('/api/events/search?startDate=2027-08-10&endDate=2027-08-01')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDateRange.status).toBe(400);

      const badDate = await request(app)
        .get('/api/events/search?from=not-a-date')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badDate.status).toBe(400);

      const badCategory = await request(app)
        .get('/api/events/search?category=festival')
        .set('Authorization', `Bearer ${userToken}`);
      expect(badCategory.status).toBe(400);

      const injectionRes = await request(app)
        .get('/api/events/search?name[$ne]=foo')
        .set('Authorization', `Bearer ${userToken}`);
      expect(injectionRes.status).toBe(400);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('rejects unauthenticated requests with 401 and non-admin users with 403', async () => {
      const created = await Event.create({
        ...buildEventPayload({ eventCode: 'SEATS-AUTH' }),
        createdBy: adminUser._id,
      });

      const unauthRes = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .send({ seats: 10 });
      expect(unauthRes.status).toBe(401);

      const userRes = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(userRes.status).toBe(403);
    });

    it('allows admin to atomically add seats to an upcoming event', async () => {
      const created = await Event.create({
        ...buildEventPayload({ eventCode: 'SEATS-ADD', seatsAvailable: 50 }),
        createdBy: adminUser._id,
      });

      const res = await request(app)
        .post(`/api/events/${created._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.event.seatsAvailable).toBe(75);

      const updatedInDb = await Event.findById(created._id);
      expect(updatedInDb.seatsAvailable).toBe(75);
    });

    it('rejects invalid ObjectId, missing event, past event, and invalid seat counts without modifying seats', async () => {
      const badIdRes = await request(app)
        .post('/api/events/invalid-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(badIdRes.status).toBe(400);

      const missingId = new mongoose.Types.ObjectId();
      const notFoundRes = await request(app)
        .post(`/api/events/${missingId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(notFoundRes.status).toBe(404);

      const pastEvt = await Event.create({
        ...buildEventPayload({ eventCode: 'SEATS-PAST', dateTime: pastDate(1), seatsAvailable: 20 }),
        createdBy: adminUser._id,
      });
      const pastRes = await request(app)
        .post(`/api/events/${pastEvt._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(pastRes.status).toBe(400);

      const upcomingEvt = await Event.create({
        ...buildEventPayload({ eventCode: 'SEATS-INV', seatsAvailable: 30 }),
        createdBy: adminUser._id,
      });

      for (const invalidSeats of [0, -5, 2.5, '10', null, undefined]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEvt._id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: invalidSeats });
        expect(res.status).toBe(400);
      }

      const unchanged = await Event.findById(upcomingEvt._id);
      expect(unchanged.seatsAvailable).toBe(30);
    });
  });
});
