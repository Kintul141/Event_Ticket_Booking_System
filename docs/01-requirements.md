# 01 — Requirements Specification

## 1. Project Overview

- **Project Name:** Event Ticket Booking System
- **Assessment:** Incubyte TDD Kata
- **Target Stack:**
  - **Backend:** Node.js, Express.js (JavaScript), MongoDB Atlas, Mongoose, JWT, `bcrypt`, `dotenv`, `cors`
  - **Frontend:** React, Vite (JavaScript), HTML5, CSS3, Tailwind CSS, React Router, Axios, Lucide React
  - **Testing:** Jest, Supertest (unit and integration tests against an isolated test database)

The application enables authenticated users to discover upcoming events, search and filter events, book tickets with seat consistency guarantees, view their booking history, and cancel eligible bookings. Administrators manage events and seat capacities.

---

## 2. User Roles

| Role | Description | Registration Path |
| --- | --- | --- |
| **User** | Standard authenticated customer who discovers events, books tickets, views personal bookings, and cancels eligible bookings. | Public registration (`POST /api/auth/register`) |
| **Admin** | Privileged operator who creates, updates, and deletes events, and adds seats to existing events. | Cannot be self-assigned via public registration (seeded/provisioned securely). |

---

## 3. Functional Requirements

### FR-1: Authentication & Authorization
- **FR-1.1:** Users can register with required profile/credential details and receive a newly created account with the `User` role.
- **FR-1.2:** Public registration must never allow a client to grant themselves `Admin` privileges.
- **FR-1.3:** Passwords must be securely hashed using `bcrypt` before persistence and never returned in API responses.
- **FR-1.4:** Users and Admins can log in with valid credentials and receive a signed JWT token.
- **FR-1.5:** All event and booking endpoints must require valid JWT authentication; admin-only endpoints must enforce `Admin` role authorization.

### FR-2: Event Management (Admin)
- **FR-2.1:** Admins can create events containing:
  - Unique system ID (`_id`)
  - Unique `eventCode`
  - Event name
  - Venue
  - Category (e.g., concerts, conferences, sports, theatre)
  - Event date and time
  - Ticket price
  - Available seats
- **FR-2.2:** Creating or updating an event with a duplicate `eventCode` must be rejected with a clear error.
- **FR-2.3:** Admins can update existing event details.
- **FR-2.4:** Admins can delete events.
- **FR-2.5:** Admins can add seats to an existing event (`POST /api/events/:id/add-seats`).

### FR-3: Event Discovery, Search & Filtering (Authenticated Users)
- **FR-3.1:** Authenticated users can view upcoming events (`GET /api/events`).
- **FR-3.2:** Authenticated users can search and filter events (`GET /api/events/search`) using:
  - Event name
  - Venue
  - Category
  - Date range (start date / end date)
  - Price range (minimum price / maximum price)
- **FR-3.3:** Users can inspect full event details through the event listing and UI.

### FR-4: Ticket Booking (Authenticated Users)
- **FR-4.1:** Authenticated users can book one or more tickets for an upcoming event (`POST /api/events/:id/book`).
- **FR-4.2:** Ticket quantity must be a whole number $\ge 1$ and $\le$ current `availableSeats`. Invalid requests must not modify seat availability.
- **FR-4.3:** Events whose date and time have already passed cannot be booked.
- **FR-4.4:** Successful booking must atomically reduce `availableSeats`, persist a booking record associated with the authenticated user, and calculate/store `totalPrice` using the event's `ticketPrice` at the time of booking.
- **FR-4.5:** Subsequent changes to an event's `ticketPrice` must not alter existing booking totals.
- **FR-4.6:** Concurrent booking attempts must not oversell available seats.

### FR-5: My Bookings & Cancellation (Authenticated Users)
- **FR-5.1:** Authenticated users can view their own booking history (`GET /api/bookings/me`).
- **FR-5.2:** Each booking record contains:
  - Unique booking ID
  - User reference
  - Event reference
  - Number of tickets
  - Total price at the time of booking
  - Booking date and time
  - Booking status (`Confirmed` or `Cancelled`)
- **FR-5.3:** Only the user who created a booking may cancel it (`POST /api/bookings/:id/cancel`).
- **FR-5.4:** Cancellation is permitted only before the event's scheduled start date and time.
- **FR-5.5:** A booking cannot be cancelled more than once.
- **FR-5.6:** Successful cancellation updates booking status to `Cancelled` and restores the booked ticket quantity to the event's `availableSeats`.

### FR-6: Frontend Single-Page Application
- **FR-6.1:** Responsive React + Tailwind CSS SPA containing:
  - Landing page
  - Registration page
  - Login page
  - User dashboard
  - Event discovery page/section
  - My Bookings page
  - Admin dashboard
  - Not Found (404) page
- **FR-6.2:** UI must support auth forms, upcoming event listings, search/filters, ticket quantity selection, booking submission, booking cancellation, booking history, and admin event/seat management.
- **FR-6.3:** UI must render loading, empty, error, and success states.
- **FR-6.4:** The **Book** button must be disabled for sold-out events (`availableSeats === 0`) and events that have already started.
- **FR-6.5:** The **Cancel** button must only be available for bookings eligible for cancellation (`Confirmed` and event not yet started).
- **FR-6.6:** All UI restrictions must be strictly enforced on the backend regardless of client state.

---

## 4. Non-Functional Requirements

- **NFR-1 Security:** Passwords hashed with `bcrypt`; JWT secrets loaded via environment variables; role-based access enforced server-side; sensitive fields (`passwordHash`, stack traces in production) excluded from responses.
- **NFR-2 Data Consistency & Atomicity:** Seat decrements, booking creation, cancellation state transitions, and seat restorations must prevent overselling and double-restoration under concurrent requests.
- **NFR-3 Maintainability:** Modular layered Express architecture adhering to SOLID principles, Single Responsibility, DRY, and clear separation between HTTP transport and business logic.
- **NFR-4 Testability:** Genuine TDD (Red-Green-Refactor) with unit and integration tests using Jest and Supertest against an isolated test database, never touching development or production data.
- **NFR-5 Portability:** Development, test, and build scripts must run cleanly on Windows PowerShell.

---

## 5. REST API Contracts

All protected endpoints expect `Authorization: Bearer <token>`.

### 5.1 Authentication

| Method & Path | Access | Request Body | Success Response | Error Cases |
| --- | --- | --- | --- | --- |
| `POST /api/auth/register` | Public | `{ name, email, password }` | `201 Created` — `{ user, token }` | `400` validation error, `409` duplicate email |
| `POST /api/auth/login` | Public | `{ email, password }` | `200 OK` — `{ user, token }` | `400` validation error, `401` invalid credentials |

### 5.2 Events

| Method & Path | Access | Request Input | Success Response | Error Cases |
| --- | --- | --- | --- | --- |
| `POST /api/events` | Admin | `{ eventCode, name, venue, category, eventDateTime, ticketPrice, availableSeats }` | `201 Created` — `{ event }` | `400` validation, `401`, `403`, `409` duplicate `eventCode` |
| `GET /api/events` | Authenticated | — | `200 OK` — `{ events }` | `401` |
| `GET /api/events/search` | Authenticated | Query: `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` | `200 OK` — `{ events }` | `400` invalid filter range, `401` |
| `PUT /api/events/:id` | Admin | Partial/full event fields | `200 OK` — `{ event }` | `400`, `401`, `403`, `404`, `409` duplicate `eventCode` |
| `DELETE /api/events/:id` | Admin | Param: `:id` | `200 OK` — `{ message }` | `400` invalid ID, `401`, `403`, `404`, `409` (see `02-ambiguities.md`) |
| `POST /api/events/:id/add-seats` | Admin | `{ seats }` | `200 OK` — `{ event }` | `400` invalid seat count, `401`, `403`, `404` |

### 5.3 Bookings

| Method & Path | Access | Request Input | Success Response | Error Cases |
| --- | --- | --- | --- | --- |
| `POST /api/events/:id/book` | Authenticated | `{ quantity }` | `201 Created` — `{ booking }` | `400` invalid quantity / past event / insufficient seats, `401`, `404` |
| `GET /api/bookings/me` | Authenticated | — | `200 OK` — `{ bookings }` | `401` |
| `POST /api/bookings/:id/cancel` | Booking Owner | Param: `:id` | `200 OK` — `{ booking }` | `400` past event / already cancelled, `401`, `403` not owner, `404` |
