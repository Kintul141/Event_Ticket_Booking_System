# 02 — Requirement Ambiguities & Open Questions

Before writing tests or implementation code, the following ambiguities and edge cases were identified in the requirements. Each item requires an explicit engineering decision (proposed resolutions are documented in [03-assumptions.md](file:///c:/Users/inspi/OneDrive/Desktop/Event-Ticket-Booking/docs/03-assumptions.md)).

---

## AMB-01: Database Concurrency, Transaction Strategy, and Isolated Test DB
- **Ambiguity:** Multi-document ACID transactions in MongoDB (`mongoose.startSession()` + `withTransaction()`) require a MongoDB **replica set**. MongoDB Atlas clusters provide a replica set, whereas a local standalone `mongod` instance does not support multi-document transactions without extra configuration. Meanwhile, atomic conditional single-document updates (`Event.findOneAndUpdate` with `availableSeats: { $gte: quantity }`) work on *any* MongoDB topology and prevent overselling, with a compensating rollback if the subsequent booking write fails.
- **Questions:**
  1. Should we use atomic conditional updates + compensating rollback as the baseline consistency mechanism, or strictly require MongoDB multi-document transactions?
  2. Which isolated test database should integration tests use (`mongodb-memory-server` vs a dedicated Atlas test URI)?

## AMB-02: Deleting an Event With Existing Bookings (`DELETE /api/events/:id`)
- **Ambiguity:** The requirements state Admins can delete events, and users can view their booking history (`My Bookings`), but do not specify what happens if an Admin deletes an event that already has `Confirmed` (or `Cancelled`) bookings.
- **Options:**
  - *Option A:* Reject deletion (`409 Conflict`) if the event has active `Confirmed` bookings.
  - *Option B:* Allow deletion and preserve booking history by storing snapshot details (`eventCode`, `name`, `venue`, `category`, `dateTime`) on the booking without notifying affected ticket holders.
  - *Option C (Adopted):* Allow Admins to delete an event even when `Confirmed` bookings exist, preserve `eventSnapshot` on every booking so users can still view the event details in `My Bookings`, automatically transition affected `Confirmed` bookings to `cancelled`, and attach a persistent user notification stating the event was deleted and their refund is in process within **2–4 working days**.

## AMB-03: Scope of `GET /api/events` and `GET /api/events/search`
- **Ambiguity:** Requirements state users view "upcoming events" and Admins manage events. It is unclear whether:
  1. `GET /api/events` strictly filters `eventDateTime > now` for all roles, or returns all events for Admins (so Admins can also view/manage past events in the Admin Dashboard).
  2. `GET /api/events/search` searches only upcoming events by default or includes past events when `startDate` is in the past.

## AMB-04: Role String Casing (`User` vs `Admin`)
- **Ambiguity:** Requirements capitalize role names (`User`, `Admin`) in prose. API/database implementations commonly use either lowercase (`'user'`, `'admin'`) or Title Case (`'User'`, `'Admin'`).
- **Impact:** Tests, JWT payloads, Mongoose enums, and frontend role checks must agree on one canonical representation.

## AMB-05: Event Category Values
- **Ambiguity:** The requirements list example categories (`concerts`, `conferences`, `sports`, `theatre`). It is unclear whether `category` should be restricted to a strict enum or accept any non-empty string (normalized for filtering).

## AMB-06: Ticket Price Precision & Free Events
- **Ambiguity:** Requirements do not specify whether `ticketPrice` can be `0` (free events) or must be strictly positive (`> 0`), nor how decimal currency precision (e.g., `49.99 * 3`) should be rounded.

## AMB-07: Past Event Boundaries & Event Updates (`PUT /api/events/:id`)
- **Ambiguity:**
  1. Can an Admin create an event with an `eventDateTime` in the past, or update an event's date to the past?
  2. Can an Admin modify `availableSeats` directly via `PUT /api/events/:id`, or should seat capacity additions go exclusively through `POST /api/events/:id/add-seats` (or allow updating `availableSeats >= 0` in `PUT`)?
  3. Should an event whose `eventDateTime === now` (exact start minute/second) be treated as already started (`eventDateTime <= now`)?

## AMB-08: Seat Addition Validation (`POST /api/events/:id/add-seats`)
- **Ambiguity:**
  1. Request payload field name (`seats` vs `seatsToAdd` vs `quantity`).
  2. Whether `seats` must be a positive integer ($\ge 1$) and whether seats can be added to an event that has already started.

## AMB-09: Registration Fields, Password Rules, and Initial Admin Creation
- **Ambiguity:**
  1. Exact required registration fields (`name`, `email`, `password`, or `username`?).
  2. Minimum password strength/length requirements.
  3. JWT token expiration duration.
  4. Since public registration must disallow `Admin` creation, how the first `Admin` account is created (seed script vs environment variables) and what happens if a caller passes `role: "Admin"` in `POST /api/auth/register` (silently ignore and force `User`, or reject with `403`/`400`?).

## AMB-10: Search Query Parameters, Matching Semantics & Sorting
- **Ambiguity:**
  1. Exact query parameter names on `GET /api/events/search`.
  2. Whether `name` and `venue` filters perform case-insensitive partial substring matching (`RegExp`) and whether `category` is case-insensitive exact matching.
  3. Default sort order of event listings and booking history.

## AMB-11: Cancellation Authorization & Error Status Codes
- **Ambiguity:**
  1. Should an Admin trying to cancel *another* user's booking be rejected with `403 Forbidden` (because the spec specifies "Booking owner only")?
  2. Exact HTTP status codes for booking/cancellation rejections (`400 Bad Request` vs `409 Conflict` for sold-out or already-cancelled bookings).
