# 06 — Authentication & Authorization Design

## 1. Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client (SPA / API Caller)
    participant R as Auth Routes & Controller
    participant S as Auth Service
    participant DB as MongoDB (User)

    C->>R: POST /api/auth/register { name, email, password }
    R->>S: registerUser(payload)
    S->>S: Reject if role != 'User' (if supplied) -> 403
    S->>DB: Check existing email -> 409 if exists
    S->>S: Hash password with bcrypt (saltRounds = 10)
    S->>DB: Save User with role = 'User'
    S->>S: Sign JWT { userId, role }
    S-->>R: { user (safe fields), token }
    R-->>C: 201 Created
```

---

## 2. Password Security
- Passwords are validated for minimum length ($\ge 6$ characters) before hashing.
- Hashing uses `bcrypt.hash(plainPassword, SALT_ROUNDS)` with `SALT_ROUNDS = 10`.
- `User.passwordHash` is configured with `select: false` in Mongoose so queries never accidentally return password hashes.
- Login uses `bcrypt.compare(plainPassword, user.passwordHash)` via `.select('+passwordHash')`.
- Invalid email and invalid password both return a generic `401 Unauthorized` (`"Invalid email or password"`) to avoid leaking whether an email exists.

---

## 3. JWT Token Structure & Verification

### Payload
```json
{
  "userId": "660f...",
  "role": "User",
  "iat": 1733800000,
  "exp": 1733886400
}
```

- Signed using `process.env.JWT_SECRET` (required at startup; missing secret fails fast).
- Expiration defaults to `24h` (`process.env.JWT_EXPIRES_IN || '24h'`).

### `authenticate` Middleware
1. Reads `Authorization` header; verifies `Bearer <token>` format.
2. Verifies token signature and expiry using `jwt.verify`.
3. Confirms the referenced user still exists in the database (or attaches `{ id, role, name, email }`) and assigns `req.user`.
4. Rejects missing, malformed, expired, or invalid tokens with `401 Unauthorized`.

---

## 4. Role-Based Access Control (RBAC)

### Public Registration Protection
- Public registration (`POST /api/auth/register`) strictly creates `'User'` accounts.
- If a caller supplies `role: 'Admin'` (or any value other than `'User'`), the service throws `ForbiddenError` (`403 Forbidden`), blocking privilege escalation explicitly.

### `authorizeRole(...allowedRoles)` Middleware
- Runs after `authenticate`.
- Checks `allowedRoles.includes(req.user.role)`.
- Returns `403 Forbidden` if the authenticated user does not hold a permitted role.

### Initial Admin Provisioning
- Admins are never registered via public HTTP routes.
- A standalone CLI script (`Backend/src/scripts/seedAdmin.js`) creates or updates an Admin user using environment variables (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).

---

## 5. Endpoint Access Control Matrix

| Endpoint | Public | Authenticated (`User`) | Authenticated (`Admin`) | Notes |
| --- | --- | --- | --- | --- |
| `POST /api/auth/register` | Allowed | Allowed | Allowed | Always creates `'User'` |
| `POST /api/auth/login` | Allowed | Allowed | Allowed | Issues JWT |
| `POST /api/events` | `401` | `403` | Allowed | Admin only |
| `GET /api/events` | `401` | Allowed | Allowed | Upcoming events |
| `GET /api/events/search` | `401` | Allowed | Allowed | Filtered events |
| `PUT /api/events/:id` | `401` | `403` | Allowed | Admin only |
| `DELETE /api/events/:id` | `401` | `403` | Allowed | Admin only |
| `POST /api/events/:id/add-seats` | `401` | `403` | Allowed | Admin only |
| `POST /api/events/:id/book` | `401` | Allowed | Allowed | Any authenticated user |
| `GET /api/bookings/me` | `401` | Allowed | Allowed | Own bookings only |
| `POST /api/bookings/:id/cancel` | `401` | Owner only (`403` otherwise) | Owner only (`403` otherwise) | Strictly creator of booking |
