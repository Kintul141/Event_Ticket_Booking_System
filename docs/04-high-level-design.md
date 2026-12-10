# 04 — High-Level Design

## 1. System Architecture

The application follows a client-server architecture: a React SPA (`Frontend/`) communicates over REST/JSON with a modular layered Express API (`Backend/`) backed by MongoDB Atlas.

```mermaid
flowchart LR
    Client["React + Vite + Tailwind SPA"] -->|HTTPS / REST + JWT| Routes["Express Routes"]
    Routes --> Middleware["Auth / RBAC Middleware"]
    Middleware --> Controllers["Controllers (HTTP Layer)"]
    Controllers --> Services["Services (Business Logic)"]
    Services --> Models["Mongoose Models"]
    Models --> DB[("MongoDB Atlas")]
```

---

## 2. Backend Layered Structure (`Backend/`)

```text
Backend/
├── src/
│   ├── config/          # Environment loading, database connection helper
│   ├── models/          # Mongoose schemas & indexes (User, Event, Booking)
│   ├── middleware/      # authenticate, authorizeRole, errorHandler, notFound
│   ├── services/        # Pure business logic (authService, eventService, bookingService)
│   ├── controllers/     # Thin HTTP handlers translating req -> service -> res
│   ├── routes/          # Express routers (/api/auth, /api/events, /api/bookings)
│   ├── utils/           # AppError classes, asyncHandler, password, jwt, validators
│   ├── scripts/         # Non-runtime utility scripts (e.g., seedAdmin.js)
│   ├── app.js           # Express app wiring (testable via Supertest without listening)
│   └── server.js        # Process entry point (connects DB, starts HTTP server)
├── tests/
│   ├── unit/            # Isolated unit tests for services & utilities
│   ├── integration/     # Supertest API tests against isolated test DB
│   └── helpers/         # Test DB lifecycle & auth fixture helpers
├── .env.example
├── jest.config.js
└── package.json
```

### Layer Responsibilities
- **Config (`src/config/`):** Validates required environment variables and manages MongoDB connection/disconnection cleanly.
- **Routes (`src/routes/`):** Maps HTTP verbs and URL paths to middleware chains and controller functions. Contains zero business logic.
- **Middleware (`src/middleware/`):** Cross-cutting concerns—JWT verification (`authenticate`), role checks (`authorizeRole`), 404 fallback, and centralized error formatting.
- **Controllers (`src/controllers/`):** Extracts `req.body`, `req.params`, `req.query`, and `req.user`, delegates to a service, and sends HTTP status + JSON response.
- **Services (`src/services/`):** Owns all business rules, validation invariants, price calculations, atomic database operations, and domain errors. Independent of Express `req`/`res`.
- **Models (`src/models/`):** Defines Mongoose schemas, field constraints, defaults, and database indexes.
- **Utils (`src/utils/`):** Reusable helpers (`AppError`, `asyncHandler`, `passwordUtils`, `jwtUtils`, `validationUtils`).

---

## 3. SOLID Principles Application

- **Single Responsibility Principle (SRP):** Controllers handle HTTP only; services handle business rules; utilities handle isolated operations (hashing, JWT, currency rounding); models define persistence schema.
- **Open/Closed Principle (OCP):** Centralized `AppError` hierarchy and `authorizeRole(...allowedRoles)` middleware allow adding new error types or role-protected routes without modifying existing middleware logic.
- **Liskov Substitution Principle (LSP):** Specialized error subclasses (`ValidationError`, `AuthenticationError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) all extend `AppError` and are handled uniformly by `errorHandler`.
- **Interface Segregation Principle (ISP):** Services expose focused method contracts (e.g., `bookingService.bookTickets`, `bookingService.cancelBooking`, `bookingService.getUserBookings`) rather than monolithic handlers.
- **Dependency Inversion Principle (DIP):** Services accept lightweight dependencies/repositories or use clean model abstractions and `app.js` stays decoupled from `server.js` DB boot, simplifying unit mocking and integration setup.

---

## 4. Database Design (Mongoose Schemas)

### 4.1 `User`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Auto-generated | Primary key |
| `name` | String | Required, trimmed, 2–100 chars | Display name |
| `email` | String | Required, unique, lowercase, trimmed | Indexed unique |
| `passwordHash` | String | Required, `select: false` | `bcrypt` hash |
| `role` | String | Enum `['User', 'Admin']`, default `'User'` | Public register restricted to `'User'` |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` | Audit timestamps |

### 4.2 `Event`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Auto-generated | Primary key |
| `eventCode` | String | Required, unique, trimmed, uppercase | Indexed unique |
| `name` | String | Required, trimmed | Event title |
| `venue` | String | Required, trimmed | Location/venue |
| `category` | String | Required, trimmed | e.g. `Concert`, `Conference`, `Sports`, `Theatre` |
| `eventDateTime` | Date | Required | UTC timestamp; indexed |
| `ticketPrice` | Number | Required, `min: 0` | Non-negative currency value |
| `availableSeats` | Number | Required, integer, `min: 0` | Decremented/restored atomically |
| `createdBy` | ObjectId | Ref `User`, optional/audit | Admin who created the event |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` | Audit timestamps |

**Indexes on `Event`:**
- Unique index on `eventCode`
- Index on `eventDateTime` (upcoming queries & date range filtering)
- Compound/supporting indexes on `category` and `ticketPrice`

### 4.3 `Booking`
| Field | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | Auto-generated | Primary key |
| `user` | ObjectId | Ref `User`, required | Indexed for `GET /api/bookings/me` |
| `event` | ObjectId | Ref `Event`, required | Indexed |
| `eventSnapshot` | Object | `{ eventCode, name, venue, eventDateTime, ticketPrice }` | Preserves display context at booking time |
| `quantity` | Number | Required, integer, `min: 1` | Tickets booked |
| `totalPrice` | Number | Required, `min: 0` | `ticketPrice * quantity` at booking time |
| `status` | String | Enum `['Confirmed', 'Cancelled']`, default `'Confirmed'` | Lifecycle state |
| `bookedAt` | Date | Default `Date.now` | Explicit booking timestamp |
| `cancelledAt` | Date | Default `null` | Populated on cancellation |
| `createdAt`, `updatedAt` | Date | Mongoose `timestamps: true` | Audit timestamps |

---

## 5. Error Handling Strategy

All controller functions are wrapped with `asyncHandler` and forward errors to a single `errorHandler` middleware:

```json
{
  "success": false,
  "message": "Clear human-readable error message"
}
```

- Operational errors (`AppError` subclasses) return their defined status code (`400`, `401`, `403`, `404`, `409`).
- Mongoose `CastError` (invalid ObjectId) maps to `400 Bad Request`.
- Mongoose duplicate-key error (`code === 11000`) maps to `409 Conflict`.
- Mongoose `ValidationError` maps to `400 Bad Request`.
- Unexpected server errors map to `500 Internal Server Error` without leaking stack traces in production.

---

## 6. Frontend High-Level Design (`Frontend/`)

```text
Frontend/src/
├── api/             # Axios instance with JWT interceptor + domain API modules
├── context/         # AuthContext (user session, login/logout, role helpers)
├── components/      # Reusable UI (Navbar, EventCard, SearchFilters, BookingCard, ProtectedRoute, Alerts, Spinner)
├── pages/           # LandingPage, RegisterPage, LoginPage, DashboardPage, MyBookingsPage, AdminDashboardPage, NotFoundPage
├── utils/           # Date/currency formatters & eligibility helpers
├── App.jsx          # Route definitions
└── main.jsx         # Application entry + Tailwind CSS
```
