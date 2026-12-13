# 03 — Engineering Assumptions (Proposed for Review)

Each assumption below directly resolves the corresponding item in [02-ambiguities.md](file:///c:/Users/inspi/OneDrive/Desktop/Event-Ticket-Booking/docs/02-ambiguities.md). All items are **Proposed** until reviewed and approved before Phase 2/3 implementation.

---

## ASM-01: Concurrency, Transaction Strategy & Isolated Test Database
- **Resolves:** `AMB-01`
- **Assumption:**
  1. **Primary Concurrency Guarantee:** Both booking creation and cancellation use **atomic conditional updates** (`Event.findOneAndUpdate` with `_id` and `availableSeats: { $gte: quantity }` and `eventDateTime: { $gt: now }` for booking; `Booking.findOneAndUpdate` with `{ _id, user, status: 'Confirmed' }` for cancellation) combined with **compensating rollback** if a subsequent step fails.
  2. **MongoDB Transactions:** Where a replica-set MongoDB connection is active (MongoDB Atlas in dev/prod), operations can additionally execute inside a Mongoose session transaction (`session.withTransaction`), while automatically remaining safe on non-replica-set MongoDB instances. *(Detailed in [07-booking-rules.md](file:///c:/Users/inspi/OneDrive/Desktop/Event-Ticket-Booking/docs/07-booking-rules.md).)*
  3. **Isolated Test Database:** Integration tests will use an isolated test database configured via `MONGODB_URI_TEST` (or `mongodb-memory-server` / dedicated Atlas test database), never sharing the development or production database name. Tests wipe collections between test cases.
- **Status:** Proposed — Pending Review

## ASM-02: Deleting Events With Bookings & Refund Notification
- **Resolves:** `AMB-02`
- **Assumption:**
  - Admins can delete any existing event via `DELETE /api/events/:id`, even if `confirmed` bookings exist.
  - Every `Booking` stores `eventSnapshot` (`eventCode`, `name`, `venue`, `category`, `dateTime`) at booking time (and backfilled on event deletion) so users can still view the deleted event's details in **My Bookings** (`GET /api/bookings/me`).
  - When an Admin deletes an event, all active `confirmed` bookings for that event are automatically marked `status: 'cancelled'`, `cancellationReason: 'event_deleted'`, `refundStatus: 'processing'`, and given a persistent `notificationMessage` informing the user that the event has been deleted and their refund is in process within **2–4 working days**.
  - Previously cancelled bookings (`cancellationReason: 'user_cancelled'` or already cancelled before deletion) keep their existing `refundStatus` while preserving `eventSnapshot`.
- **Status:** Approved — Updated Per Requirement Review

## ASM-03: Event Listing & Search Scope
- **Resolves:** `AMB-03`
- **Assumption:**
  - `GET /api/events` returns **upcoming events** (`eventDateTime > now`), sorted ascending by `eventDateTime` (soonest first), for standard Users. For Admins, `GET /api/events?includePast=true` (optional query flag) allows the Admin Dashboard to view past events as well, while defaulting to upcoming events when omitted.
  - `GET /api/events/search` searches upcoming events (`eventDateTime > now`) by default unless `includePast=true` or an explicit `startDate` in the past is supplied.
- **Status:** Proposed — Pending Review

## ASM-04: Canonical Role Names
- **Resolves:** `AMB-04`
- **Assumption:**
  - Canonical role values stored in MongoDB, JWT claims, and API responses are `'User'` and `'Admin'` (Title Case, matching the specification text). Role middleware comparisons are strict against these exact values.
- **Status:** Proposed — Pending Review

## ASM-05: Event Category Handling
- **Resolves:** `AMB-05`
- **Assumption:**
  - `category` is stored as a trimmed non-empty string (recommended standard values documented in UI dropdowns: `Concert`, `Conference`, `Sports`, `Theatre`, `Workshop`, `Other`). Backend allows any trimmed non-empty string (length 2–50) and performs case-insensitive filtering so flexibility is preserved without breaking custom categories.
- **Status:** Proposed — Pending Review

## ASM-06: Ticket Price & Currency Rounding
- **Resolves:** `AMB-06`
- **Assumption:**
  - `ticketPrice` must be a finite number `>= 0` (allowing free `0` events as well as paid events), rounded to 2 decimal places (`Math.round(value * 100) / 100`).
  - `totalPrice` is calculated as `Math.round(event.ticketPrice * quantity * 100) / 100` to prevent IEEE-754 floating-point drift (e.g., `19.99 * 3`).
- **Status:** Proposed — Pending Review

## ASM-07: Past Event Boundary & Event Updates
- **Resolves:** `AMB-07`
- **Assumption:**
  - An event is considered **started/past** when `eventDateTime <= new Date()` (UTC comparison).
  - Creating an event (`POST /api/events`) requires `eventDateTime > now` (must be in the future).
  - Updating an event (`PUT /api/events/:id`) validates that if `eventDateTime` is changed, the new date must be in the future; `availableSeats` cannot be negative (`>= 0`).
- **Status:** Proposed — Pending Review

## ASM-08: Adding Seats (`POST /api/events/:id/add-seats`)
- **Resolves:** `AMB-08`
- **Assumption:**
  - Request body accepts `{ seats }` where `seats` must be a whole integer $\ge 1$ (`Number.isInteger(seats) && seats >= 1`).
  - Seats cannot be added to an event that has already started (`eventDateTime <= now` returns `400 Bad Request`).
  - Seat addition uses atomic `$inc: { availableSeats: seats }`.
- **Status:** Proposed — Pending Review

## ASM-09: Registration Fields, Password Policy, JWT Expiry & Admin Seeding
- **Resolves:** `AMB-09`
- **Assumption:**
  - `POST /api/auth/register` requires `{ name, email, password }`:
    - `name`: non-empty string (2–100 chars, trimmed).
    - `email`: valid email format, normalized lowercase, unique.
    - `password`: minimum 6 characters.
  - **Role Restriction:** Public registration always persists `role: 'User'`. If a client explicitly sends `role: 'Admin'` (or any non-`User` role) in the request body, the endpoint rejects it with `403 Forbidden` (explicit security failure rather than silent overwrite, making security tests unambiguous).
  - **JWT:** Signed with HS256 using `process.env.JWT_SECRET`, payload `{ userId, role }`, default expiry `24h` (configurable via `JWT_EXPIRES_IN`).
  - **Admin Provisioning:** Initial Admin user is created via a dedicated CLI seed script (`Backend/scripts/seedAdmin.js`) reading `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`, never exposed as a public HTTP endpoint.
- **Status:** Proposed — Pending Review

## ASM-10: Search Parameters & Sorting
- **Resolves:** `AMB-10`
- **Assumption:**
  - `GET /api/events/search` supports optional query parameters:
    - `name`: case-insensitive partial match (escaped regex)
    - `venue`: case-insensitive partial match (escaped regex)
    - `category`: case-insensitive exact match
    - `startDate`, `endDate`: ISO date bounds (`endDate` if date-only `YYYY-MM-DD` includes end of that UTC day `23:59:59.999Z`; `startDate > endDate` returns `400 Bad Request`)
    - `minPrice`, `maxPrice`: numeric bounds (`minPrice > maxPrice` or negative values return `400 Bad Request`)
  - Default sort: events sorted by `eventDateTime` ascending; user bookings (`GET /api/bookings/me`) sorted by `createdAt` descending (newest first).
- **Status:** Proposed — Pending Review

## ASM-11: Cancellation Ownership & HTTP Status Codes
- **Resolves:** `AMB-11`
- **Assumption:**
  - `POST /api/bookings/:id/cancel` is strictly **booking owner only** (`booking.user === req.user.id`), returning `403 Forbidden` for any other user (including `Admin`).
  - Consistent HTTP status mapping:
    - `400 Bad Request`: malformed ObjectId, invalid quantity, negative/NaN inputs, invalid filter ranges, past event booking/cancellation/seat-addition attempt.
    - `401 Unauthorized`: missing, malformed, or expired JWT; invalid login credentials.
    - `403 Forbidden`: insufficient role (`User` calling Admin endpoint), non-owner cancelling booking, attempting to register with `Admin` role.
    - `404 Not Found`: event or booking ID does not exist.
    - `409 Conflict`: duplicate email, duplicate `eventCode`, insufficient available seats, booking already cancelled.
- **Status:** Proposed — Pending Review
