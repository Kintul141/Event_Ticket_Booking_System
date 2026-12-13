# 07 — Booking Rules & Concurrency Strategy

## 1. Booking Validation Rules (`POST /api/events/:id/book`)

Before modifying seats or creating a booking record:
1. **Valid Event ID:** `:id` must be a valid MongoDB ObjectId (`400 Bad Request` otherwise).
2. **Quantity Validation:** `quantity` must satisfy:
   - `typeof quantity === 'number'` and `Number.isInteger(quantity)`
   - `quantity >= 1`
   - Invalid values (`0`, `-2`, `1.5`, `"2"`, `null`) must be rejected with `400 Bad Request` and **must never modify `availableSeats`**.
3. **Event Existence:** Event must exist (`404 Not Found` if missing).
4. **Upcoming Event Check:** `event.eventDateTime > new Date()`. Events that have already started or passed return `400 Bad Request`.
5. **Seat Availability Check:** `event.availableSeats >= quantity`. If insufficient seats remain, return `409 Conflict` (`"Insufficient available seats"`).
6. **Price Snapshot:** `totalPrice` is computed strictly from `event.ticketPrice * quantity` (rounded to 2 decimals) at booking time and stored on the `Booking` document. Later updates to `event.ticketPrice` do not mutate existing bookings.

---

## 2. Database Concurrency & Transaction Strategy (Review Checkpoint)

### The Overselling Problem
A naive `findById` → check `availableSeats >= quantity` → `save()` flow suffers from a **check-then-act race condition**: if two users simultaneously request 3 tickets when 4 seats remain, both reads observe `4 >= 3` and both save, leaving `availableSeats` corrupted or oversold.

### Evaluated Strategies

| Strategy | How It Works | Pros | Trade-offs |
| --- | --- | --- | --- |
| **A: Atomic Conditional Update + Compensating Rollback** | Single atomic MongoDB `Event.findOneAndUpdate({ _id, availableSeats: { $gte: quantity }, eventDateTime: { $gt: now } }, { $inc: { availableSeats: -quantity } }, { new: true })`. If update returns `null`, inspect reason (`404`, `400` past, or `409` insufficient seats). Then insert `Booking`. If `Booking.create` fails unexpectedly, run compensating `$inc: { availableSeats: quantity }`. | Works on **all** MongoDB topologies (Atlas replica set, local standalone `mongod`, and basic `mongodb-memory-server`), single-round-trip lock-free atomicity on the seat counter, zero overselling under `Promise.all` concurrency. | Multi-document write across `Event` and `Booking` relies on compensating rollback on booking insert failure unless wrapped in a session. |
| **B: Multi-Document ACID Transaction (`mongoose.startSession`)** | Starts a Mongoose session + `session.withTransaction(...)`, runs the atomic `Event.findOneAndUpdate` and `Booking.create` inside the same transaction. | Full multi-document ACID commit/abort managed by MongoDB server. | Requires a **Replica Set** (`MongoMemoryReplSet` in tests, MongoDB Atlas in dev/prod); fails with `Transaction numbers are only allowed on a replica set member` on standalone MongoDB. |

### Recommended Hybrid Strategy
1. **Always** use the **atomic conditional `findOneAndUpdate` filter** (`availableSeats: { $gte: quantity }`, `eventDateTime: { $gt: now }`) as the concurrency guard—never read-then-save.
2. Wrap the `Event` update + `Booking` creation inside a lightweight helper (`runWithOptionalTransaction` or Mongoose session when `replicaSet` is configured) **plus** compensating rollback when running without transactions.
3. This gives **100% overselling protection** in production on MongoDB Atlas *and* works reliably in isolated Jest integration tests.

```mermaid
sequenceDiagram
    participant U1 as Request A (qty 3)
    participant U2 as Request B (qty 3)
    participant DB as MongoDB Event (seats = 4)

    par Concurrent Atomic Updates
        U1->>DB: findOneAndUpdate(_id, seats >= 3, $inc: -3)
        U2->>DB: findOneAndUpdate(_id, seats >= 3, $inc: -3)
    end
    DB-->>U1: Updated Event (seats = 1) -> Create Booking
    DB-->>U2: null (seats < 3) -> 409 Insufficient Seats
```

---

## 3. Booking History (`GET /api/bookings/me`)

- Returns all bookings where `booking.user === req.user.id`, sorted by `createdAt` descending.
- Each returned booking exposes:
  - `_id` (booking ID)
  - `user` (user ID)
  - `event` (populated event details when present, plus `eventSnapshot`)
  - `quantity`
  - `totalPrice`
  - `bookedAt`
  - `status` (`'Confirmed'` or `'Cancelled'`)

---

## 4. Cancellation Rules (`POST /api/bookings/:id/cancel`)

Cancellation must enforce all invariants atomically:
1. **Existence Check:** Booking ID must be a valid ObjectId and exist (`404 Not Found` if absent).
2. **Ownership Check:** `booking.user.toString() === req.user.id`. Any other user (including `Admin`) receives `403 Forbidden`.
3. **Already-Cancelled Guard:** If `booking.status === 'Cancelled'`, reject with `409 Conflict` (`"Booking is already cancelled"`).
4. **Event Not Started Check:** Load associated `Event` and verify `event.eventDateTime > new Date()`. If the event has started or passed, reject with `400 Bad Request` (`"Cannot cancel a booking after the event has started"`).
5. **Atomic State Transition & Seat Restoration:**
   - Atomically transition status using:
     `Booking.findOneAndUpdate({ _id: bookingId, user: userId, status: 'Confirmed' }, { $set: { status: 'Cancelled', cancelledAt: new Date() } }, { new: true })`
   - Only if that conditional transition returns a non-null document (preventing concurrent double-cancellation restoring seats twice), atomically restore seats on the event:
     `Event.findByIdAndUpdate(booking.event, { $inc: { availableSeats: booking.quantity } })`

---

## 5. Admin Seat Addition Rules (`POST /api/events/:id/add-seats`)

- Requires `Admin` role.
- `seats` must be a whole integer $\ge 1$ (`400 Bad Request` otherwise).
- Event must exist (`404 Not Found`) and must not have already started (`400 Bad Request` if `eventDateTime <= now`).
- Updates seats atomically via `Event.findByIdAndUpdate(id, { $inc: { availableSeats: seats } }, { new: true })`.

---

## 6. Admin Event Deletion & Refund Notification Rules (`DELETE /api/events/:id`)

- Requires `Admin` role; event must exist (`404 Not Found` otherwise).
- Admins may delete an event even if `confirmed` bookings exist.
- Before deleting the `Event` document:
  1. Preserve `eventSnapshot` (`eventCode`, `name`, `venue`, `category`, `dateTime`) on all bookings referencing the event so `GET /api/bookings/me` continues displaying the event details to users even after `event` populates as `null`.
  2. Atomically transition all `confirmed` bookings for that event to:
     - `status: 'cancelled'`
     - `cancelledAt: new Date()`
     - `cancellationReason: 'event_deleted'`
     - `refundStatus: 'processing'`
     - `notificationMessage`: `"Event \"<event.name>\" has been deleted by the admin. Your refund is in process within 2-4 working days."`
  3. Already-cancelled bookings keep their prior cancellation state while receiving `eventSnapshot`.
