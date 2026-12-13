# EventPass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built using **Test-Driven Development (TDD)** and **Specification-Driven Development** with Node.js, Express, MongoDB/Mongoose, React, Vite, and Tailwind CSS.

> **Assessment:** Incubyte TDD Kata  
> **Live Frontend (Vercel):** https://eventpass-pearl-rho.vercel.app  
> **Live Backend API (Render):** https://event-ticket-booking-system-zqkw.onrender.com/api/health

---

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture & Engineering Specs](#architecture--engineering-specs)
- [Tech Stack](#tech-stack)
- [Local Setup & Run Instructions (Windows PowerShell)](#local-setup--run-instructions-windows-powershell)
- [API Endpoints Summary](#api-endpoints-summary)
- [Test Report & Code Coverage](#test-report--code-coverage)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

---

## Project Overview

EventPass enables users to discover upcoming events, filter by category/venue/date/price, reserve seats atomically with live availability tracking, and cancel eligible bookings—while giving Admins an isolated single-page inventory dashboard to manage events and seat capacities.

### Key Features

- **Authentication & RBAC:** JWT-based login/registration with `bcrypt` password hashing, strict role isolation (`user` vs `admin`), and CLI-based admin seeding (`Backend/scripts/seedAdmin.js`).
- **Event Discovery (User):** Upcoming events grid, debounced search, multi-criteria filtering (`name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`), quick category chips, INR formatting (`Intl.NumberFormat`), and live seat availability indicators.
- **Atomic Booking & Concurrency Protection:** Conditional MongoDB updates (`seatsAvailable: { $gte: tickets }`, `dateTime: { $gt: now }`) prevent overselling under concurrent requests, while storing `unitPrice`, `totalPrice`, and `eventSnapshot` immutably on every booking.
- **Cancellations & Deleted-Event Refunds:** Owners can cancel eligible upcoming bookings to restore seats atomically. If an Admin deletes an event with confirmed bookings, affected bookings preserve `eventSnapshot`, transition cleanly, and notify the user that their refund is in process within **2–4 working days**.
- **Isolated Admin Dashboard:** Dedicated single-page Event Management workspace with KPI stat cards (**Total Events**, **Open Events**, **Low Seats**, **Full House**), inline filters, Create/Edit modals, positive-integer **Add Seats**, and **Delete** confirmation.

---

## Architecture & Engineering Specs

Engineering decisions, requirement ambiguities, assumptions, database design, and concurrency rules are documented in `docs/`:

- [01 — Requirements](docs/01-requirements.md)
- [02 — Ambiguities](docs/02-ambiguities.md)
- [03 — Assumptions](docs/03-assumptions.md)
- [04 — High-Level Design](docs/04-high-level-design.md)
- [05 — Development Plan](docs/05-development-plan.md)
- [06 — Authentication & RBAC](docs/06-authentication.md)
- [07 — Booking & Refund Rules](docs/07-booking-rules.md)

Backend layers follow `routes -> controllers -> services -> models`, with centralized operational errors (`AppError`) and middleware (`authMiddleware`, `notFound`, `errorHandler`).

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js, Express 5, Mongoose 9, MongoDB / MongoDB Atlas, JWT (`jsonwebtoken`), `bcrypt`, `dotenv`, `cors` |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v3, React Router v6, Axios, React Hook Form + Zod, `lucide-react` |
| **Testing** | **Backend:** Jest 30, Supertest (against isolated MongoDB test DB) · **Frontend:** Vitest 2, React Testing Library, MSW v2 |
| **Deployment** | [Render](https://event-ticket-booking-system-zqkw.onrender.com/api/health) (Backend API), [Vercel](https://eventpass-pearl-rho.vercel.app) (Frontend SPA with `vercel.json` rewrites), MongoDB Atlas |

---

## Local Setup & Run Instructions (Windows PowerShell)

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection URI

### 1. Clone & Install Dependencies

```powershell
git clone <YOUR_REPOSITORY_URL>
cd Event-Ticket-Booking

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

### 3. Seed Initial Admin Account & Sample Events

```powershell
cd Backend
npm run seed:admin
npm run seed:events
```

> **Seeded Admin Credentials:** Use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` configured in `Backend/.env` (default example: `admin@example.com` / `ChangeMe123!`). Standard users can register directly from `/register`.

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

## API Endpoints Summary

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API health check |
| `POST` | `/api/auth/register` | Public | Register a new `user` account |
| `POST` | `/api/auth/login` | Public | Authenticate user/admin and return JWT |
| `GET` | `/api/events` | Authenticated | List upcoming events (Admin supports `?includePast=true`) |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin only | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin only | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin only | Delete event, preserve booking snapshots & mark confirmed bookings for refund |
| `POST` | `/api/events/:id/add-seats` | Admin only | Atomically add seats (`{ seats }`) to an upcoming event |
| `POST` | `/api/events/:id/book` | Authenticated | Book `{ tickets }` atomically with price & event snapshots |
| `GET` | `/api/bookings/me` | Authenticated | View logged-in user's bookings and refund notifications |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel upcoming confirmed booking and restore seats atomically |

---

## Test Report & Code Coverage

> See [TEST.md](TEST.md) for the full Engineering Testing Strategy, unit/integration breakdown, HTTP error matrix, and TDD workflow report.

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

## Screenshots

Place screenshots of the live application and coverage reports inside `Screenshots/` and update the links below if needed:

- **Landing Page:** `Screenshots/LandingPage.png`
- **Login & Sign Up:** `Screenshots/Login.png`, `Screenshots/Register.png`
- **User Event Discovery & Booking:** `Screenshots/EventsDashboard.png`, `Screenshots/BookingModal.png`
- **My Bookings & Refund Notification:** `Screenshots/MyBookings.png`
- **Admin Event Management Dashboard:** `Screenshots/AdminDashboard.png`
- **Test Coverage Report:** `Screenshots/TestCoverage.png`

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind Coding Agent)**
- **Claude / Gemini** *(architectural review & brainstorming)*

### How I Used AI Tools
- **Specification & Edge-Case Analysis:** Used AI to brainstorm requirement ambiguities (documented in `docs/02-ambiguities.md`), HTTP error status conventions, and database concurrency strategies (`findOneAndUpdate` atomic guards).
- **Test-Driven Development (TDD):** Used AI to draft initial failing Jest/Supertest and Vitest/MSW test suites for auth RBAC, concurrent ticket booking, cancellation ownership, event deletion snapshots, and UI form validation before implementing features.
- **Full-Stack Implementation & UI Polish:** Used AI to scaffold Express routes/controllers/services, React + Tailwind CSS components, Zod schemas, and animated concert SVG doodles, while guiding each iteration through visual reviews.
- **Debugging & Deployment Setup:** Used AI to troubleshoot Render/Vercel deployment settings (`Backend` Root Directory, `Frontend/vercel.json` SPA rewrites) and TypeScript build checks.

### Reflection on AI Impact
- **Velocity & Discipline:** Combining specification-driven development with AI-assisted TDD sped up repetitive boilerplate and edge-case test coverage without sacrificing clean layering or SOLID separation.
- **Human Decisions & Verification:** Product rules—such as transitioning deleted-event bookings to a `2–4 working days` refund notification with preserved snapshots, isolating Admin from booking flows, and refining white-shade UI cards—required hands-on testing, browser inspection, and explicit engineering judgment.

> Complete prompt records are stored in [PROMPTS.md](PROMPTS.md), and the unedited raw AI session export is preserved in [`prompts/antigravity-session.jsonl`](prompts/antigravity-session.jsonl).
