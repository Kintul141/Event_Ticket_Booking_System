# Engineering Testing Strategy & Execution Report

> **Project:** EventPass — Event Ticket Booking System  
> **Live Frontend:** https://eventpass-pearl-rho.vercel.app  
> **Live Backend API:** https://event-ticket-booking-system-zqkw.onrender.com/api/health

This document outlines the testing philosophy, suite architecture, coverage matrix, and execution statistics for the **EventPass — Event Ticket Booking System**. Both the Backend API and Frontend SPA were developed following **Test-Driven Development (TDD)** and **Specification-Driven Development**, verifying isolated business rules as well as end-to-end HTTP request flows and UI state transitions.

---

## 1. Testing Philosophy & TDD Workflow

### Why Test-Driven Development?
TDD establishes clear, verifiable contracts before implementation. Writing tests first enforces modular separation (`routes -> controllers -> services -> models` on the backend; `api -> hooks -> components -> pages` on the frontend), validates edge cases early, and protects core invariants like atomic seat reservation against regressions.

### The Red -> Green -> Refactor Cycle
```text
┌─────────────────────────────────────────────────────────────┐
│                    1. Write Failing Test                    │
│        (Define expected contract in Jest / Vitest)          │
└──────────────────────────────┬──────────────────────────────┘
                               │ RED
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 2. Implement Production Code                │
│             (Minimal code to satisfy assertion)             │
└──────────────────────────────┬──────────────────────────────┘
                               │ GREEN
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                    3. Refactor Codebase                     │
│         (Clean architecture, maintain passing tests)        │
└─────────────────────────────────────────────────────────────┘
```

1. **Red Phase:** Write unit or integration tests defining expected responses, status codes, seat/price invariants, and error conditions; verify the test fails for the expected reason.
2. **Green Phase:** Implement the minimal clean production code needed to make the suite pass.
3. **Refactor Phase:** Extract shared helpers, clean up validation/error handling, and re-run the full suite.

### Multi-Layer Testing Defense
- **Backend Unit Tests:** Test middleware (`authMiddleware`, `requireRole`) and service validation/security rules (`authService`) in isolation using Jest mocks.
- **Backend Integration Tests:** Test full Express request lifecycles over HTTP with Supertest (`Routes -> Middleware -> Controllers -> Services -> Mongoose/MongoDB`), verifying persistence, concurrency (`Promise.all`), and exact HTTP error codes against an isolated test database (`MONGODB_URI_TEST`).
- **Frontend Unit & Integration Tests:** Test formatters, Axios Bearer-token interceptors, accessible UI primitives (`Modal` Esc/focus trap, `Toast`, `ConfirmDialog`), React Hook Form + Zod validation, route guards, and page workflows against **MSW (Mock Service Worker)** handlers.

---

## 2. Testing Technology Stack

| Layer | Component | Technology | Purpose |
| --- | --- | --- | --- |
| **Backend** | Test Runner & Assertions | **Jest (v30)** | Suite orchestration, mocks, coverage (`jest --runInBand --coverage`) |
| **Backend** | HTTP Request Driver | **Supertest (v7)** | End-to-end HTTP assertions against Express `app.js` |
| **Backend** | Database | **MongoDB / Mongoose (v9)** | Isolated test DB (`MONGODB_URI_TEST`) wiped between tests |
| **Frontend** | Test Runner & DOM | **Vitest (v2) + jsdom** | Fast TS/JSX test execution with V8 code coverage |
| **Frontend** | Component Assertions | **React Testing Library + user-event** | Accessible DOM queries and realistic keyboard/click interactions |
| **Frontend** | Network Mocking | **MSW (v2)** | Deterministic REST API interception without coupling to a live server |

---

## 3. Test Suite Architecture

```text
Backend/tests/
├── helpers/
│   └── testDb.js                # Isolated MongoDB test connection & collection cleanup
├── unit/
│   ├── authMiddleware.test.js   # JWT verification & Admin/User RBAC guard tests
│   └── authService.test.js      # Registration/login validation, hashing, security & conflict tests
└── integration/
    ├── health.test.js           # /api/health & 404 JSON error handling smoke tests
    ├── auth.test.js             # POST /api/auth/register & POST /api/auth/login
    ├── events.test.js           # Event CRUD, includePast, search filters, delete refunds & add-seats
    └── bookings.test.js         # Ticket booking, concurrent seat lock, price snapshot & cancellation

Frontend/src/
├── test/mocks/
│   ├── handlers.ts              # Shared MSW REST API handlers
│   └── server.ts                # MSW node server setup
├── utils/__tests__/formatters.test.ts
├── api/__tests__/apiLayer.test.ts
├── components/ui/__tests__/uiKit.test.tsx
├── context/__tests__/authAndLayout.test.tsx
└── pages/__tests__/
    ├── authPages.test.tsx
    ├── eventsPage.test.tsx
    ├── myBookingsPage.test.tsx
    └── adminDashboardPage.test.tsx
```

---

## 4. Backend Unit & Integration Test Coverage

### Unit Tests (`Backend/tests/unit/`)

| Test File | Module Under Test | Primary Purpose | Covered Behaviors |
| --- | --- | --- | --- |
| `authMiddleware.test.js` | `authMiddleware`, `requireRole` | JWT Auth & RBAC Guards | Rejects missing/malformed tokens with `401`; permits valid users on protected routes; blocks standard users on admin-only routes with `403`; allows `admin` role. |
| `authService.test.js` | `authService` | Auth Domain Logic | Registers users with hashed passwords and forced `'user'` role; rejects duplicate email (`409`), public `'admin'` escalation (`403`), invalid/object-injection inputs (`400`), and bad credentials (`401`). |

### Integration Tests (`Backend/tests/integration/`)

| Test File | Target Endpoint(s) | Primary Purpose | Covered Behaviors |
| --- | --- | --- | --- |
| `health.test.js` | `GET /api/health`, `*` | Server & Error Pipeline | Returns `200 { success: true, status: 'ok' }` and JSON `404` on unknown routes. |
| `auth.test.js` | `/api/auth/register`, `/api/auth/login` | Auth HTTP Contracts | Tests `201 Created` with safe user + JWT, `bcrypt` hashing verification, `409 Conflict` duplicate email, `403` admin-role escalation block, `400` validation errors, and `401` invalid credentials. |
| `events.test.js` | `/api/events`, `/api/events/search`, `/api/events/:id/add-seats` | Event CRUD, Search, Seat Management & Deletion | Enforces `401`/`403` RBAC, unique `eventCode` (`409` on create/update), `includePast=true` admin visibility, regex-safe search/date/price filtering (`400` on invalid bounds/operators), atomic seat addition (`>= 1`, upcoming only), and event deletion preserving `eventSnapshot` + setting `2–4 working days` refund notification on confirmed bookings. |
| `bookings.test.js` | `/api/events/:id/book`, `/api/bookings/me`, `/api/bookings/:id/cancel` | Concurrency, History & Cancellation | Rejects invalid ticket counts (`0`, `-1`, `2.5`, non-numeric) without altering seats; rejects past/sold-out events; locks seats atomically under `Promise.all` concurrent requests (zero overselling); preserves `unitPrice`/`totalPrice` & `eventSnapshot`; enforces owner-only cancellation (`403`), started-event guard (`400`), atomic seat restoration, and double-cancellation conflict (`409`). |

---

## 5. Frontend Unit & Integration Test Coverage (`Frontend/src/`)

| Test File | Target Scope | Primary Purpose | Covered Behaviors |
| --- | --- | --- | --- |
| `formatters.test.ts` | `utils/formatters` | Formatting & Seat Health | INR currency formatting (`en-IN`), date formatting, past-event check, and seat bar percentage/levels (`high`, `medium`, `low`). |
| `apiLayer.test.ts` | `api/client` & API modules | Axios Client & Auth Header | Attaches `Bearer` JWT token from `localStorage` onto protected requests cleanly. |
| `uiKit.test.tsx` | `components/ui/*` | Reusable UI Kit | Loading-disabled `Button`, `Input` validation state, `Modal` `Escape` close & Tab focus trap, `ConfirmDialog`, and auto-dismissing `Toast`. |
| `authAndLayout.test.tsx` | `AuthContext`, `RouteGuards`, `Navbar`, `LandingPage` | Session & Role Isolation | Session persistence on login/register/logout; redirects anonymous users to `/login`; isolates standard users from `/admin` and isolates admins from `/events` / `/bookings` (`Dashboard`-only nav); renders `LandingPage` & `NotFoundPage`. |
| `authPages.test.tsx` | `LoginPage`, `RegisterPage` | Auth Forms & Validation | Zod client validation before network calls, MSW login/register redirects, `401` and `409` backend error toasts. |
| `eventsPage.test.tsx` | `EventsPage`, `EventCard`, `BookingModal` | Event Discovery & Booking | Category badges, INR pricing, `Sold out` / `Started` disabled `Book` buttons with tooltips, seat bar color thresholds, quick category + `/events/search` filters, `BookingModal` stepper/validation/live total, and error persistence. |
| `myBookingsPage.test.tsx` | `MyBookingsPage`, `BookingCard` | Booking History, Cancellation & Refund Alerts | Status filter tabs, eligible-only `Cancel Booking` visibility, `ConfirmDialog` cancellation flow, empty state, and deleted-event `eventSnapshot` rendering with `2–4 working days` refund notification. |
| `adminDashboardPage.test.tsx` | `AdminDashboardPage`, `EventFormModal`, `AddSeatsModal` | Admin Event CRUD & Seat Inventory | Fetches `?includePast=true`, KPI summary (`Full House` tracking), event creation/editing + `409` duplicate `eventCode` handling, positive integer `AddSeatsModal` validation, and event deletion with refund feedback. |

---

## 6. Feature Testing Matrix

| Feature Domain | Backend Tests | Frontend Tests | Verified Aspects |
| --- | :---: | :---: | :--- |
| **Authentication & RBAC** | ✓ | ✓ | `bcrypt` password hashing, JWT issuance/verification, role isolation (`user` vs `admin`) |
| **Event CRUD & Validation** | ✓ | ✓ | Unique uppercase `eventCode`, future `dateTime`, category enum, INR price & integer seats |
| **Search & Multi-Filtering** | ✓ | ✓ | Case-insensitive regex escaping, category/date/price bounds, quick category chips |
| **Atomic Ticket Booking** | ✓ | ✓ | Integer `>= 1` validation, `seatsAvailable >= tickets`, `Promise.all` concurrency lock |
| **Price & Event Snapshots** | ✓ | ✓ | Immutable `unitPrice`, `totalPrice`, and `eventSnapshot` preserved even after updates/deletes |
| **Cancellation & Seat Restore** | ✓ | ✓ | Owner-only `403` guard, pre-start check, atomic `$inc` restore, double-cancel `409` block |
| **Event Deletion Refund Flow** | ✓ | ✓ | Preserves booking history via `eventSnapshot` + notifies users of `2–4 working days` refund |
| **Admin Seat Addition** | ✓ | ✓ | Admin-only `403` guard, upcoming-event check, positive whole-number `seats` increment |

---

## 7. Test Suite Execution Statistics

The metrics below come directly from the latest full coverage runs across both workspaces (`npm --prefix Backend run test:coverage` and `npm --prefix Frontend run test:coverage`):

| Metric Category | Backend (Jest) | Frontend (Vitest) | Combined |
| --- | --- | --- | --- |
| **Total Test Files / Suites** | **6** (2 Unit + 4 Integration) | **8** | **14** |
| **Passed Suites / Files** | **6** (100% Pass) | **8** (100% Pass) | **14** (100% Pass) |
| **Total Individual Tests** | **52** | **36** | **88** |
| **Passed Individual Tests** | **52** | **36** | **88** |
| **Failed Tests** | **0** | **0** | **0** |
| **Statement Coverage (`All files`)** | **93.31%** | **94.49%** | — |
| **Branch Coverage (`All files`)** | **78.96%** | **85.87%** | — |
| **Function Coverage (`All files`)** | **98.46%** | **74.67%** | — |
| **Line Coverage (`All files`)** | **93.58%** | **94.49%** | — |

### Backend Coverage Breakdown (`jest --runInBand --coverage`)

| Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| `controllers/` | 100% | 100% | 100% | 100% |
| `models/` | 100% | 100% | 100% | 100% |
| `routes/` | 100% | 100% | 100% | 100% |
| `services/` | 93.33% | 83.40% | 100% | 93.84% |
| `utils/` | 97.77% | 38.46% | 100% | 97.67% |
| `middleware/` | 75.55% | 61.76% | 83.33% | 75.00% |

---

## 8. Business Rules Verified

- **Unique Event Code:** Duplicate `eventCode` on `POST` or `PUT` is normalized to uppercase and rejected with `409 Conflict`.
- **Whole-Number Ticket Validation:** Quantities `0`, negative numbers, floats (`2.5`), or strings are rejected with `400 Bad Request` without modifying `seatsAvailable`.
- **Past Event Guard:** Booking or adding seats for started events (`dateTime <= now`) returns `400 Bad Request`; cancelling after event start returns `400 Bad Request`.
- **Concurrent Overselling Prevention:** Two concurrent `Promise.all` requests competing for limited seats never exceed `seatsAvailable`; excess requests fail cleanly with `409 Conflict`.
- **Price & Event Snapshot Immutability:** Later updates to `ticketPrice` or deletion of the `Event` never alter existing booking `unitPrice`, `totalPrice`, or visible `eventSnapshot` details.
- **Double-Cancellation Protection:** Concurrent `Promise.all` cancel requests on one booking return `[200, 409]` and restore seats strictly once.
- **Event Deletion Refund Notification:** Deleting an event with active `confirmed` bookings preserves `eventSnapshot` across bookings and sets `status: 'cancelled'`, `cancellationReason: 'event_deleted'`, `refundStatus: 'processing'`, and a `2–4 working days` refund notification message.

---

## 9. HTTP Error Handling Coverage

| Status Code | HTTP Status Name | Verified Backend Failure Scenarios |
| --- | --- | --- |
| **`400`** | Bad Request | Invalid ObjectId, malformed payload, non-integer/zero ticket or seat count, past event booking/cancellation/add-seats, invalid filter ranges (`minPrice > maxPrice`, `startDate > endDate`), unsupported query params. |
| **`401`** | Unauthorized | Missing Bearer token, malformed/invalid JWT, invalid login email or password. |
| **`403`** | Forbidden | Standard `user` calling Admin endpoints (`POST`/`PUT`/`DELETE /api/events`, `add-seats`), public signup attempting `role: 'admin'`, non-owner (including `admin`) cancelling another user's booking. |
| **`404`** | Not Found | Unknown API route, missing event ID, missing booking ID. |
| **`409`** | Conflict | Duplicate registration email, duplicate `eventCode`, insufficient available seats, double cancellation on an already-cancelled booking. |

---

## 10. Mocking & Isolation Strategy

- **Backend Integration Database Isolation:** `Backend/tests/helpers/testDb.js` connects strictly to `process.env.MONGODB_URI_TEST` (never development or Atlas production DBs) and cleans all collections between test cases.
- **Backend Unit Isolation:** `authService.test.js` and `authMiddleware.test.js` mock database and JWT dependencies to execute business and RBAC guards deterministically without I/O.
- **Frontend API Isolation:** MSW (`Frontend/src/test/mocks/server.ts`) intercepts HTTP calls cleanly in Vitest + jsdom, allowing per-test `server.use(...)` error injection (`401`, `409`, `400`) without requiring a live backend server.

---

## 11. Executing the Test Suites (Windows PowerShell)

### Backend Tests
```powershell
cd Backend
npm test                 # Run all 6 Jest suites sequentially
npm run test:coverage    # Run all suites with coverage report
```

### Frontend Tests & Build Check
```powershell
cd Frontend
npm test                 # Run all 8 Vitest files once
npm run test:coverage    # Run Vitest with V8 coverage report
npm run build            # Verify strict TypeScript (tsc -b) + Vite production bundle
```

---

## 12. Future Testing Roadmap

1. **Automated CI Pipeline:** Add GitHub Actions workflows to run Backend Jest, Frontend Vitest, and `npm run build` automatically on every pull request.
2. **End-to-End Browser Suite:** Add Playwright tests against the running full-stack app to automate cross-tab concurrent seat contention verification.
3. **Load & Concurrency Benchmarking:** Stress-test `/api/events/:id/book` and `/api/events/search` under high concurrent request volume.

---

## 13. Testing Summary

EventPass combines specification-driven design with layered TDD across both Backend and Frontend. With **6 passing Jest suites (52 tests, 93.31% statement coverage)** and **8 passing Vitest files (36 tests, 94.49% statement coverage)**—**88/88 passing assertions total**—critical invariants around RBAC, atomic seat locking, price/event snapshotting, and deleted-event refund notifications are verified end-to-end.
