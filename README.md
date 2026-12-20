# Sweety - Blood Glucose Tracker

[![CI](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Sweety is a full-stack blood glucose tracking web application built with Node.js, Express, PostgreSQL (`pg` raw SQL), and React (Vite). It allows authenticated users to log up to four daily blood glucose readings (mg/dl) across fixed time slots—Morning (fasting), After breakfast, After lunch, and After dinner—enforces strict server-side validation and per-user data isolation, and provides daily, month-to-date, and previous-month statistical summaries alongside an interactive trend chart and paginated reading history.

A complete end-to-end project report is available: [PDF](docs/report/Sweety_Blood_Glucose_Tracker.pdf) and [Markdown source](docs/report/PROJECT_REPORT.md).

## Table of Contents

- [Features checklist](#features-checklist)
- [Screenshots](#screenshots)
- [Tech stack and versions](#tech-stack-and-versions)
- [Quick start with Docker](#quick-start-with-docker)
- [Manual setup without Docker](#manual-setup-without-docker)
- [Environment variables](#environment-variables)
- [Project structure and request flow](#project-structure-and-request-flow)
- [Database design](#database-design)
- [API reference](#api-reference)
- [Business rules and validation](#business-rules-and-validation)
- [Assumptions](#assumptions)
- [Testing](#testing)
- [Problems we faced and how we solved them](#problems-we-faced-and-how-we-solved-them)
- [Bonus work](#bonus-work)
- [What I would do next](#what-i-would-do-next)
- [Maintenance guide](#maintenance-guide)
- [Development workflow](#development-workflow)
- [Documentation index](#documentation-index)
- [Author and licence](#author-and-licence)

---

## Features checklist

### Required features

| Feature | Status | Notes |
|---|---|---|
| User registration & login (`bcrypt` + JWT) | Done | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Strict per-user data isolation | Done | Every query filters by `user_id = $1`; cross-user access returns `404` |
| Add, view, edit, and delete readings | Done | Full CRUD via Day Rail, modal `<dialog>`, and History page |
| 4 daily meal/time slots | Done | `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER` |
| Server-side validation with inline UI errors | Done | Exact 5 validation messages, max 4/day, 1/slot/day, no future dates |
| Daily, Month-to-date, and Previous-month reports | Done | Highest, lowest, 1-decimal average, count, friendly empty states |
| Automated unit & API tests | Done | Vitest + Supertest against `sweety_test` |
| Documentation & setup instructions | Done | Root `README.md`, `docs/README.md`, and project report |

### Bonus features

| Feature | Status | Notes |
|---|---|---|
| Docker & Docker Compose stack | Done | PostgreSQL 16, Node 22 API, Nginx-served React client |
| Versioned SQL migrations | Done | Transactional `server/db/migrate.js` + `schema_migrations` table |
| UI polish (Day Rail, `<dialog>`, RangeBar, toasts, skeletons) | Done | Custom CSS tokens (`light`/`dark`), self-hosted accessible fonts |
| Paginated readings & `/history` page + dev demo seed | Done | `?page=&limit=`, URL query params, `npm run seed:demo` |
| Reports trend chart | Done | `GET /api/reports/chart`, Recharts `LineChart`, `70–180` band, table view |
| Frontend component & utility tests | Done | Vitest + React Testing Library (`ReadingForm`, `ReportCard`, `ProtectedRoute`) |
| GitHub Actions CI | Done | Automated `server-tests` (PostgreSQL 16) and `client` test + build |
| Redis report caching | Not implemented | Spec in [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) (Section 28) |
| **BullMQ daily reminder job** | **Not implemented** | Design notes in [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) (Section 29) |
| **Doctor role** | **Not implemented** | Design notes in [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) (Section 30) |

---

## Screenshots

| Login screen | Readings Day Rail |
|---|---|
| ![Login screen](docs/assets/screen1-login.png) | ![Readings Day Rail](docs/assets/screen2-readings-day-rail.png) |
| *Clean authentication panel with inline error support and password visibility toggle.* | *Four-slot Day Rail with date navigation, tabular values, and range status chips.* |

| Add/Edit dialog & validation | Reports summary cards |
|---|---|
| ![Add/Edit dialog validation](docs/assets/screen3-dialog-validation.png) | ![Reports summary cards](docs/assets/screen4-reports-cards.png) |
| *Native `<dialog>` form displaying server-returned inline validation messages.* | *Daily, Month-to-date, and Previous-month cards with `RangeBar` visualizers.* |

| Reports trend chart | Paginated History view |
|---|---|
| ![Reports trend chart](docs/assets/screen5-reports-chart.png) | ![History pagination](docs/assets/screen6-history-pagination.png) |
| *Multi-slot Recharts `LineChart` with distinct marker shapes and 70–180 mg/dl reference band.* | *Date-grouped reading history with URL-backed `?page=` pagination.* |

| Mobile Readings layout (390 px) |
|---|
| ![Mobile Readings layout](docs/assets/screen7-mobile-readings.png) |
| *Responsive 390 px mobile layout with bottom navigation tab bar and 44 px tap targets.* |

---

## Tech stack and versions

Verified from `server/package.json`, `client/package.json`, `.nvmrc`, `docker/`, and `.github/workflows/ci.yml`:

| Layer | Technology & Version | Purpose |
|---|---|---|
| Runtime | Node.js `22+` (`.nvmrc`: `22`, `node:22-slim`) | ES modules runtime for API and tooling |
| Backend framework | Express `^4.21.2` | REST API routing, JSON parsing, middleware |
| Database | PostgreSQL `16` (Docker/CI), `15+` supported; `pg` `^8.13.3` | Relational storage and parameterized raw SQL |
| Auth & security | `bcrypt` `^5.1.1`, `jsonwebtoken` `^9.0.2`, `cors` `^2.8.5` | Password hashing (10 rounds), Bearer JWTs, CORS |
| Config | `dotenv` `^16.4.7` | Loads `server/.env` consistently |
| Frontend | React `^18.3.1`, Vite `^5.4.11`, React Router `^6.28.0` | SPA UI, client routing, production bundling |
| HTTP & charts | Axios `^1.7.9`, Recharts `^3.11.3`, `lucide-react` `^1.94.0` | API client interceptors, trend chart, icons |
| Fonts | `@fontsource-variable/bricolage-grotesque`, `@fontsource/atkinson-hyperlegible` | Self-hosted display and high-legibility fonts |
| Testing | Vitest (`^3.0.0` server / `^3.2.7` client), Supertest `^7.0.0`, `@testing-library/react` `^16.3.3`, `jsdom` `^26.1.0` | Unit, API integration, and component tests |
| Containers & CI | Docker, Docker Compose v2, `nginx:alpine`, GitHub Actions | Reproducible stack and automated PR checks |

---

## Quick start with Docker

Prerequisites: **Docker Desktop** / **Docker Compose v2**.

1. Clone the repository and start all services (`db`, `server`, `client`):

   ```bash
   git clone https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker.git
   cd Sweety-Blood-Glucose-Tracker
   docker compose -f docker/docker-compose.yml up --build
   ```

2. Open the application:
   - **Frontend UI:** `http://localhost:5173`
   - **API health check:** `http://localhost:4000/api/health` (`{ "status": "ok" }`)
   - **PostgreSQL (host port):** `localhost:5433` (database `sweety`; host port `5433` avoids conflicting with a local PostgreSQL on `5432`)

   Migrations in `server/db/migrations/` run automatically when the `server` container boots (`npm run migrate && node src/index.js`).

3. **(Development only)** Seed 60 days of deterministic sample data for testing reports and charts:

   ```bash
   docker compose -f docker/docker-compose.yml exec server npm run seed:demo
   ```

   - **Demo account:** `demo@sweety.test` / `Demo@1234`
   - **Warning:** `seed:demo` is strictly for local development and evaluation. Never run it or leave demo credentials in a production environment (the script explicitly throws and aborts if `NODE_ENV=production`).

4. Stop or reset the stack:

   ```bash
   docker compose -f docker/docker-compose.yml down      # Stop containers (preserves DB volume)
   docker compose -f docker/docker-compose.yml down -v   # Stop containers and wipe DB volume
   ```

---

## Manual setup without Docker

Prerequisites: **Node.js 22+** and **PostgreSQL 15+**.

1. **Create the databases** (`sweety` for development, `sweety_test` for automated tests):

   ```bash
   createdb sweety
   createdb sweety_test
   ```

2. **Configure and start the backend (`server/`):**

   ```bash
   cd server
   cp .env.example .env
   # Edit .env with your PostgreSQL password and a long random JWT_SECRET
   npm install
   npm run migrate
   npm run dev
   ```

   The API listens on `http://localhost:4000`. *(Optional, development only: run `npm run seed:demo` inside `server/` to populate demo data for `demo@sweety.test` / `Demo@1234`.)*

3. **Start the frontend (`client/`) in a second terminal:**

   ```bash
   cd client
   npm install
   npm run dev
   ```

   The React app listens on `http://localhost:5173`.

4. **Run automated tests:**

   ```bash
   cd server && npm test
   cd client && npm test
   ```

   Vitest's `globalSetup` (`server/tests/helpers/globalSetup.js`) runs migrations on `sweety_test` automatically before server tests execute.

---

## Environment variables

Configured via `server/.env` (see `server/.env.example`), `server/src/config.js`, `client/src/api/client.js`, and `docker/docker-compose.yml`:

| Name | Required / Optional | Default | Purpose |
|---|---|---|---|
| `PORT` | Optional | `4000` | Port the Express HTTP server listens on |
| `DATABASE_URL` | Required (dev/prod) | `""` (`postgres://postgres:password@localhost:5432/sweety` in `.env.example`) | PostgreSQL connection URI for application data |
| `TEST_DATABASE_URL` | Required for server tests | `""` (`postgres://postgres:password@localhost:5432/sweety_test` in `.env.example`) | PostgreSQL connection URI used when `NODE_ENV=test` or `VITEST` is active |
| `JWT_SECRET` | Required | `""` (`dev-secret-change-me` fallback in Docker Compose only) | HMAC secret used to sign and verify Bearer JWTs |
| `JWT_EXPIRES_IN` | Optional | `7d` | Expiration duration passed to `jsonwebtoken` |
| `APP_TIMEZONE` | Optional | `Asia/Kolkata` | IANA timezone used to compute "today" for future-date checks and default report dates |
| `CLIENT_ORIGIN` | Optional | `http://localhost:5173` | Allowed origin configured in Express `cors()` middleware |
| `NODE_ENV` | Optional | `development` | Runtime mode (`development`, `test`, `production`); `seed:demo` refuses `production` |
| `VITE_API_URL` | Optional (client build/dev) | `http://localhost:4000/api` | Base URL baked into Vite client requests via Axios |

---

## Project structure and request flow

```text
Sweety-Blood-Glucose-Tracker/
├── .github/workflows/ci.yml      # GitHub Actions CI (server-tests + client)
├── .nvmrc                        # Pinned Node.js major version (22)
├── LICENSE                       # MIT Licence
├── README.md                     # Project overview, setup, API, maintenance
├── docker/
│   ├── docker-compose.yml        # db (postgres:16), server, client services
│   ├── server.Dockerfile         # Node 22 slim API image (runs migrate then server)
│   ├── client.Dockerfile         # Multi-stage Vite build + nginx:alpine
│   └── nginx.conf                # SPA try_files fallback to /index.html
├── docs/
│   ├── README.md                 # Documentation index
│   ├── assets/                   # UI screenshots (screen1-7) & report diagrams (fig1-2)
│   ├── build/                    # BUILD.md & BUILD_EXTENDED.md specifications
│   ├── design/                   # skills.md & UI_DESIGN_PLAN.md
│   └── report/                   # PROJECT_REPORT.md, build_report.py, PDF report
├── server/
│   ├── .env.example              # Environment template
│   ├── package.json              # Express, pg, bcrypt, jwt, vitest, supertest
│   ├── vitest.config.js          # Node test env, globalSetup, fileParallelism: false
│   ├── db/
│   │   ├── migrate.js            # Transactional SQL migration runner
│   │   ├── seed-demo.js          # Dev-only deterministic 60-day demo seeder
│   │   └── migrations/001_initial.sql
│   ├── src/
│   │   ├── app.js / index.js     # Express app assembly & HTTP listener
│   │   ├── config.js / constants.js / db.js
│   │   ├── controllers/          # authController, readingController, reportController
│   │   ├── middleware/           # auth.js (JWT), errorHandler.js
│   │   ├── routes/               # authRoutes, readingRoutes, reportRoutes
│   │   ├── services/             # authService, readingService, reportService
│   │   ├── utils/                # AppError.js, dates.js
│   │   └── validators/           # readingValidator.js
│   └── tests/                    # 6 Vitest unit & Supertest API test suites + helpers/
└── client/
    ├── index.html
    ├── package.json              # React 18, Vite, Recharts, Vitest, RTL
    ├── vite.config.js            # Dev port 5173 & jsdom test config
    └── src/
        ├── App.jsx / main.jsx / constants.js
        ├── api/client.js         # Axios instance, Bearer header, 401 handler
        ├── components/           # ConfirmDialog, ErrorMessage, Navbar, ProtectedRoute,
        │                         # RangeBar, ReadingForm, ReadingsChart, ReportCard, SlotRow, Toast
        ├── context/              # AuthContext.jsx, ToastContext.jsx
        ├── pages/                # Login, Register, Readings, History, Reports
        ├── styles/               # tokens.css, base.css (+ ../styles.css)
        ├── test/                 # 4 Vitest + RTL test suites + setup.js
        └── utils/dates.js        # Local calendar formatting & date shifting
```

### Request flow

Every API request follows **`route -> controller -> service -> db`**:

1. **Routes** (`server/src/routes/*`) map endpoints and attach `requireAuth` (`server/src/middleware/auth.js`) on protected resources.
2. **Controllers** (`server/src/controllers/*`) extract `req.body`, `req.query`, `req.params`, and `req.user.id`, invoke the service inside `try/catch`, and forward errors via `next(err)`.
3. **Services** (`server/src/services/*`) run pure validators (`readingValidator.js`), date helpers (`dates.js`), business rules (`ensureDayAndSlotRules`), and parameterized SQL (`$1`, `$2`, ...) via `pool.query`.
4. **Error middleware** (`server/src/middleware/errorHandler.js`) normalizes `AppError` instances, malformed JSON `SyntaxError` payloads (`400 INVALID_JSON`), and unexpected errors (`500 INTERNAL_ERROR`) into a single JSON envelope.

---

## Database design

Defined in `server/db/migrations/001_initial.sql` and tracked by `server/db/migrate.js`:

### Tables

1. **`users`**
   - `id SERIAL PRIMARY KEY`
   - `name VARCHAR(100) NOT NULL`
   - `email VARCHAR(255) NOT NULL`
   - `password_hash TEXT NOT NULL`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - **Index:** `users_email_unique` — `UNIQUE INDEX ON users (lower(email))` enforces case-insensitive email uniqueness.

2. **`readings`**
   - `id SERIAL PRIMARY KEY`
   - `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`
   - `reading_date DATE NOT NULL`
   - `slot TEXT NOT NULL CHECK (slot IN ('MORNING_FASTING','AFTER_BREAKFAST','AFTER_LUNCH','AFTER_DINNER'))`
   - `value INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600)`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - **Constraint:** `one_reading_per_slot_per_day UNIQUE (user_id, reading_date, slot)` prevents duplicate slots per day even under concurrent writes.
   - **Index:** `readings_user_date ON readings (user_id, reading_date)` accelerates per-user daily, range, and pagination queries.

3. **`schema_migrations`** (created automatically by `server/db/migrate.js`)
   - `name TEXT PRIMARY KEY`
   - `applied_at TIMESTAMPTZ NOT NULL DEFAULT now()`

### How migrations run

`server/db/migrate.js` scans `server/db/migrations/*.sql` in lexicographical order, queries `schema_migrations`, and executes each unapplied `.sql` file inside an explicit `BEGIN` / `COMMIT` transaction (rolling back and exiting non-zero on failure). It runs via:
- `npm run migrate` (local manual setup and GitHub Actions CI)
- Docker `server` container startup (`CMD ["sh", "-c", "npm run migrate && node src/index.js"]`)
- Vitest `globalSetup` (`server/tests/helpers/globalSetup.js`) before every `npm test` run against `sweety_test`.

---

## API reference

All endpoints are rooted at `/api`. Protected routes require `Authorization: Bearer <token>`.

### Standard envelopes

**Error response envelope** (used for all `4xx`/`5xx` errors):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Value must be between 40 and 600 mg/dl.",
    "field": "value"
  }
}
```

- `field` is included for field-level validation/conflict errors and omitted for general errors.
- Global error responses: `400 INVALID_JSON` (`"Request body must be valid JSON."`), `401 UNAUTHORIZED` (`"Authentication required."` or `"Invalid or expired token."`), `404 NOT_FOUND` (`"Route not found."`), `500 INTERNAL_ERROR` (`"Something went wrong. Please try again."`).

**Pagination envelope** (`GET /api/readings`):

```json
{
  "data": [
    {
      "id": 7,
      "date": "2026-10-15",
      "slot": "MORNING_FASTING",
      "slotLabel": "Morning (fasting)",
      "value": 96
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 57,
  "totalPages": 3
}
```

### Health & Auth

| Method & Path | Auth | Request Body | Success Response | Error Responses |
|---|---|---|---|---|
| `GET /api/health` | No | — | `200 { "status": "ok" }` | — |
| `POST /api/auth/register` | No | `{ name, email, password }` | `201 { user: { id, name, email }, token }` | `400 VALIDATION_ERROR` (`name`, `email`, `password`), `409 CONFLICT` (`"An account with this email already exists."`) |
| `POST /api/auth/login` | No | `{ email, password }` | `200 { user: { id, name, email }, token }` | `400 VALIDATION_ERROR` (`email`, `password`), `401 INVALID_CREDENTIALS` (`"Invalid email or password."`) |
| `GET /api/auth/me` | Yes | — | `200 { user: { id, name, email } }` | `401 UNAUTHORIZED` |

### Readings

| Method & Path | Auth | Parameters / Body | Success Response | Error Responses |
|---|---|---|---|---|
| `GET /api/readings` | Yes | Query: `page` (default `1`), `limit` (default `20`, max `100`), optional `date=YYYY-MM-DD` | `200 { data, page, limit, total, totalPages }` | `400 VALIDATION_ERROR` (`date`, `page`, `limit`), `401 UNAUTHORIZED` |
| `POST /api/readings` | Yes | Body: `{ date, slot, value }` | `201 { id, date, slot, slotLabel, value }` | `400 VALIDATION_ERROR`, `409 MAX_READINGS_PER_DAY` / `DUPLICATE_SLOT`, `401 UNAUTHORIZED` |
| `PUT /api/readings/:id` | Yes | Param: `id`; Body: `{ date, slot, value }` | `200 { id, date, slot, slotLabel, value }` | `400 VALIDATION_ERROR`, `404 NOT_FOUND` (`"Reading not found."`), `409 MAX_READINGS_PER_DAY` / `DUPLICATE_SLOT`, `401 UNAUTHORIZED` |
| `DELETE /api/readings/:id` | Yes | Param: `id` | `204` (empty body) | `404 NOT_FOUND` (`"Reading not found."`), `401 UNAUTHORIZED` |

### Reports

If `?date` is omitted or empty on any report endpoint, it defaults to today in `APP_TIMEZONE` (`Asia/Kolkata`).

| Method & Path | Auth | Query Parameters | Success Response | Error Responses |
|---|---|---|---|---|
| `GET /api/reports/daily` | Yes | `date=YYYY-MM-DD` (optional) | `200 { type: "daily", from, to, count, highest, lowest, average, readings }` | `400 VALIDATION_ERROR` (`"Please select a valid date."`), `401 UNAUTHORIZED` |
| `GET /api/reports/month-to-date` | Yes | `date=YYYY-MM-DD` (optional) | `200 { type: "month-to-date", from, to, count, highest, lowest, average }` | `400 VALIDATION_ERROR` (`"Please select a valid date."`), `401 UNAUTHORIZED` |
| `GET /api/reports/monthly` | Yes | `date=YYYY-MM-DD` (optional) | `200 { type: "monthly", from, to, count, highest, lowest, average }` | `400 VALIDATION_ERROR` (`"Please select a valid date."`), `401 UNAUTHORIZED` |
| `GET /api/reports/chart` | Yes | `range=month-to-date\|previous-month` (default `month-to-date`), `date=YYYY-MM-DD` (optional) | `200 { range, from, to, points: [{ date, readings, average }] }` | `400 VALIDATION_ERROR` (`range` or `date`), `401 UNAUTHORIZED` |

---

## Business rules and validation

Reading validation runs in a fixed order in `server/src/validators/readingValidator.js` (pure checks) followed by `server/src/services/readingService.js` (`ensureDayAndSlotRules`):

| Order | Rule | HTTP Status & Code | `field` | Exact Error Message |
|---|---|---|---|---|
| 1 | `value` missing or blank | `400 VALIDATION_ERROR` | `value` | `Please enter a glucose value.` |
| 2 | `date` missing or invalid calendar `YYYY-MM-DD` | `400 VALIDATION_ERROR` | `date` | `Please select a date.` |
| 3 | `slot` missing or not in the 4 allowed slots | `400 VALIDATION_ERROR` | `slot` | `Please select a time slot.` |
| 4 | `value` not a whole integer `40–600` inclusive | `400 VALIDATION_ERROR` | `value` | `Value must be between 40 and 600 mg/dl.` |
| 5 | `date > today` in `APP_TIMEZONE` | `400 VALIDATION_ERROR` | `date` | `Date cannot be in the future.` |
| 6 | User already has 4 readings on `date` | `409 MAX_READINGS_PER_DAY` | `date` | `You can add only 4 readings per day.` |
| 7 | User already has a reading for `slot` on `date` | `409 DUPLICATE_SLOT` | `slot` | `You already have an <SlotLabel> reading for this date.` |

*Editing (`PUT /api/readings/:id`)* runs the exact same checks while passing `excludeReadingId` so updating an existing reading on a full 4-reading day succeeds unless it moves into an already-full target day or taken slot.

### Monthly report definition & worked example

- **Monthly report** always means the **full previous calendar month** prior to the selected date's month (`getPreviousMonthRange` in `server/src/utils/dates.js`).
- **Worked example for `2026-10-15` (`15 Oct 2026`):**
  - **Daily (`GET /api/reports/daily?date=2026-10-15`):** `from: "2026-10-15"`, `to: "2026-10-15"` (plus slot-ordered `readings` array).
  - **Month-to-date (`GET /api/reports/month-to-date?date=2026-10-15`):** `from: "2026-10-01"`, `to: "2026-10-15"`.
  - **Monthly / Previous month (`GET /api/reports/monthly?date=2026-10-15`):** `from: "2026-09-01"`, `to: "2026-09-30"`.
- Edge cases verified in `server/tests/dates.test.js`: January rolls back to December of the previous year (`2026-01-10` → `2025-12-01` to `2025-12-31`), and leap-year February uses 29 days (`2028-03-05` → `2028-02-01` to `2028-02-29`).

---

## Assumptions

1. **Auth:** JWT access token (7-day expiry) is sent in `Authorization: Bearer <token>` and stored in `localStorage`. (Acceptable for an assignment; production deployments would prefer `httpOnly` cookies with refresh-token rotation.)
2. **Email & password:** Emails are trimmed and stored lowercase with a case-insensitive unique index; passwords must be at least 8 characters and are hashed with `bcrypt` (`SALT_ROUNDS = 10`).
3. **Dates & timezone:** Reading dates are plain calendar dates (`YYYY-MM-DD`) stored as PostgreSQL `DATE` without timezone (`pg` type parser `1082` keeps them as strings). "Today" is computed in `APP_TIMEZONE` (default `Asia/Kolkata`). Today is allowed; future dates are rejected.
4. **Slots:** Stored as `MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER` and displayed as `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
5. **Values:** Whole integers `40–600` inclusive (`"Value must be between 40 and 600 mg/dl."`); blank triggers `"Please enter a glucose value."`.
6. **Validation order:** Required fields (`value`, `date`, `slot`), integer `40–600` rule, future date check, max 4 readings per day (`409`), duplicate slot per day (`409`).
7. **Editing:** Changing date or slot re-runs all validation and cap/slot rules while excluding the reading being edited.
8. **Monthly report:** Always covers the full calendar month prior to the selected date's month.
9. **Average & empty periods:** `ROUND(AVG(value)::numeric, 1)` is computed in PostgreSQL and converted to a JavaScript `Number`; empty periods (`count === 0`) return `null` for `highest`, `lowest`, and `average` (never `0` or `NaN`).
10. **User isolation:** Every readings and reports query filters by `user_id = $1`; accessing, editing, or deleting another user's reading ID returns `404` (not `403`) so IDs cannot be probed.
11. **No ORM:** All database queries use `pg` parameterized raw SQL (`$1`, `$2`, ...).
12. **Pagination:** `GET /api/readings` defaults to `page=1`, `limit=20` (max `100`). Empty datasets return `totalPages: 0`, and requesting a `page` beyond `totalPages` returns `200` with `data: []`.
13. **Chart & status reference band:** The `70–180 mg/dl` reference band on the Reports chart and the `Below range` / `In range` / `Above range` status chips are general display aids only, **not medical advice**.

---

## Testing

### Commands

```bash
# Server unit + PostgreSQL API integration tests (requires TEST_DATABASE_URL / sweety_test)
cd server
npm test

# Client unit + React Testing Library component tests
cd client
npm test

# Client production bundle check
cd client
npm run build
```

### Verified test results (2026-12-20)

| Suite | Command | Scope | Result (2026-12-20) |
|---|---|---|---|
| Server (`server/tests/`) | `cd server && npm test` | 6 files: `auth.api.test.js`, `dates.test.js`, `migrate.test.js`, `readingValidator.test.js`, `readings.api.test.js`, `reports.api.test.js` | **6/6 files, 42/42 tests passed** |
| Client (`client/src/test/`) | `cd client && npm test` | 4 files: `ProtectedRoute.test.jsx`, `ReadingForm.test.jsx`, `ReportCard.test.jsx`, `utils.test.js` | **4/4 files, 13/13 tests passed** |
| Client build | `cd client && npm run build` | Vite production bundle + CSS + fonts | **Passed** |

### What is not covered

- End-to-end browser automation tests (e.g., Playwright or Cypress against the live stack).
- Unimplemented bonus features: Redis caching, BullMQ reminder worker, and Doctor role endpoints/views.

---

## Problems we faced and how we solved them

### 1. Calendar date-format & timezone off-by-one issue

- **Symptom:** PostgreSQL `DATE` values can shift backward or forward by one day when converted to JavaScript `Date` objects in local timezones (e.g., `Asia/Kolkata` UTC+05:30 vs UTC), and early local setup required deciding what "today" means when browser, server, and database clocks differ.
- **Cause:** `node-postgres` (`pg`) parses PostgreSQL `DATE` (OID `1082`) into a midnight local JS `Date` by default, while client-side `new Date("2026-10-15")` parses ISO date-only strings as UTC midnight—shifting backwards in negative UTC offsets or serializing unevenly.
- **How we found it:** Identified during backend foundation design (`docs/build/BUILD.md` Section 4) and verified with boundary tests in `dates.test.js` and `reports.api.test.js`.
- **Fix:** Registered `pg.types.setTypeParser(1082, (value) => value)` in `server/src/db.js` so `DATE` columns stay plain `'YYYY-MM-DD'` strings; standardized server "today" calculation on `APP_TIMEZONE` using `Intl.DateTimeFormat('en-CA', ...)` in `server/src/utils/dates.js`; and implemented local-part date helpers (`parseLocalDate`, `shiftDateString`, `formatDisplayDate`) in `client/src/utils/dates.js`.
- **Lesson:** Treat calendar dates as timezone-less `'YYYY-MM-DD'` strings end-to-end, and configure the timezone explicitly where "today" must be evaluated.

### 2. Node 20 CI failure and standardizing on Node 22

- **Symptom:** When GitHub Actions CI was added in PR `#17`, the `client` job failed on `ubuntu-latest` under Node 20 during `vitest run`.
- **Cause:** `client/package-lock.json` resolved `jsdom@31.3.0` and transitive `undici@8.14.1`, which required Node 22+ runtime APIs that were absent on Node 20 CI runners.
- **How we found it:** CI failure logs on PR `#17` (`chore/github-actions-ci`) immediately after adding `.github/workflows/ci.yml`.
- **Fix:** First pinned `jsdom` to `^26.1.0` in `client/package.json` (commit `e1cc4e0`), then standardized `.github/workflows/ci.yml`, `docker/server.Dockerfile`, `docker/client.Dockerfile`, and `.nvmrc` on **Node 22** (commit `43f8d9e`).
- **Lesson:** Pin the Node.js major version across `.nvmrc`, Dockerfiles, and CI workflows so local development, containers, and CI never drift.

### 3. Browser native tooltips & jsdom `HTMLDialogElement.showModal`

- **Symptom:** Browsers showed native `"Please fill out this field"` tooltips instead of Sweety's exact server validation messages, and Vitest + jsdom threw errors because `HTMLDialogElement.prototype.showModal` was not implemented in jsdom.
- **Cause:** `<form>` elements had `required` / `min` / `max` attributes for semantics without `noValidate`, and jsdom does not natively implement `<dialog>.showModal()` / `.close()`.
- **How we found it:** Testing empty/invalid submissions in the browser and running `ReadingForm.test.jsx` in Vitest.
- **Fix:** Added `noValidate` on forms (`ReadingForm.jsx`, `SlotRow.jsx`, `Login.jsx`, `Register.jsx`) so submissions always reach the API and render exact server errors; added a minimal `showModal` / `close` polyfill in `client/src/test/setup.js`.
- **Lesson:** Pair `noValidate` with server-driven inline error messages, and verify browser DOM APIs like `<dialog>` in your jsdom test setup early.

### 4. One-shot `schema.sql` vs versioned migrations & local port 5432 conflict

- **Symptom:** Mounting `schema.sql` into `/docker-entrypoint-initdb.d` only runs once on an empty volume (requiring `down -v` and data loss on schema changes), and mapping Docker Postgres to `5432:5432` failed when a local PostgreSQL service already occupied port `5432`.
- **Cause:** Docker Postgres skips init scripts on existing volumes, and host port `5432` conflicts are common on developer machines.
- **How we found it:** During Docker Compose testing (`PR #9`) and planning future schema evolution (`PR #11`).
- **Fix:** Mapped Docker Postgres host port to `5433:5432` in `docker/docker-compose.yml` (`PR #9`), and replaced `schema.sql` with transactional `server/db/migrate.js`, `server/db/migrations/001_initial.sql`, `schema_migrations`, Docker `CMD ["sh", "-c", "npm run migrate && node src/index.js"]`, and Vitest `globalSetup` (`PR #11`).
- **Lesson:** Use idempotent, transactional migrations from day one and avoid colliding with default local database ports.

### 5. Inline Day Rail slot entry vs locked accessible form labels

- **Symptom:** Adding quick inline entry/editing inside `SlotRow.jsx` risked duplicating or breaking the locked accessible labels (`Date`, `Time slot`, `Glucose value (mg/dl)`) tested by `ReadingForm.test.jsx`.
- **Cause:** Two date inputs (`Go to day` on the Readings header and `Date` inside `ReadingForm`) and four inline slot inputs could easily create ambiguous `getByLabelText` matches or drop date/slot editing capability.
- **How we found it:** During UI polish (`PR #12` & `PR #13`) while reviewing accessibility and RTL selectors.
- **Fix:** Kept the header date picker labelled `"Go to day"`, gave each inline input a slot-specific `visually-hidden` label (`Glucose value (mg/dl) for <label>`), added a `"Change date/slot"` button to open the full `<dialog>` when needed, and kept `ReadingForm` labels strictly unchanged.
- **Lesson:** Lock accessible control names early and scope inline controls cleanly so speed enhancements never regress accessibility or tests.

### 6. Paginated `GET /api/readings` breaking shape & Recharts zero-height collapse

- **Symptom:** Changing `GET /api/readings` from a bare array to `{ data, page, limit, total, totalPages }` breaks existing callers, and Recharts `ResponsiveContainer` renders at `0px` height if its parent has no explicit height.
- **Cause:** Frontend `Readings.jsx` and `readings.api.test.js` originally expected an array, while `ResponsiveContainer width="100%" height="100%"` requires a non-zero parent height.
- **How we found it:** During PR `#14` (`feature/pagination`) and PR `#15` (`feature/reports-chart`) implementation.
- **Fix:** Updated the API, `Readings.jsx` (`data.data`), and `readings.api.test.js` atomically in PR `#14`; set explicit CSS heights on `.chart-wrapper` (`240px` mobile, `320px` at `>= 640px`) in `client/src/styles.css` in PR `#15`.
- **Lesson:** Ship breaking API envelope changes together with all consumers in the same PR, and always wrap `ResponsiveContainer` in an explicitly sized container.

---

## Bonus work

### Implemented bonuses

- **Docker full-stack setup** ([PR #9](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/9)): `docker/docker-compose.yml`, `docker/server.Dockerfile`, `docker/client.Dockerfile`, `docker/nginx.conf`, `.dockerignore`.
- **Versioned database migrations** ([PR #11](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/11)): transactional `server/db/migrate.js`, `server/db/migrations/001_initial.sql`, `schema_migrations`, Vitest `globalSetup`, and `migrate.test.js`.
- **UI polish — shell, Day Rail & reading `<dialog>`** ([PR #12](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/12)): light/dark CSS tokens (`tokens.css`), self-hosted Bricolage Grotesque & Atkinson Hyperlegible fonts, accessible mobile tab bar, Day Rail `SlotRow` timeline, and native `<dialog>` `ReadingForm`.
- **UI polish — Reports RangeBar, inline entry & states** ([PR #13](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/13)): `RangeBar`, read-only daily breakdown, inline slot add/edit on Day Rail, `ConfirmDialog`, `Toast` notifications, skeleton loaders, and network `Retry` banners.
- **Pagination & dev demo seed** ([PR #14](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/14)): paginated `GET /api/readings` (`?page=&limit=&date=`), `/history` page with URL query-param pagination, and dev-only `server/db/seed-demo.js` (`demo@sweety.test` / `Demo@1234`).
- **Reports trend chart** ([PR #15](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/15)): `GET /api/reports/chart`, `ReadingsChart` with per-slot lines and distinct marker shapes, `70–180 mg/dl` reference band, range toggle, and accessible table view.
- **Frontend tests** ([PR #16](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/16)): Vitest + React Testing Library suites for `ReadingForm`, `ReportCard`, `ProtectedRoute`, `getErrorMessage`, and `toChartData`.
- **GitHub Actions CI** ([PR #17](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/17)): `.github/workflows/ci.yml` running `server-tests` (PostgreSQL 16) and `client` (`npm test` + `npm run build`) on Node 22.

### Not implemented (documented specs only)

- **Redis report caching:** Not implemented; design notes are in [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) (Section 28).
- **BullMQ daily reminder job:** **Not implemented**; design notes for the `reminders` queue, `findUsersMissingReadings`, and `worker.js` are in [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) (Section 29).
- **Doctor role:** **Not implemented**; design notes for `002_doctor_role.sql`, `doctor_patients`, `requireRole`, and read-only patient reports are in [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) (Section 30).

---

## What I would do next

1. **Implement remaining extended features:** Add Redis caching, the BullMQ daily reminder worker, and the read-only Doctor role per `docs/build/BUILD_EXTENDED.md` Sections 28–30.
2. **Add Playwright end-to-end tests:** Exercise full register → log reading → inline edit → delete → reports chart → pagination flows against the Docker Compose stack in CI.
3. **Harden authentication & API abuse protection:** Move JWTs from `localStorage` into `httpOnly` + `SameSite` cookies with refresh-token rotation, and add rate limiting on `/api/auth/login` and `/api/auth/register`.
4. **Add CSV/PDF export & optional reading notes:** Let users export date-ranged logs for clinician visits and attach brief meal/medication context notes.
5. **Production Docker & security hardening:** Run containers as non-root users, terminate TLS via a reverse proxy, add `helmet` security headers, and enforce `NODE_ENV=production` secret validation at startup.
6. **Run a full accessibility & screen-reader audit:** Validate keyboard focus order, `<dialog>` announcements, and high-contrast / dark-mode compliance with NVDA/VoiceOver and axe-core.

---

## Maintenance guide

### Routine dependency & security checks (monthly)

```bash
cd server && npm outdated && npm audit
cd client && npm outdated && npm audit
```

### Adding a new database migration

1. Create a sequentially numbered SQL file in `server/db/migrations/` (for example, `002_add_notes.sql`) using idempotent statements where practical.
2. Apply locally with `cd server && npm run migrate`, or rebuild/restart the Docker `server` container.
3. Verify `schema_migrations` records the new filename and add a test case in `server/tests/migrate.test.js`.

### Database backup and restore (Docker)

```bash
# Backup sweety database from the running db container
docker compose -f docker/docker-compose.yml exec -T db pg_dump -U postgres sweety > backup.sql

# Restore into sweety database
docker compose -f docker/docker-compose.yml exec -T db psql -U postgres -d sweety < backup.sql
```

### Rotating `JWT_SECRET`

1. Generate a new cryptographically random secret (at least 32+ random bytes).
2. Update `JWT_SECRET` in `server/.env` (or your container environment/secret manager) and restart the `server` process/container.
3. Existing active tokens signed with the old secret immediately fail verification (`401`), prompting users to log in again.

### CI checks

Every pull request and push to `main` triggers `.github/workflows/ci.yml`:
- `server-tests`: provisions `postgres:16` (`sweety_test`), installs on Node 22, runs `npm run migrate` and `npm test`.
- `client`: installs on Node 22, runs `npm test` and `npm run build`.

### Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Port conflict on `5433`, `4000`, or `5173` | Another local PostgreSQL, API, or Vite instance is bound to the port | Stop the conflicting service or remap the host port in `docker/docker-compose.yml` (keep `CLIENT_ORIGIN` / `VITE_API_URL` in sync) |
| `getaddrinfo ENOTFOUND db` | Local `server/.env` uses `@db:5432` instead of `@localhost:5432` (or `:5433`) | Use `localhost` outside Docker; `db` is only resolvable inside the Docker Compose network |
| CORS error in browser | `CLIENT_ORIGIN` does not match the browser origin | Set `CLIENT_ORIGIN=http://localhost:5173` (exact scheme, host, and port) |
| Unexpected `401` redirect to `/login` | Expired/invalid JWT or `JWT_SECRET` rotated | Log in again; confirm `JWT_SECRET` is identical across server restarts |
| Date appears shifted by 1 day | PostgreSQL `DATE` converted to local `Date` or wrong `APP_TIMEZONE` | Ensure `pg.types.setTypeParser(1082, v => v)` in `server/src/db.js` stays intact and `APP_TIMEZONE` matches your expected region |

### Health data privacy & developer onboarding

- **Health data privacy:** Sweety stores personal glucose measurements (`readings`) and user emails. Never log request bodies or health values to stdout in production, never run `seed:demo` in production, and perform a formal privacy/compliance review (encryption at rest, TLS in transit, audit logging, retention policy) before hosting real patient data.
- **5-step developer onboarding:**
  1. Clone the repository and check `.nvmrc` (Node 22).
  2. Start the stack with `docker compose -f docker/docker-compose.yml up --build` (or create `sweety` & `sweety_test` locally).
  3. Optionally run `seed:demo` in development and sign in as `demo@sweety.test` / `Demo@1234`.
  4. Run `cd server && npm test` and `cd client && npm test` to confirm a green baseline.
  5. Read `docs/build/BUILD.md` and `docs/design/skills.md` before opening a feature branch.

---

## Development workflow

Sweety was built incrementally using **one branch and one reviewed pull request per feature**, **Conventional Commits**, and **squash merges** onto `main`:

- [PR #1](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/1) (`chore/project-setup`): folder layout, `.gitignore`, `.env.example`, PR template, `docs/build/BUILD.md`
- [PR #2](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/2) (`feature/backend-foundation`): Express app, config, `pg` pool with `DATE` parser fix, schema & migrate script, health route
- [PR #3](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/3) (`feature/auth`): register, login, `/me`, JWT middleware, auth API tests
- [PR #4](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/4) (`feature/readings-crud`): readings CRUD, pure validator, date helpers, unit & API tests
- [PR #5](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/5) (`feature/reports`): daily, month-to-date, and previous-month endpoints + date & report tests
- [PR #6](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/6) (`feature/frontend-auth`): React + Vite app, Axios client, `AuthContext`, Login/Register, `ProtectedRoute`
- [PR #7](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/7) (`feature/frontend-readings`): `Readings` page, `ReadingForm`, `ReadingList`, inline errors
- [PR #8](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/8) (`feature/frontend-reports`): `Reports` page, `ReportCard`, null-safe empty states
- [PR #9](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/9) (`feature/docker`): `docker/` Compose setup (`postgres:16`, Node API, Nginx React build)
- [PR #10](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/10) (`docs/readme-final`): initial complete README, code review, and verification
- [PR #11](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/11) (`chore/db-migrations`): versioned SQL migrations (`001_initial.sql`), `schema_migrations`, Vitest `globalSetup`
- [PR #12](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/12) (`feature/ui-polish`): design tokens, self-hosted fonts, accessible shell, Day Rail, native `<dialog>`
- [PR #13](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/13) (`feature/ui-reports-states`): `RangeBar`, inline slot entry, `ConfirmDialog`, `Toast`, skeletons, Retry banners
- [PR #14](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/14) (`feature/pagination`): paginated `GET /api/readings`, `/history` page, dev-only `seed:demo`
- [PR #15](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/15) (`feature/reports-chart`): `GET /api/reports/chart`, Recharts `ReadingsChart`, table toggle
- [PR #16](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/16) (`test/frontend-rtl`): Vitest + React Testing Library frontend test suite
- [PR #17](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/17) (`chore/github-actions-ci`): GitHub Actions CI + Node 22 standardization
- [PR #18](https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pull/18) (`docs/organize-docs`): organized `docs/` hierarchy and `docs/README.md` index

Merged PR history: https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker/pulls?q=is%3Apr+is%3Aclosed

---

## Documentation index

- [docs/README.md](docs/README.md) — Documentation hub and overview
- [docs/report/Sweety_Blood_Glucose_Tracker.pdf](docs/report/Sweety_Blood_Glucose_Tracker.pdf) — Complete end-to-end project report (PDF)
- [docs/report/PROJECT_REPORT.md](docs/report/PROJECT_REPORT.md) — Complete end-to-end project report (Markdown source)
- [docs/build/BUILD.md](docs/build/BUILD.md) — Core specification, schema, API contract, and PR workflow
- [docs/build/BUILD_EXTENDED.md](docs/build/BUILD_EXTENDED.md) — Extended bonus specifications (implemented and unimplemented)
- [docs/design/skills.md](docs/design/skills.md) — UI design system, tokens, and accessibility rules
- [docs/design/UI_DESIGN_PLAN.md](docs/design/UI_DESIGN_PLAN.md) — Concrete UI polish implementation plan

---

## Author and licence

- **Author:** Sanket S Gowdar
- **Licence:** MIT — see [LICENSE](LICENSE)
