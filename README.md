# Sweety - Blood Glucose Tracker

[![CI](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/actions/workflows/ci.yml)

Track up to 4 daily blood glucose readings (mg/dl) per user with strict server-side validation and daily, month-to-date, and previous-month reports.

Repository: https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker

## Tech stack
Node.js 22+, Express 4, PostgreSQL 15+ (`pg` raw SQL), React 18 (Vite), `react-router-dom`, `axios`, JWT, `bcrypt`, Vitest + Supertest, Docker.

## Prerequisites
- **Local setup:** Node.js 22+, PostgreSQL 15+
- **Docker setup:** Docker Desktop / Docker Compose v2

## Setup

### Option A: Run with Docker (recommended for quick review)
```bash
git clone https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker.git
cd Sweety-Blood-Glucose-Tracker
docker compose -f docker/docker-compose.yml up --build
```
- **Frontend UI:** http://localhost:5173
- **API health check:** http://localhost:4000/api/health
- **PostgreSQL (host port):** `localhost:5433` (database `sweety`; migrations in `server/db/migrations/` run automatically when the `server` container boots)

Stop or reset:
```bash
docker compose -f docker/docker-compose.yml down      # stop containers (keeps DB volume)
docker compose -f docker/docker-compose.yml down -v   # stop containers and wipe DB volume
```

### Option B: Run locally (Node.js + local PostgreSQL)
1. Clone the repo and create two databases (`sweety` and `sweety_test`) in PostgreSQL / pgAdmin 4:
   ```bash
   createdb sweety
   createdb sweety_test
   ```
2. Configure backend environment and run migrations:
   ```bash
   cd server
   cp .env.example .env   # set your PostgreSQL password and a long random JWT_SECRET
   npm install
   npm run migrate
   npm run dev            # API listening on http://localhost:4000
   ```
   *(Versioned SQL migrations in `server/db/migrations/` are tracked in `schema_migrations`. Vitest's `globalSetup` automatically runs them on `sweety_test` before `npm test`.)*
   *(Optional, development only: run `npm run seed:demo` inside `server/` to populate 60 days of deterministic sample data for `demo@sweety.test` / `Demo@1234`.)*
3. Start the React frontend in a second terminal:
   ```bash
   cd client
   npm install
   npm run dev            # UI listening on http://localhost:5173
   ```

## Running tests
```bash
cd server
npm test
```
Runs Vitest (`fileParallelism: false`) + Supertest against `TEST_DATABASE_URL` (`sweety_test`).

```bash
cd client
npm test
```
Runs Vitest + React Testing Library component and utility tests.

## API summary
All protected routes require `Authorization: Bearer <token>`. Error responses always follow `{ "error": { "code", "message", "field"? } }`.

| Endpoint | Auth | Description |
|---|---|---|
| `GET /api/health` | No | Health check (`{ status: "ok" }`) |
| `POST /api/auth/register` | No | Register `{ name, email, password }` → `201 { user, token }` |
| `POST /api/auth/login` | No | Login `{ email, password }` → `200 { user, token }` |
| `GET /api/auth/me` | Yes | Current authenticated user `{ user }` |
| `GET /api/readings` | Yes | List user's readings paginated (`?page=1&limit=20&date=YYYY-MM-DD`) → `{ data, page, limit, total, totalPages }` |
| `POST /api/readings` | Yes | Create reading `{ date, slot, value }` → `201` |
| `PUT /api/readings/:id` | Yes | Update own reading `{ date, slot, value }` → `200` |
| `DELETE /api/readings/:id` | Yes | Delete own reading → `204` |
| `GET /api/reports/daily?date=YYYY-MM-DD` | Yes | Daily stats + slot-ordered `readings` array |
| `GET /api/reports/month-to-date?date=YYYY-MM-DD` | Yes | 1st of month through selected date stats |
| `GET /api/reports/monthly?date=YYYY-MM-DD` | Yes | Whole previous calendar month stats |
| `GET /api/reports/chart?range=month-to-date\|previous-month&date=YYYY-MM-DD` | Yes | Ascending daily readings & 1-decimal averages for trend chart |

## Assumptions
1. **Auth:** JWT access token (7-day expiry) sent in `Authorization: Bearer <token>` and stored in `localStorage`.
2. **Email & Password:** Emails are trimmed and stored lowercase with a case-insensitive unique index; passwords must be at least 8 characters and are hashed with `bcrypt` (10 salt rounds).
3. **Dates:** Reading dates are plain calendar dates (`YYYY-MM-DD`) stored as PostgreSQL `DATE` without timezone (`pg` type parser 1082 keeps them as strings). "Today" is computed in `APP_TIMEZONE` (default `Asia/Kolkata`). Today is allowed; future dates are rejected.
4. **Slots:** Stored as `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER` and displayed with friendly labels.
5. **Values:** Whole integers `40–600` inclusive (`"Value must be between 40 and 600 mg/dl."`); blank triggers `"Please enter a glucose value."`.
6. **Validation order:** Required fields (`value`, `date`, `slot`), value rules, future date, max 4 readings per day (`409`), duplicate slot per day (`409`).
7. **Editing:** Changing date or slot re-runs all validation and cap/slot rules while excluding the reading being edited.
8. **Monthly report:** Always covers the full calendar month prior to the selected date's month (e.g., `2026-01-10` → `2025-12-01` to `2025-12-31`).
9. **Average & Empty periods:** `ROUND(AVG(value)::numeric, 1)` is computed in PostgreSQL and converted to a JavaScript number; empty periods (`count === 0`) return `null` for `highest`, `lowest`, and `average` (never `0` or `NaN`).
10. **User isolation:** Every readings and reports query filters by `user_id = $1`; accessing/modifying another user's reading ID returns `404` (not `403`) so IDs cannot be probed.
11. **Raw SQL:** Built directly with `pg` parameterized queries (`$1`, `$2`, ...) and no ORM.
12. **Pagination:** `GET /api/readings` returns `{ data, page, limit, total, totalPages }` (default `page=1`, `limit=20`, max `100`); requesting a page beyond `totalPages` returns `200` with `data: []`.
13. **Chart reference band:** The `70–180 mg/dl` reference band on the Reports chart is a general display aid only, not medical advice.

## Development workflow
This project was built incrementally using one branch and one reviewed pull request per feature, Conventional Commit messages, and squash merges onto `main`:
- [PR #1](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/1) (`chore/project-setup`): repository layout, `.gitignore`, `.env.example`, PR template, `docs/build/BUILD.md`
- [PR #2](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/2) (`feature/backend-foundation`): Express app, config, `pg` pool with `DATE` parser fix, schema & migrate script, health route
- [PR #3](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/3) (`feature/auth`): register, login, `/me`, JWT middleware, auth API tests
- [PR #4](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/4) (`feature/readings-crud`): readings CRUD, pure validator, date utils, unit & API tests
- [PR #5](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/5) (`feature/reports`): daily, month-to-date, and previous-month endpoints + date & report tests
- [PR #6](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/6) (`feature/frontend-auth`): React + Vite app, Axios API client, `AuthContext`, Login/Register, `ProtectedRoute`
- [PR #7](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/7) (`feature/frontend-readings`): `Readings` page, `ReadingForm`, `ReadingList`, inline server errors
- [PR #8](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/8) (`feature/frontend-reports`): `Reports` page, `ReportCard`, null-safe empty states
- [PR #9](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/9) (`feature/docker`): `docker/` Compose setup (PostgreSQL 16, API, Nginx-served React app)
- PR #10 (`docs/readme-final`): final README, full code review, and verification

Merged PR history: https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pulls?q=is%3Apr+is%3Aclosed

## What I would do with more time
- Store JWTs in `httpOnly` cookies with refresh-token rotation instead of `localStorage`.
- Add rate limiting on `/api/auth/login` and `/api/auth/register`.
- Add React Testing Library component tests and GitHub Actions CI for automated PR checks.
- Add pagination on `GET /api/readings` for long reading histories.

## Bonus done
- **Docker** (`PR #9`): full-stack Docker Compose setup (`postgres:16`, Node API, Nginx-served React client)
- **Versioned database migrations** (`PR #11`): transactional `server/db/migrations/*.sql` runner with `schema_migrations` tracking, Vitest + `globalSetup`
- **UI polish — shell, Day Rail & reading dialog** (`PR #12`): design tokens (`light`/`dark`), self-hosted Bricolage Grotesque & Atkinson Hyperlegible fonts, accessible mobile tab bar, Day Rail timeline, and native `<dialog>` add/edit modal
- **UI polish — Reports RangeBar, states & toasts** (`PR #13`): `RangeBar` visual summary, read-only Daily slot breakdown, skeleton loaders, network Retry actions, native `<dialog>` delete confirmation, and accessible `Toast` notifications
- **Pagination & demo seed** (`PR #14`): paginated `GET /api/readings` (`?page=&limit=`), `/history` page with URL search params, and dev-only `npm run seed:demo` (`demo@sweety.test` / `Demo@1234`)
- **Reports trend chart** (`PR #15`): `GET /api/reports/chart`, Recharts multi-slot `LineChart` with distinct marker shapes, `70–180 mg/dl` reference band, range toggle, and accessible table view
- **Frontend tests** (`PR #16`): Vitest + React Testing Library tests for `ReadingForm`, `ReportCard`, `ProtectedRoute`, `getErrorMessage`, and `toChartData`
- **GitHub Actions CI** (`chore/github-actions-ci`): automated `server-tests` (Postgres 16) and `client` (Vitest + Vite build) checks on PRs and pushes to `main`
