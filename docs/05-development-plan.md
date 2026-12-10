# 05 — Development Plan & TDD Workflow

## 1. Mandatory TDD Cycle (Red-Green-Refactor)

Every backend feature slice follows strict Test-Driven Development:

1. **RED:**
   - Understand the exact requirement and edge cases from the specifications.
   - Write failing unit and/or integration tests before writing production implementation.
   - Run Jest and confirm the tests fail for the expected reason (missing module, assertion failure, or unimplemented route).
   - Report the actual test failure output and wait for approval before proceeding to GREEN.
2. **GREEN:**
   - Write the minimum clean code necessary to make the new tests pass.
   - Re-run the relevant tests and the full existing suite to verify zero regressions.
3. **REFACTOR:**
   - Clean up duplication, enforce Single Responsibility and small functions, preserve clarity, and re-run all tests to confirm they stay green.
4. **COMMIT:**
   - Commit the verified vertical slice using a Conventional Commit message (`feat:`, `test:`, `refactor:`, `chore:`, `docs:`) with AI co-author attribution where applicable.

---

## 2. Testing Strategy

### 2.1 Test Layers
- **Unit Tests (`Backend/tests/unit/`):**
  - Password hashing & verification helpers
  - JWT signing & verification helpers
  - Validation, currency rounding, and search query builder helpers
  - Service business rules with mocked/stubbed persistence where isolated unit checks add clarity
- **Integration Tests (`Backend/tests/integration/`):**
  - Full HTTP request/response testing via Supertest against `app.js`
  - Connected to an **isolated test MongoDB database** (`MONGODB_URI_TEST` or `mongodb-memory-server`), completely separate from development/production databases
  - Covers authentication, RBAC (`User` vs `Admin`), event CRUD, duplicate `eventCode`, search/filter combinations, booking validation, concurrency (`Promise.all` overselling protection), price snapshot immutability, cancellation ownership, and seat restoration

### 2.2 Coverage Reporting
- Run Jest with `--coverage` after every major slice and before final submission.
- Verify unit + integration coverage across `src/services/`, `src/controllers/`, `src/middleware/`, and `src/utils/`.

---

## 3. Incremental Development Milestones

| Phase | Slice / Deliverable | Key Verification |
| --- | --- | --- |
| **Phase 0** | Repo hygiene, folder conventions (`docs/`, `Backend/`, `Frontend/`), `.gitignore` | Clean `git status` |
| **Phase 1** | Specification docs (`01`–`07`), ambiguity review & assumption sign-off | Approved specs & concurrency design |
| **Phase 2** | `Backend/` setup, `.env.example`, Express `app.js`/`server.js`, `AppError`, `errorHandler`, isolated test DB harness | Smoke/health test passes |
| **Phase 3A** | **TDD Slice 1 — Auth & RBAC:** `User` model, `register`, `login`, `authenticate`, `authorizeRole` | Auth unit + integration tests pass |
| **Phase 3B** | **TDD Slice 2 — Events & Seats:** `Event` model, Admin CRUD, `add-seats`, `GET /api/events`, `GET /api/events/search` | Event unit + integration tests pass |
| **Phase 3C** | **TDD Slice 3 — Bookings & Cancellation:** `Booking` model, atomic `book`, `bookings/me`, atomic `cancel`, concurrency test | Booking + race-condition tests pass |
| **Phase 3D** | Full backend Jest coverage check & refactoring pass | 100% passing suite + coverage report |
| **Phase 4** | **Frontend SPA:** Vite + React + Tailwind setup, API client, AuthContext, Landing/Auth/User/Bookings/Admin/404 pages | Manual E2E verification + `npm run build` |
| **Phase 5** | Root `README.md`, final test/build checks, Git history audit, push to GitHub | Clean repo & passing checks |
