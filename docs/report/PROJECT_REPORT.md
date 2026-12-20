# Sweety – Blood Glucose Tracker (MERN + PostgreSQL)

---

## 1. Introduction & Objective

### 1.1 Introduction

Consistent self-monitoring of blood glucose (SMBG) is a cornerstone of day-to-day diabetes management. Patients and caregivers commonly record readings across recurring daily checkpoints—upon waking before breakfast (fasting) and after primary meals—to observe how diet, medication, and activity affect glycemic stability over time. Despite how routine this workflow is, many individuals still rely on paper notebooks, phone notes, or generic spreadsheets that provide no structural guardrails against mistyped values, missing meal-slot labels, duplicate entries for the same meal, or accidental logging under future dates. Without consistent structure, computing reliable multi-week trends or comparing current progress against a prior calendar month becomes manual and error-prone.

A subtle but critical failure mode in web-based health trackers is calendar date drift across timezones. When a client logs a plain calendar date such as `2026-10-15`, naive conversion between browser `Date` objects, JSON timestamps, and database `DATE` columns can silently shift a reading backward or forward by one day near midnight UTC. Similarly, computing monthly summaries without strict calendar boundaries—such as rolling back from January to the prior December or handling empty periods without coercing missing averages to zero—can distort clinical summaries and mislead users reviewing their own logs.

**Sweety – Blood Glucose Tracker** addresses these problems with a focused, full-stack web application built on Express 4, PostgreSQL 16, React 18, and Docker Compose. At its core, Sweety separates each registered user's readings behind authenticated JWT endpoints and enforces a deterministic validation pipeline on every create and update request: values must be whole integers between `40` and `600 mg/dl`, slots are restricted to four daily checkpoints (`MORNING_FASTING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`), future calendar dates relative to `APP_TIMEZONE` (`Asia/Kolkata`) are rejected, and PostgreSQL constraints guarantee at most four readings and one entry per slot per day.

Beyond data integrity, Sweety turns logged measurements into clear, actionable visual summaries. The React frontend pairs an accessible Day Rail for daily entry with a paginated reading history and a Reports dashboard that computes daily, month-to-date, and previous-calendar-month statistics (`count`, `highest`, `lowest`, and one-decimal `average`) directly in PostgreSQL alongside an interactive multi-slot Recharts trend chart. Every component is containerized for one-command reproducibility and backed by automated server integration tests, frontend React Testing Library suites, and GitHub Actions CI.

### 1.2 Objectives

- **Secure Multi-User Authentication and Isolation:** Implement per-user registration and login using `bcrypt` password hashing (10 salt rounds) and 7-day HS256 JSON Web Tokens (`jsonwebtoken`), ensuring every query filters by authenticated `user_id` and returns `404 Not Found` on cross-user access to prevent ID probing.
- **Deterministic Server-Side Validation and Timezone Integrity:** Enforce a strict first-failure-wins validation pipeline (`value` required → valid `YYYY-MM-DD` date → valid meal slot → `40–600 mg/dl` integer → non-future date → max 4/day → unique slot) backed by PostgreSQL `CHECK`/`UNIQUE` constraints and `pg.types.setTypeParser(1082, v => v)` to eliminate timezone date shifts.
- **Accurate Reporting and Accessible Visualization:** Deliver daily, month-to-date, and previous-calendar-month summaries (`count`, `highest`, `lowest`, 1-decimal `average`, `null` on empty periods) via parameterized SQL alongside a Recharts multi-slot trend chart featuring distinct marker shapes, a `70–180 mg/dl` general reference band, and an accessible table toggle.
- **Reproducible Deployment and Automated Verification:** Containerize PostgreSQL 16, the Express API (with transactional SQL migrations on startup), and an Nginx-served React 18 SPA under Docker Compose, verified continuously by Vitest + Supertest server tests, Vitest + RTL client tests, and GitHub Actions CI.

---

## 2. Tools and Methodology

### 2.1 Technology Stack and Verified Versions

All runtime, library, container, and tooling versions below are verified directly from `server/package.json`, `client/package.json`, `docker/server.Dockerfile`, `docker/client.Dockerfile`, `docker/docker-compose.yml`, and `.github/workflows/ci.yml`:

| Layer | Technology / Package | Version | Role in Sweety |
|---|---|---|---|
| **Runtime & Containers** | Node.js (`node:22-slim`) | 22 LTS | Server runtime, client build stage, and CI runner |
| **Database** | PostgreSQL (`postgres:16`) | 16 | Relational persistence (`users`, `readings`, `schema_migrations`) |
| **Web Server / Proxy** | Nginx (`nginx:alpine`) | Alpine | Serves built React static bundle (`try_files $uri /index.html`) |
| **Container Orchestration** | Docker Compose v2 | v2 | Multi-container stack (`db:5433`, `server:4000`, `client:5173`) |
| **Backend Framework** | `express` | `^4.21.2` | REST API routing, JSON parsing, middleware pipeline |
| **Database Driver** | `pg` (node-postgres) | `^8.13.3` | Parameterized raw SQL queries (`$1, $2...`) & OID 1082 fix |
| **Authentication & Security** | `bcrypt`, `jsonwebtoken`, `cors`, `dotenv` | `^5.1.1`, `^9.0.2`, `^2.8.5`, `^16.4.7` | Password hashing (10 rounds), 7-day JWTs, CORS, env config |
| **Frontend Framework** | `react`, `react-dom`, `react-router-dom` | `^18.3.1`, `^18.3.1`, `^6.28.0` | Component UI, protected client routes, URL pagination |
| **Client HTTP & Charts** | `axios`, `recharts`, `lucide-react` | `^1.7.9`, `^3.11.3`, `^1.94.0` | Bearer token interceptor, multi-slot trend chart, icons |
| **Typography** | `@fontsource-variable/bricolage-grotesque`, `@fontsource/atkinson-hyperlegible` | `^5.3.2`, `^5.3.1` | Self-hosted display and high-legibility body fonts |
| **Build & Testing** | `vite`, `vitest`, `supertest`, `@testing-library/react`, `jsdom` | `^5.4.11`, `^3.0.0`/`^3.2.7`, `^7.0.0`, `^16.3.3`, `^26.1.0` | Frontend bundling, API integration, RTL component tests |
| **IDE & CI/CD** | Google Antigravity IDE, Git, GitHub Actions | — | AI-assisted incremental PR workflow (`#1`–`#18`) & automated CI |

### 2.2 Engineering Methodology

Sweety was developed iteratively using a specification-first, branch-per-feature workflow (`docs/build/BUILD.md` and `docs/build/BUILD_EXTENDED.md`) with 18 reviewed pull requests (`PR #1` through `PR #18`) merged onto `main`. Every backend route follows a clean four-layer separation (**route → controller → service → PostgreSQL**) with pure domain validators and date utilities isolated so they can be unit-tested independently of HTTP and database state.

![Sweety System Architecture](../assets/fig1-architecture.png)

*Figure 1: System architecture showing the React 18 + Vite browser client, Nginx container, Express 4 REST API pipeline, and PostgreSQL 16 database orchestrated by Docker Compose.*

![Add and Update Reading Validation Flow](../assets/fig2-validation-flow.png)

*Figure 2: Server-side validation execution order (`readingValidator.js` followed by `readingService.js`) enforcing first-failure-wins checks before writing to PostgreSQL.*

---

## 3. Implementation

### 3.1 Database Design and Versioned Migrations

The relational schema in `server/db/migrations/001_initial.sql` defines two primary tables with database-level invariants that backstop application validation:

- **`users`**: stores `id` (`SERIAL PRIMARY KEY`), `name` (`VARCHAR(100)`), `email` (`VARCHAR(255)`), `password_hash` (`TEXT`), and `created_at` (`TIMESTAMPTZ`). A functional unique index `users_email_unique ON users (lower(email))` prevents duplicate registrations regardless of letter casing.
- **`readings`**: stores `id`, `user_id` (`REFERENCES users(id) ON DELETE CASCADE`), `reading_date` (`DATE NOT NULL`), `slot` (`TEXT CHECK` restricted to the four slot keys), `value` (`INTEGER CHECK (value BETWEEN 40 AND 600)`), `created_at`, and `updated_at`. A composite constraint `one_reading_per_slot_per_day UNIQUE (user_id, reading_date, slot)` guarantees slot uniqueness even under concurrent requests, supported by the index `readings_user_date (user_id, reading_date)`.

To avoid destructive volume resets when evolving schemas, `server/db/migrate.js` tracks applied `.sql` files inside `schema_migrations`, executing each pending migration inside a `BEGIN` / `COMMIT` transaction (`ROLLBACK` on error). Both `docker/server.Dockerfile` (`npm run migrate && node src/index.js`) and Vitest's `globalSetup` invoke this runner automatically.

### 3.2 Authentication, Validation, and Date Handling

`server/src/services/authService.js` normalizes emails via `trim().toLowerCase()`, enforces a minimum 8-character password, hashes credentials with `bcrypt.hash(password, 10)`, and signs 7-day HS256 JWT tokens carrying `{ sub: user.id }`. Protected routes apply `requireAuth` (`server/src/middleware/auth.js`), which verifies the `Authorization: Bearer <token>` header and attaches `req.user = { id }`. Every reading and report SQL query filters explicitly by `user_id = $1`; attempting to edit or delete another user's reading ID returns `404 Not Found` (`"Reading not found."`) rather than `403`, preventing resource ID probing. On the frontend, `client/src/api/client.js` attaches the stored JWT from `localStorage` via an Axios request interceptor and clears session state on unexpected `401` responses while keeping invalid login/register errors inline.

Pure input validation in `server/src/validators/readingValidator.js` runs before any database call in a deterministic **first-failure-wins** order (`value` required → valid `date` → valid `slot` → integer `40–600` → `date <= today`):

```js
export function validateReadingInput(input = {}, todayStr) {
  const { value, date, slot } = input;
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === ''))
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a glucose value.', 'value');
  if (!isValidDateString(date))
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a date.', 'date');
  if (typeof slot !== 'string' || !SLOT_VALUES.includes(slot))
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a time slot.', 'slot');
  const parsedValue = Number(typeof value === 'string' ? value.trim() : value);
  if (!Number.isInteger(parsedValue) || parsedValue < MIN_VALUE || parsedValue > MAX_VALUE)
    throw new AppError(400, 'VALIDATION_ERROR', 'Value must be between 40 and 600 mg/dl.', 'value');
  if (date > todayStr)
    throw new AppError(400, 'VALIDATION_ERROR', 'Date cannot be in the future.', 'date');
  return { date, slot, value: parsedValue };
}
```

Next, `ensureDayAndSlotRules` in `server/src/services/readingService.js` enforces the per-day cap (`409 MAX_READINGS_PER_DAY`: `"You can add only 4 readings per day."`) and slot uniqueness (`409 DUPLICATE_SLOT`), passing `excludeReadingId` during `PUT /api/readings/:id` updates and catching PostgreSQL unique-violation code `23505` as a concurrency safety net. Centralized `errorHandler` middleware formats every failure as `{ error: { code, message, field? } }`.

By default, `node-postgres` converts PostgreSQL `DATE` columns (OID `1082`) into JavaScript `Date` objects anchored at midnight in the host's local timezone, which can shift calendar dates backward by one day when serialized to UTC ISO strings. `server/src/db.js` eliminates this bug at startup:

```js
pg.types.setTypeParser(1082, (value) => value);
```

Additionally, `server/src/utils/dates.js` computes "today" in `APP_TIMEZONE` (default `Asia/Kolkata`) using `Intl.DateTimeFormat('en-CA', ...)`, validates real calendar dates with a `Date.UTC` round-trip (`isValidDateString` rejects impossible dates such as `2026-02-30`), and derives exact `{ from, to }` bounds for `getDailyRange`, `getMonthToDateRange`, and `getPreviousMonthRange` (including year rollovers from January to the prior December).

### 3.3 Reports SQL, React Day Rail, and Docker

`server/src/services/reportService.js` computes period summaries directly in PostgreSQL using parameterized queries (`WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`):

```sql
SELECT COUNT(*)::int AS count, MAX(value) AS highest, MIN(value) AS lowest,
       ROUND(AVG(value)::numeric, 1) AS average
FROM readings WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3;
```

When `count === 0`, the API returns `highest: null, lowest: null, average: null` (never `0` or `NaN`). For `GET /api/reports/daily`, readings are ordered chronologically by slot via a `CASE slot` expression. For `GET /api/reports/chart`, `GROUP BY reading_date` with `json_object_agg(slot, value)` produces ascending daily points rendered by `client/src/components/ReadingsChart.jsx` using a Recharts `LineChart` with four distinct slot colors and marker shapes (circle, square, triangle, diamond), a `Month to date / Previous month` toggle, a `70–180 mg/dl` `ReferenceArea` band, and a `"View as table"` accessibility toggle.

Target ranges shown in the UI such as 70–180 mg/dl are general display references and not medical advice, and because the application stores health data, production deployment would require a formal privacy and compliance review.

The React 18 interface (`client/src/`) uses custom light/dark CSS tokens (`tokens.css`) and self-hosted fonts without third-party UI kits:

- **Readings Day Rail (`Readings.jsx`, `SlotRow.jsx`, `ReadingForm.jsx`)**: displays the selected date's four chronological slots with previous/next day navigation, inline add/edit steppers, and a native HTML `<dialog>` modal that focuses invalid fields using server-returned `error.field` metadata.
- **Paginated History (`History.jsx`)**: synchronizes `?page=` URL search parameters with `GET /api/readings?page=&limit=20` and groups entries by date with shared edit and `ConfirmDialog` delete modals.
- **Reports (`Reports.jsx`, `ReportCard.jsx`, `RangeBar.jsx`)**: presents Daily, Month-to-date, and Previous-month panels alongside visual `RangeBar` markers, skeleton loaders, `Toast` feedback, and retry banners.
- **Docker (`docker/docker-compose.yml`)**: orchestrates `db` (`postgres:16`, host port `5433`, healthcheck), `server` (`node:22-slim`, port `4000`, auto-migrating on boot), and `client` (multi-stage build into `nginx:alpine` on port `5173` with SPA fallback).

---

## 4. Results and Output

### 4.1 Application Screenshots

![Login Page Screenshot](../assets/screen1-login.png)

*Figure 3: Sweety Login page showing accessible email and password inputs, primary action button, and clean navigation to account registration.*

![Readings Day Rail Screenshot](../assets/screen2-readings-day-rail.png)

*Figure 4: Readings Day Rail displaying the four daily slots (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`), glucose status badges, and day navigation controls.*

![Add Reading Dialog Validation Screenshot](../assets/screen3-dialog-validation.png)

*Figure 5: Native `<dialog>` Add Reading modal demonstrating inline server-driven validation error feedback and focus targeting.*

![Reports Cards Screenshot](../assets/screen4-reports-cards.png)

*Figure 6: Glucose Reports view displaying the Daily breakdown, Month-to-date, and Previous-month `ReportCard` panels with `RangeBar` visual summaries.*

![Reports Trend Chart Screenshot](../assets/screen5-reports-chart.png)

*Figure 7: Recharts multi-slot trend `LineChart` with distinct marker shapes per slot, the `70–180 mg/dl` general reference band, range toggle, and table view switch.*

![History Pagination Screenshot](../assets/screen6-history-pagination.png)

*Figure 8: Paginated Reading History page (`/history?page=1`) grouping readings by date with Previous/Next pagination controls.*

![Mobile Readings View Screenshot](../assets/screen7-mobile-readings.png)

*Figure 9: Responsive 390 px mobile layout of the Readings Day Rail with touch-friendly controls and bottom navigation.*

### 4.2 Verified API and Automated Test Results (2026-12-20)

All 29 live HTTP test cases below were executed against the running Docker Compose stack (`http://localhost:4000/api`) on `2026-12-20` and captured in `table1_evidence.json`.

*Table 1: Verified live API test cases captured from the running Docker Compose stack on 2026-12-20.*

| # | Test | Input | Expected output | Actual output | Result |
|---|---|---|---|---|---|
| 1 | Register User A | `POST /api/auth/register` `{ name, email, password }` | `201` `{ user, token }` | `201` `user.id: 5` + JWT token | Pass |
| 2 | Login User A (valid) | `POST /api/auth/login` valid User A credentials | `200` `{ user, token }` | `200` `user.id: 5` + JWT token | Pass |
| 3 | Duplicate email register | `POST /api/auth/register` uppercase User A email | `409` `CONFLICT` (`field: "email"`) | `409` `CONFLICT`: `"An account with this email already exists."` | Pass |
| 4 | Wrong password login | `POST /api/auth/login` User A email + `"WrongPassword"` | `401` `INVALID_CREDENTIALS` | `401` `INVALID_CREDENTIALS`: `"Invalid email or password."` | Pass |
| 5 | Request without token | `GET /api/readings` without `Authorization` header | `401` `UNAUTHORIZED` | `401` `UNAUTHORIZED`: `"Authentication required."` | Pass |
| 6 | Value empty | `POST /api/readings` `2026-10-10`, `MORNING_FASTING`, `""` | `400` `VALIDATION_ERROR` (`"Please enter a glucose value."`) | `400` `VALIDATION_ERROR` (`field: "value"`): `"Please enter a glucose value."` | Pass |
| 7 | Value 39 (below min) | `POST /api/readings` `2026-10-10`, `MORNING_FASTING`, `39` | `400` `VALIDATION_ERROR` (`40–600 mg/dl`) | `400` `VALIDATION_ERROR` (`field: "value"`): `"Value must be between 40 and 600 mg/dl."` | Pass |
| 8 | Value 40 (min accepted) | `POST /api/readings` `2026-10-10`, `MORNING_FASTING`, `40` | `201` created reading (`value: 40`) | `201` `id: 198`, `"Morning (fasting)"`, `value: 40` | Pass |
| 9 | Value 600 (max accepted) | `POST /api/readings` `2026-10-10`, `AFTER_BREAKFAST`, `600` | `201` created reading (`value: 600`) | `201` `id: 199`, `"After breakfast"`, `value: 600` | Pass |
| 10 | Value 601 (above max) | `POST /api/readings` `2026-10-10`, `AFTER_LUNCH`, `601` | `400` `VALIDATION_ERROR` (`40–600 mg/dl`) | `400` `VALIDATION_ERROR` (`field: "value"`): `"Value must be between 40 and 600 mg/dl."` | Pass |
| 11 | Value 100.5 (decimal) | `POST /api/readings` `2026-10-10`, `AFTER_LUNCH`, `100.5` | `400` `VALIDATION_ERROR` (`40–600 mg/dl`) | `400` `VALIDATION_ERROR` (`field: "value"`): `"Value must be between 40 and 600 mg/dl."` | Pass |
| 12 | Value `"abc"` (text) | `POST /api/readings` `2026-10-10`, `AFTER_LUNCH`, `"abc"` | `400` `VALIDATION_ERROR` (`40–600 mg/dl`) | `400` `VALIDATION_ERROR` (`field: "value"`): `"Value must be between 40 and 600 mg/dl."` | Pass |
| 13 | Future date rejected | `POST /api/readings` `2099-01-01`, `MORNING_FASTING`, `110` | `400` `VALIDATION_ERROR` (`"Date cannot be in the future."`) | `400` `VALIDATION_ERROR` (`field: "date"`): `"Date cannot be in the future."` | Pass |
| 14 | Today accepted | `POST /api/readings` `2026-12-20`, `MORNING_FASTING`, `105` | `201` created reading (`date: "2026-12-20"`) | `201` `id: 200`, `date: "2026-12-20"`, `value: 105` | Pass |
| 15 | Duplicate slot same day | `POST /api/readings` `2026-10-10`, `AFTER_BREAKFAST`, `130` | `409` `DUPLICATE_SLOT` (`field: "slot"`) | `409` `DUPLICATE_SLOT`: `"You already have an After breakfast reading for this date."` | Pass |
| 16 | Fill 3rd slot | `POST /api/readings` `2026-10-10`, `AFTER_LUNCH`, `140` | `201` created reading (`value: 140`) | `201` `id: 201`, `"After lunch"`, `value: 140` | Pass |
| 17 | Fill 4th slot | `POST /api/readings` `2026-10-10`, `AFTER_DINNER`, `150` | `201` created reading (`value: 150`) | `201` `id: 202`, `"After dinner"`, `value: 150` | Pass |
| 18 | Fifth reading same day | `POST /api/readings` `2026-10-10`, `MORNING_FASTING`, `120` | `409` `MAX_READINGS_PER_DAY` (`field: "date"`) | `409` `MAX_READINGS_PER_DAY`: `"You can add only 4 readings per day."` | Pass |
| 19 | Register User B | `POST /api/auth/register` valid User B credentials | `201` `{ user, token }` | `201` `user.id: 7` + JWT token | Pass |
| 20 | User B edits User A reading | `PUT /api/readings/198` with User B token (`value: 99`) | `404` `NOT_FOUND` (no ID probing) | `404` `NOT_FOUND`: `"Reading not found."` | Pass |
| 21 | Seed report reading 1 | `POST /api/readings` `2026-10-15`, `MORNING_FASTING`, `80` | `201` created reading (`value: 80`) | `201` `id: 203`, `value: 80` | Pass |
| 22 | Seed report reading 2 | `POST /api/readings` `2026-10-15`, `AFTER_BREAKFAST`, `121` | `201` created reading (`value: 121`) | `201` `id: 204`, `value: 121` | Pass |
| 23 | Seed report reading 3 | `POST /api/readings` `2026-10-15`, `AFTER_DINNER`, `145` | `201` created reading (`value: 145`) | `201` `id: 205`, `value: 145` | Pass |
| 24 | 15 Oct 2026 daily report | `GET /api/reports/daily?date=2026-10-15` | `200` `count: 3, hi: 145, lo: 80, avg: 115.3` | `200` `count: 3, highest: 145, lowest: 80, average: 115.3`, 3 slot-ordered readings | Pass |
| 25 | 15 Oct 2026 month-to-date | `GET /api/reports/month-to-date?date=2026-10-15` | `200` `2026-10-01`..`2026-10-15` (`count: 7, avg: 182.3`) | `200` `from: "2026-10-01", to: "2026-10-15", count: 7, highest: 600, lowest: 40, average: 182.3` | Pass |
| 26 | 15 Oct 2026 previous-month | `GET /api/reports/monthly?date=2026-10-15` | `200` `2026-09-01`..`2026-09-30`, `count: 0`, `null` stats | `200` `from: "2026-09-01", to: "2026-09-30", count: 0, highest: null, lowest: null, average: null` | Pass |
| 27 | Empty period (`2020-01-15`) | `GET /api/reports/daily?date=2020-01-15` | `200` `count: 0`, `null` stats, `readings: []` | `200` `count: 0, highest: null, lowest: null, average: null, readings: []` | Pass |
| 28 | January date → previous Dec | `GET /api/reports/monthly?date=2026-01-10` | `200` `2025-12-01`..`2025-12-31`, `count: 0`, `null` stats | `200` `from: "2025-12-01", to: "2025-12-31", count: 0, highest: null, lowest: null, average: null` | Pass |
| 29 | 1st of month → 1-day MTD | `GET /api/reports/month-to-date?date=2026-10-01` | `200` `2026-10-01`..`2026-10-01`, `count: 0`, `null` stats | `200` `from: "2026-10-01", to: "2026-10-01", count: 0, highest: null, lowest: null, average: null` | Pass |

*Table 2: Automated test suite and production build results verified on 2026-12-20.*

| Suite / Command | Files Verified | Passed Tests | Scope Covered | Status |
|---|---|---|---|---|
| **Server Unit & API (`vitest run`)** | `auth.api.test.js` (9), `dates.test.js` (7), `migrate.test.js` (2), `readings.api.test.js` (7), `readingValidator.test.js` (7), `reports.api.test.js` (10) | **42 / 42** (6 / 6 files) | JWT auth, password hashing, date math, migrations, CRUD & validation order, pagination, isolation, reports & chart SQL | Passed |
| **Client Component & Utils (`vitest run`)** | `ReadingForm.test.jsx` (6), `utils.test.js` (3), `ReportCard.test.jsx` (2), `ProtectedRoute.test.jsx` (2) | **13 / 13** (4 / 4 files) | Accessible form labels, `max` date guard, server field error display, `ReportCard` empty/data states, auth guard, `toChartData` | Passed |
| **Client Production Build (`vite build`)** | React 18 SPA bundle (`client/dist`) | — | Vite + ES module production bundle compilation | Passed |

---

## Conclusion

Sweety successfully delivers an end-to-end, containerized blood glucose tracker with deterministic server-side validation, isolated per-user PostgreSQL persistence, accessible UI workflows, and automated test coverage across both backend and frontend. Two notable engineering challenges were resolved during development:

1. **Date-format and timezone drift:** PostgreSQL `DATE` values initially risked shifting across midnight when `node-postgres` parsed them into JavaScript `Date` objects. Overriding OID `1082` (`pg.types.setTypeParser(1082, v => v)`), normalizing "today" in `APP_TIMEZONE` (`Asia/Kolkata`), and validating calendar strings via UTC round-trips eliminated off-by-one-day bugs across API, database, and UI boundaries.
2. **CI Node.js compatibility:** During GitHub Actions setup (`PR #17`), newer `jsdom` releases introduced incompatibility under Node 20. Pinning `jsdom` to `^26.1.0` and standardizing `.github/workflows/ci.yml` and both `docker/*.Dockerfile` images on **Node 22** restored clean, deterministic test and build runs.

**Key learnings:** Modeling domain invariants at both the service layer and database constraint level prevents subtle concurrency bugs, keeping validators pure simplifies exhaustive unit testing, and enforcing accessible form labels early allows React Testing Library suites to verify real user behavior without brittle selectors.

**Explicitly out of scope / not implemented:** As planned in `docs/build/BUILD_EXTENDED.md`, **BullMQ daily reminder jobs**, **Redis report caching**, and the **Doctor role** were **not implemented** in this release; effort was focused instead on delivering rock-solid core validation, versioned migrations, UI polish, pagination, Recharts visualization, frontend tests, Docker Compose, and GitHub Actions CI.

---

## References

- Express 4 Documentation: https://expressjs.com/
- PostgreSQL 16 Documentation: https://www.postgresql.org/docs/16/
- node-postgres (`pg`) Documentation: https://node-postgres.com/
- React 18 Documentation: https://react.dev/
- Vite Documentation: https://vite.dev/
- Recharts Documentation: https://recharts.org/
- Vitest Documentation: https://vitest.dev/
- Docker Documentation: https://docs.docker.com/
- JSON Web Tokens (`jsonwebtoken` / RFC 7519): https://datatracker.ietf.org/doc/html/rfc7519
- `bcrypt` Package Documentation: https://www.npmjs.com/package/bcrypt

---

## Appendix

- **Author:** Sanket S Gowdar
- **Licence:** MIT Licence
- **GitHub Repository:** https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker

| PR | Branch | Summary |
|---|---|---|
| PR #1 | `chore/project-setup` | Repository layout, `.gitignore`, `.env.example`, PR template, `docs/build/BUILD.md` |
| PR #2 | `feature/backend-foundation` | Express app, config, `pg` pool with OID 1082 fix, initial schema & migrate script |
| PR #3 | `feature/auth` | User registration, login, `/api/auth/me`, JWT `requireAuth` middleware, auth tests |
| PR #4 | `feature/readings-crud` | Readings CRUD, pure `validateReadingInput`, date utils, unit & API tests |
| PR #5 | `feature/reports` | Daily, month-to-date, and previous-month report endpoints and tests |
| PR #6 | `feature/frontend-auth` | React 18 + Vite app, Axios client, `AuthContext`, Login/Register, `ProtectedRoute` |
| PR #7 | `feature/frontend-readings` | Readings page, `ReadingForm`, `ReadingList`, inline server errors |
| PR #8 | `feature/frontend-reports` | Reports page, `ReportCard`, null-safe empty states |
| PR #9 | `feature/docker` | `docker/docker-compose.yml`, multi-stage `client.Dockerfile`, `server.Dockerfile`, Nginx |
| PR #10 | `docs/readme-final` | Finalized `README.md`, setup walkthrough, API summary, assumptions |
| PR #11 | `chore/db-migrations` | Versioned SQL migrations (`001_initial.sql`), Vitest `globalSetup`, extended docs |
| PR #12 | `feature/ui-polish` | Design tokens, self-hosted fonts, Day Rail (`SlotRow`), native `<dialog>` `ReadingForm` |
| PR #13 | `feature/ui-reports-states` | Reports `RangeBar`, `ConfirmDialog`, `Toast`, skeleton loaders, Retry states, inline slot edits |
| PR #14 | `feature/pagination` | Paginated `GET /api/readings`, `/history` page with `?page=`, `seed-demo.js` |
| PR #15 | `feature/reports-chart` | `GET /api/reports/chart`, accessible Recharts `ReadingsChart` with table toggle |
| PR #16 | `test/frontend-rtl` | Vitest + React Testing Library suite (13 tests across 4 files) |
| PR #17 | `chore/github-actions-ci` | GitHub Actions CI (`server-tests` with Postgres 16 + `client` tests & build on Node 22) |
| PR #18 | `docs/organize-docs` | Organized `docs/` subfolders (`build/`, `design/`, `assets/`) and `docs/README.md` |
