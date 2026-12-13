# EventPass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** and **Specification-Driven Development** using Node.js, Express, MongoDB, React, TypeScript, Vite, and Tailwind CSS.

> **Assessment:** Incubyte TDD Kata  
> **Live Frontend (Vercel):** [https://eventpass-pearl-rho.vercel.app](https://eventpass-pearl-rho.vercel.app)  
> **Live Backend API (Render):** [https://event-ticket-booking-system-zqkw.onrender.com/api/health](https://event-ticket-booking-system-zqkw.onrender.com/api/health)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Engineering Highlights](#core-engineering-highlights)
  - [Preventing Race Conditions & Overselling (Concurrency Control)](#preventing-race-conditions--overselling-concurrency-control)
  - [JWT Authentication & Role-Based Access Control (RBAC)](#jwt-authentication--role-based-access-control-rbac)
  - [Mandatory Business Rules](#mandatory-business-rules)
- [Application Screenshots](#application-screenshots)
- [Architecture & Specification Docs](#architecture--specification-docs)
- [Tech Stack](#tech-stack)
- [API Endpoints Summary](#api-endpoints-summary)
- [Local Setup & Run Instructions (Windows PowerShell)](#local-setup--run-instructions-windows-powershell)
- [Test Report & Code Coverage](#test-report--code-coverage)
- [My AI Usage](#my-ai-usage)

---

## Project Overview

**EventPass** provides two distinct, role-isolated experiences backed by a modular REST API:

- **Users:** Register and sign in securely, browse upcoming events (`concert`, `conference`, `sports`, `theatre`), search and filter by name, venue, category, date range, and INR price range, book tickets with live seat-availability tracking, cancel eligible bookings, and receive clear refund notifications if an organizer deletes a booked event.
- **Admins:** Manage the entire event catalog through an isolated single-page **Admin Dashboard** displaying live inventory KPIs (**Total Events**, **Open Events**, **Low Seats**, **Full House**) alongside full event CRUD and atomic seat additions (`+ Add Seats`).

---

## Core Engineering Highlights

### Preventing Race Conditions & Overselling (Concurrency Control)

When **two users click Confirm at the exact same moment** for the **last remaining seat** (`seatsAvailable = 1`), a naive *"read event -> check `seatsAvailable >= tickets` -> decrement & save"* approach suffers from a check-then-act race condition that can oversell seats.

EventPass solves this at the database layer using **atomic conditional updates** in [`Backend/services/bookingService.js`](Backend/services/bookingService.js):

```text
User A (wants 1 seat) ──┐
                        ├──▶ Event.findOneAndUpdate(
User B (wants 1 seat) ──┘      { _id: eventId, seatsAvailable: { $gte: 1 }, dateTime: { $gt: now } },
                               { $inc: { seatsAvailable: -1 } }
                             )
                               │
        ┌──────────────────────┴──────────────────────┐
        ▼                                             ▼
  User A acquires lock first                   User B receives null
  seatsAvailable: 1 ──▶ 0                      diagnoseBookingFailure() inspects event
  Booking.create() persisted                   Returns 409 Conflict: "Insufficient available seats"
  (Compensating $inc rollback if create fails) No seats modified
```

1. **Single-Round-Trip Seat Lock:** MongoDB executes the condition (`seatsAvailable >= tickets` and `dateTime > now`) and `$inc: { seatsAvailable: -tickets }` as one atomic write operation, guaranteeing only **one** winner.
2. **Compensating Rollback:** If `Booking.create(...)` encounters an unexpected failure after the decrement, `bookingService` immediately runs `$inc: { seatsAvailable: tickets }` so seat counts remain consistent.
3. **Double-Cancellation Protection:** Cancellation (`POST /api/bookings/:id/cancel`) uses the same atomic pattern (`Booking.findOneAndUpdate({ _id, user, status: 'confirmed' }, { $set: { status: 'cancelled', ... } })`) so concurrent cancel requests restore seats strictly once (`[200, 409]`).

---

### JWT Authentication & Role-Based Access Control (RBAC)

Authentication and authorization are implemented cleanly across Express middleware and React Router guards:

- **Password Security (`Backend/utils/password.js`):** Passwords are hashed using `bcrypt` before saving; Mongoose schema marks `passwordHash` with `select: false` so hashes are never leaked in queries or JSON responses.
- **Stateless JWT Auth (`Backend/utils/jwt.js` & `Backend/middleware/authMiddleware.js`):**
  - `POST /api/auth/register` and `POST /api/auth/login` return signed HS256 JWTs containing `{ id, role }` (`JWT_EXPIRES_IN=24h`).
  - Protected routes verify `Authorization: Bearer <token>` and attach `req.user` (`401 Unauthorized` if missing, invalid, or expired).
- **Strict Role Guards (`requireRole('admin')`):**
  - Admin endpoints (`POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats`) return `403 Forbidden` for standard users.
  - Public registration ignores/blocks privilege escalation: passing `role: 'admin'` in `POST /api/auth/register` is explicitly rejected with `403 Forbidden`.
  - Initial Admin accounts are provisioned strictly via the CLI seed script (`Backend/scripts/seedAdmin.js`).
  - Frontend `AdminRoute`, `ProtectedRoute`, and `Navbar` strictly isolate Admins to `/admin` (hiding user booking links) and standard users to `/events` and `/bookings`.

---

### Mandatory Business Rules

| Business Rule | Enforcement |
| --- | --- |
| **Unique Event Code** | Normalized uppercase + unique MongoDB index + pre-check returning `409 Conflict` on duplicate `eventCode` during `POST` and `PUT`. |
| **Ticket Quantity Validation** | Must be a positive integer (`>= 1`) not exceeding `seatsAvailable`. Invalid counts (`0`, `-1`, `1.5`, strings) reject with `400 Bad Request` and leave `seatsAvailable` unchanged. |
| **Past Event Protection** | Events with `dateTime <= now` cannot be booked (`400 Bad Request`), cannot receive added seats, and cannot have bookings cancelled after start time. Frontend disables the `Book` button with an explanatory tooltip. |
| **Price & Event Snapshots** | Every `Booking` stores `unitPrice`, `totalPrice` (rounded to 2 decimals), `bookedAt`, `status`, and `eventSnapshot` so subsequent event price updates or event deletions never corrupt booking history. |
| **Owner-Only Cancellation** | Only the booking creator (`booking.user === req.user.id`) can cancel; other users and Admins receive `403 Forbidden`. |
| **Event Deletion & Refunds** | Admins can delete any event; confirmed bookings transition cleanly with preserved `eventSnapshot`, `refundStatus: 'processing'`, and a **2–4 working days** refund notification visible in **My Bookings**. |

---

## Application Screenshots

### 1. Public Landing & Authentication

| Landing Page | Register | Login |
| :---: | :---: | :---: |
| ![Landing Page](Screenshots/LandingPage.png) | ![Register Page](Screenshots/RegisterPage.png) | ![Login Page](Screenshots/LoginPage.png) |

### 2. User Event Discovery, Filtering & Ticket Booking

| Upcoming Events Dashboard | Search & Multi-Criteria Filters | Ticket Booking Modal (Live Total) |
| :---: | :---: | :---: |
| ![User Dashboard](Screenshots/UserDashboard.png) | ![Event Filters](Screenshots/Filter.png) | ![Ticket Booking Modal](Screenshots/TicketBooking.png) |

### 3. My Bookings, Cancellations & Admin Event Management

| My Bookings & History | Admin Dashboard (KPIs & Event CRUD) | Admin Create Event Modal |
| :---: | :---: | :---: |
| ![My Bookings](Screenshots/MyBookings.png) | ![Admin Dashboard](Screenshots/AdminDashboard.png) | ![Admin Create Event](Screenshots/AdminEventCreate.png) |

---

## Architecture & Specification Docs

Requirements, ambiguities, engineering trade-offs, schemas, and TDD phases were planned before coding in `docs/`:

- [01 — Requirements](docs/01-requirements.md)
- [02 — Ambiguities](docs/02-ambiguities.md)
- [03 — Assumptions](docs/03-assumptions.md)
- [04 — High-Level Design](docs/04-high-level-design.md)
- [05 — Development Plan](docs/05-development-plan.md)
- [06 — Authentication & RBAC](docs/06-authentication.md)
- [07 — Booking & Refund Rules](docs/07-booking-rules.md)

```text
Event-Ticket-Booking/
├── Backend/                 # Node.js + Express REST API (routes -> controllers -> services -> models)
│   ├── config/              # MongoDB connection
│   ├── controllers/         # HTTP request/response handlers
│   ├── middleware/          # JWT auth, RBAC role guards, central error handler, 404 handler
│   ├── models/              # Mongoose schemas (User, Event, Booking)
│   ├── routes/              # /api/auth, /api/events, /api/bookings
│   ├── scripts/             # seedAdmin.js & seedEvents.js CLI scripts
│   ├── services/            # Business rules, search query builder, atomic booking/cancel logic
│   ├── tests/               # Jest unit & Supertest integration suites
│   └── utils/               # AppError classes, jwt, bcrypt password helpers, validation
├── Frontend/                # React 18 + TypeScript + Vite + Tailwind CSS SPA
│   ├── public/images/       # Auth party-doodle illustration
│   └── src/
│       ├── api/             # Axios client + typed API modules
│       ├── components/      # Reusable UI kit, Layout, Auth guards, Event/Booking/Admin modals
│       ├── context/         # AuthContext & ToastContext
│       ├── hooks/           # useEvents, useBookings, useDebounce
│       ├── pages/           # Landing, Login, Register, Events, MyBookings, Admin, 404
│       ├── schemas/         # Zod validation schemas
│       └── test/mocks/      # MSW mock server & handlers
├── docs/                    # Specification-driven design docs (01 through 07)
├── Screenshots/             # Final UI screenshots
├── prompts/                 # Unedited raw AI conversation log (.jsonl)
├── PROMPTS.md               # Chronological user prompts log
├── TEST.md                  # Full testing strategy & coverage execution report
└── README.md                # Project documentation & setup guide
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js, Express 5, Mongoose 9, MongoDB / MongoDB Atlas, JWT (`jsonwebtoken`), `bcrypt`, `dotenv`, `cors` |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v3, React Router v6, Axios, React Hook Form + Zod, `lucide-react` |
| **Testing** | **Backend:** Jest 30, Supertest (isolated MongoDB test DB) · **Frontend:** Vitest 2, React Testing Library, MSW v2 |
| **Deployment** | [Render](https://event-ticket-booking-system-zqkw.onrender.com/api/health) (Backend API), [Vercel](https://eventpass-pearl-rho.vercel.app) (Frontend SPA with `vercel.json`), MongoDB Atlas |

---

## API Endpoints Summary

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new `user` account (`role: 'admin'` blocked with `403`) |
| `POST` | `/api/auth/login` | Public | Authenticate user/admin and return signed JWT |
| `GET` | `/api/events` | Authenticated | List upcoming events sorted soonest first (Admin supports `?includePast=true`) |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin only | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin only | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin only | Delete event, preserve `eventSnapshot`, and notify booked users of refund (`2–4 working days`) |
| `POST` | `/api/events/:id/add-seats` | Admin only | Atomically add seats (`{ seats }`) to an upcoming event |
| `POST` | `/api/events/:id/book` | Authenticated | Book `{ tickets }` atomically with `unitPrice`/`totalPrice` & `eventSnapshot` |
| `GET` | `/api/bookings/me` | Authenticated | View logged-in user's bookings and refund notifications |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel upcoming confirmed booking and restore seats atomically |

---

## Local Setup & Run Instructions (Windows PowerShell)

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection URI

### 1. Clone & Install Dependencies

```powershell
git clone https://github.com/Kintul141/Event_Ticket_Booking_System.git
cd Event_Ticket_Booking_System

cd Backend
npm install

cd ..\Frontend
npm install
```

### 2. Configure Environment Variables

Create `Backend/.env` from `Backend/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/event_ticket_booking
MONGODB_URI_TEST=mongodb://127.0.0.1:27017/event_ticket_booking_test
JWT_SECRET=replace_with_a_strong_secret_key
JWT_EXPIRES_IN=24h
CLIENT_URL=http://localhost:5173

ADMIN_NAME=System Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
```

Create `Frontend/.env` from `Frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed Initial Admin Account & Sample Edge-Case Events

```powershell
cd Backend
npm run seed:admin
npm run seed:events
```

> **Admin Credentials:** Use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in `Backend/.env`. Standard users can self-register at `/register`.

### 4. Run Backend & Frontend Locally

Open **Terminal 1 (Backend)**:

```powershell
cd Backend
npm run start
```

Open **Terminal 2 (Frontend)**:

```powershell
cd Frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Test Report & Code Coverage

> See [TEST.md](TEST.md) for the complete Engineering Testing Strategy, unit/integration breakdown, HTTP error matrix, and TDD workflow report.

### Commands to Run Tests

```powershell
# Backend unit & integration tests (isolated test database)
cd Backend
npm test
npm run test:coverage

# Frontend unit & MSW integration tests + production build check
cd Frontend
npm test
npm run test:coverage
npm run build
```

### Observed Test Suite Results

#### Backend (`jest --runInBand --coverage`)
- **Test Suites:** `6 passed, 6 total` (`authMiddleware.test.js`, `authService.test.js`, `health.test.js`, `auth.test.js`, `events.test.js`, `bookings.test.js`)
- **Tests:** `52 passed, 52 total`

| Layer / Scope | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **93.31%** | **78.96%** | **98.46%** | **93.58%** |
| `controllers/` | 100% | 100% | 100% | 100% |
| `models/` | 100% | 100% | 100% | 100% |
| `routes/` | 100% | 100% | 100% | 100% |
| `services/` | 93.33% | 83.40% | 100% | 93.84% |
| `utils/` | 97.77% | 38.46% | 100% | 97.67% |
| `middleware/` | 75.55% | 61.76% | 83.33% | 75.00% |

#### Frontend (`vitest run --coverage`)
- **Test Files:** `8 passed, 8 total` (`formatters.test.ts`, `apiLayer.test.ts`, `uiKit.test.tsx`, `authAndLayout.test.tsx`, `authPages.test.tsx`, `eventsPage.test.tsx`, `myBookingsPage.test.tsx`, `adminDashboardPage.test.tsx`)
- **Tests:** `36 passed, 36 total`
- **V8 Coverage (`All files`):** **94.49%** Stmts | **85.87%** Branch | **74.67%** Funcs | **94.49%** Lines
- **Production Build (`tsc -b && vite build`):** Passed cleanly (`1696 modules transformed`).

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind Coding Agent)**
- **Claude / Gemini** *(brainstorming, TDD test design, and architectural trade-offs)*

### How I Used AI Tools
- **Specification & Ambiguity Discovery:** Used AI to enumerate requirement ambiguities (documented in `docs/02-ambiguities.md`), REST error mappings, and concurrency options (`Event.findOneAndUpdate` atomic conditional locking vs transactions).
- **Test-Driven Development (TDD):** Used AI to draft failing Jest/Supertest and Vitest/MSW test suites first (auth RBAC, duplicate `eventCode`, `Promise.all` overselling contention, double-cancellation prevention, deleted-event snapshots, and Zod form checks) before writing implementation code.
- **Full-Stack Implementation & UI Iteration:** Used AI to scaffold layered Express modules, React + Tailwind CSS components, accessible modal dialogs, and animated SVG doodles, iteratively refining the UI across multiple review cycles.
- **Debugging & Cloud Deployment:** Used AI to diagnose Render `Root Directory` builds, Express CORS trailing-slash normalization (`CLIENT_URL`), and Vercel `vercel.json` SPA rewrites.

### Reflection on AI Impact
- **Productivity & Test Discipline:** Spec-driven TDD with AI allowed fast iteration across 88 automated tests and clean separation of concerns without skipping edge cases.
- **Human Decisions & Review:** Key architectural and product choices—such as keeping Admins isolated to a single-page dashboard, changing event deletion from a `409` block to automatic cancellation with `2–4 working days` refund notifications, and deciding against session-scoped booking hiding—were driven by explicit human review and live verification.

> Complete chronological prompt records are saved in [PROMPTS.md](PROMPTS.md), and the unedited raw AI session transcript is preserved in [`prompts/antigravity-session.jsonl`](prompts/antigravity-session.jsonl).
