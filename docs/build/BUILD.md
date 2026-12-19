# Sweety – Blood Glucose Tracker: Project Build Document

*Bonus tasks and the UI upgrade are in [BUILD_EXTENDED.md](BUILD_EXTENDED.md) (sections 20 onward).*

*Prepared for a fresher (Python, HTML, CSS; learning JavaScript) building the Sweety assignment in 3 days with Antigravity. Stack: Node.js + Express, PostgreSQL, React.*

## 0. How to use this document

- Spend 30 minutes reading sections 1–9. This is the “spec”. Antigravity (or any AI agent) writes much better code when the spec is clear, and you can explain every decision in an interview.
- Then follow the day plan (section 12) and paste the ready-made prompts (section 13), one phase at a time.
- Golden loop for every phase: **prompt → run it → read the code → ask the agent to explain anything you don’t understand → commit to Git.** Never move on with broken code.
- Required features first. Bonus tasks only after everything required works and is tested.
- If something is unclear, write your assumption in the README (section 2 already has most of them) and move on.

## 1. What you are building

Sweety lets a diabetes patient log up to 4 blood glucose readings per day (mg/dl) and see daily, month-to-date and previous-month reports.

**Required checklist**

- [ ] Register (name, email, password) and log in. Passwords hashed with bcrypt.
- [ ] Each user sees only their own readings.
- [ ] Add, view, edit, delete readings (date, slot, value).
- [ ] 4 slots: Morning (fasting), After breakfast, After lunch, After dinner.
- [ ] Validation with clear UI error messages: value required; whole number 40–600; one reading per slot per day; max 4 per day; date not in the future.
- [ ] Daily report (selected date, also lists each reading with its slot).
- [ ] Month-to-date report (1st of month to selected date).
- [ ] Monthly report (whole previous month).
- [ ] Each report: highest, lowest, average (1 decimal), count. Friendly empty state when no readings.
- [ ] A few meaningful tests.
- [ ] README with setup steps and assumptions.

## 2. Decisions and assumptions (copy into your README)

1. **Auth:** JWT access token (expires in 7 days) sent as an Authorization: Bearer header. The frontend keeps it in localStorage. (Simple for an assignment; a production app would prefer httpOnly cookies.)
2. **Email:** stored lowercase and trimmed; must be unique. Password minimum 8 characters.
3. **Dates:** a reading date is a plain calendar date (YYYY-MM-DD), stored as a PostgreSQL DATE with no time zone. “Today” is calculated in the timezone given by the APP\_TIMEZONE setting (default Asia/Kolkata). A date equal to today is allowed; anything after today is rejected.
4. **Slots:** stored as MORNING\_FASTING, AFTER\_BREAKFAST, AFTER\_LUNCH, AFTER\_DINNER and shown with friendly labels.
5. **Value:** whole numbers only, 40 to 600 inclusive. Anything else (decimal, text, out of range) gets the message “Value must be between 40 and 600 mg/dl.” Empty gets “Please enter a glucose value.”
6. **Check order** (first failure wins): required fields, value rules, future date, max 4 per day, duplicate slot. Because there are exactly 4 slots, the max-4 rule can only fire when all 4 are already taken, so it is checked before the duplicate rule.
7. **Editing:** changing the date or slot re-runs the same rules, ignoring the reading being edited. Moving a reading to a day that already has 4 readings is rejected.
8. **Monthly report** means the whole calendar month before the month of the selected date (selected 15 Oct 2026 gives 1–30 Sep 2026; selected 10 Jan 2026 gives 1–31 Dec 2025).
9. **Average:** rounded to 1 decimal place by the database. The UI shows the number as returned.
10. **Security of other users’ data:** asking for another user’s reading returns 404, not 403, so IDs cannot be probed.
11. **No ORM:** raw SQL with the pg library, so you learn the SQL and it stays readable.

## 3. Tech stack and setup

- **Node.js 20 LTS** and npm. **PostgreSQL 15 or newer.** Git. Antigravity (or VS Code) as the editor.
- **Backend:** express 4, pg, bcrypt (use bcryptjs only if bcrypt fails to install on your machine), jsonwebtoken, dotenv, cors. Dev: nodemon, jest, supertest.
- **Frontend:** React 18 with Vite, react-router-dom, axios (or fetch), plain CSS (a single stylesheet is fine).
- **Validation:** hand-written functions in one file (easy to read and to unit test). Do not add a validation library.

**One-time setup commands**

```bash
createdb sweety
createdb sweety_test
mkdir sweety && cd sweety
git init
mkdir server client
```

**Environment variables (server/.env, never commit it; commit .env.example)**

```
PORT=4000
DATABASE_URL=postgres://postgres:password@localhost:5432/sweety
TEST_DATABASE_URL=postgres://postgres:password@localhost:5432/sweety_test
JWT_SECRET=change-me-to-a-long-random-string
JWT_EXPIRES_IN=7d
APP_TIMEZONE=Asia/Kolkata
CLIENT_ORIGIN=http://localhost:5173
```

## 4. JavaScript cheat sheet for Python people

- print(x) is console.log(x). None is null (or undefined when a value is missing).
- Always use === instead of ==. Use const by default, let if the value changes. Skip var.
- A dict is an object: { name: ‘Asha’ }. A list is an array. Access with user.name or user\[‘name’\].
- Python f-string f’Hi {name}’ is a template literal: `Hi ${name}` (backticks).
- List comprehension becomes array methods: items.map(...), items.filter(...), items.reduce(...).
- def add(a, b) becomes function add(a, b) or the arrow form const add = (a, b) => a + b.
- try/except is try/catch. raise is throw.
- pip and requirements.txt are npm and package.json. The venv folder is node\_modules (never commit it).
- Flask @app.route is app.get(‘/path’, handler) in Express. request.json is req.body. jsonify is res.json().
- async/await works like Python’s. Database calls return Promises, so always write await in front of them. Forgetting await is the number one beginner bug.
- Use ES modules (import and export) on both server and client. In server/package.json set “type”: “module”.
- React: a component is a function that returns HTML-like code (JSX), a bit like a Jinja template. In JSX write className instead of class. useState keeps values the screen depends on. useEffect runs code when the component appears or when a value changes (for example, fetch data when the selected date changes).
- Two traps with PostgreSQL in Node: (1) DATE columns come back as JavaScript Date objects and can shift by a day because of time zones. Fix once at startup with pg.types.setTypeParser(1082, v => v) so dates stay as strings like ‘2026-10-15’. (2) COUNT and AVG come back as strings, so convert with Number().

## 5. Architecture and folder structure

The flow is always: **route → controller → service → database**. Routes only map URLs, controllers read the request and send the response, services hold the rules, and db talks to PostgreSQL. This keeps files small and testable.

```
sweety/
├── README.md
├── .gitignore
├── docker-compose.yml           (bonus)
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── db/
│   │   ├── schema.sql
│   │   └── migrate.js           (runs schema.sql)
│   ├── src/
│   │   ├── index.js             (starts the server)
│   │   ├── app.js               (builds Express app, used by tests)
│   │   ├── config.js            (reads env vars)
│   │   ├── db.js                (pg Pool + type parser fix)
│   │   ├── constants.js         (slots, min/max, labels)
│   │   ├── middleware/
│   │   │   ├── auth.js          (verifies JWT, sets req.user)
│   │   │   └── errorHandler.js  (one place for error responses)
│   │   ├── utils/
│   │   │   ├── dates.js         (today, month ranges, format checks)
│   │   │   └── AppError.js      (error with status + message + field)
│   │   ├── validators/
│   │   │   └── readingValidator.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── readingService.js
│   │   │   └── reportService.js
│   │   ├── controllers/
│   │   └── routes/
│   └── tests/
│       ├── dates.test.js
│       ├── readingValidator.test.js
│       ├── readings.api.test.js
│       └── reports.api.test.js
└── client/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx, App.jsx, styles.css
        ├── api/client.js        (axios instance + token header)
        ├── context/AuthContext.jsx
        ├── components/          (ReadingForm, ReadingList, ReportCard, ProtectedRoute, ErrorMessage)
        └── pages/               (Login, Register, Readings, Reports)
```

## 6. Database design

Two tables. The database enforces what it can (unique slot per day, value range) as a safety net, while the service layer produces the friendly messages.

```sql
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (lower(email));

CREATE TABLE IF NOT EXISTS readings (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date DATE NOT NULL,
  slot         TEXT NOT NULL CHECK (slot IN ('MORNING_FASTING','AFTER_BREAKFAST','AFTER_LUNCH','AFTER_DINNER')),
  value        INTEGER NOT NULL CHECK (value BETWEEN 40 AND 600),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT one_reading_per_slot_per_day UNIQUE (user_id, reading_date, slot)
);
CREATE INDEX IF NOT EXISTS readings_user_date ON readings (user_id, reading_date);
```

Notes:

- The UNIQUE constraint protects against two requests arriving at the same time. If PostgreSQL throws error code 23505, convert it to the same “You already have an … reading for this date.” message.
- Every readings query must include WHERE user\_id = $1. This is what guarantees users only see their own data.
- Always use parameterised queries ($1, $2) and never build SQL with string concatenation (prevents SQL injection).

## 7. Validation specification

Implement as one pure function validateReadingInput(input) in readingValidator.js (no database inside, so it is easy to test), plus two database checks inside readingService.

- **Value missing or blank** → 400, field value: “Please enter a glucose value.”
- **Value not a whole number between 40 and 600** (text, decimal like 100.5, 39, 601) → 400, field value: “Value must be between 40 and 600 mg/dl.”
- **Date missing or not a real YYYY-MM-DD date** → 400, field date: “Please select a date.”
- **Date after today** → 400, field date: “Date cannot be in the future.”
- **Slot missing or not one of the 4** → 400, field slot: “Please select a time slot.”
- **Already 4 readings that day** → 409, field date: “You can add only 4 readings per day.”
- **Slot already used that day** → 409, field slot: “You already have an After lunch reading for this date.” (use the slot label in the message)

Tip: accept the value as a number or a numeric string from the form, then use Number.isInteger(Number(value)) after checking it is not empty.

## 8. API specification

All responses are JSON. Base path /api. Errors always look like this, so the UI needs only one error handler:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Date cannot be in the future.", "field": "date" } }
```

**Auth**

- POST /api/auth/register with { name, email, password } returns 201 { user: {id, name, email}, token }. 409 if the email already exists.
- POST /api/auth/login with { email, password } returns 200 { user, token }. 401 “Invalid email or password.” (same message whether the email or password was wrong).
- GET /api/auth/me (needs token) returns { user }.

**Readings (all need a token)**

- GET /api/readings?date=2026-10-15 returns the readings for that date. Without date it returns all of the user’s readings, newest first. Sorted by date, then slot order (morning, breakfast, lunch, dinner).
- POST /api/readings with { date, slot, value } returns 201 and the created reading.
- PUT /api/readings/:id with { date, slot, value } returns 200 and the updated reading.
- DELETE /api/readings/:id returns 204.
- A reading looks like { id, date, slot, slotLabel, value }.

**Reports (all need a token; date is optional and defaults to today)**

- GET /api/reports/daily?date=YYYY-MM-DD
- GET /api/reports/month-to-date?date=YYYY-MM-DD
- GET /api/reports/monthly?date=YYYY-MM-DD

Every report responds with the same shape; daily also includes a readings array:

```json
{
  "type": "daily",
  "from": "2026-10-15",
  "to": "2026-10-15",
  "count": 3,
  "highest": 182,
  "lowest": 96,
  "average": 134.3,
  "readings": [ { "id": 7, "slot": "MORNING_FASTING", "slotLabel": "Morning (fasting)", "value": 96 } ]
}
```

When there are no readings: count is 0 and highest, lowest and average are null (never NaN or 0).

## 9. Report logic

For selected date D (default today):

- **Daily:** from = D, to = D.
- **Month-to-date:** from = first day of D’s month, to = D.
- **Monthly (previous month):** from = first day of the month before D’s month, to = last day of that month.

Example for 15 Oct 2026: daily 2026-10-15; month-to-date 2026-10-01 to 2026-10-15; monthly 2026-09-01 to 2026-09-30.

Edge cases to test: D is the 1st of a month (month-to-date is a single day); D in January (previous month is December of the previous year); February in a leap year (2028-02-29); a 31-day month followed by a 30-day month.

Build dates.js with plain string and number maths (split the string into year, month, day and use new Date(Date.UTC(y, m, 0)).getUTCDate() for the last day of a month). Avoid new Date(‘2026-10-15’) local-time surprises.

One SQL query serves all three reports:

```sql
SELECT COUNT(*)::int                      AS count,
       MAX(value)                         AS highest,
       MIN(value)                         AS lowest,
       ROUND(AVG(value)::numeric, 1)      AS average
FROM readings
WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3;
```

The database returns average as a string, so convert it with Number(). If count is 0, return nulls for the three stats and let the frontend show the empty state (for example, “No readings for this period yet. Add a reading to see your report.”). For the daily report run a second query for the readings, ordered by slot (use ORDER BY CASE slot WHEN ‘MORNING\_FASTING’ THEN 1 WHEN ‘AFTER\_BREAKFAST’ THEN 2 WHEN ‘AFTER\_LUNCH’ THEN 3 ELSE 4 END).

## 10. Frontend plan (React + Vite)

**Pages and routes**

- /register and /login: simple forms. After success, save the token and user in AuthContext and localStorage, then go to /readings.
- /readings (protected): a date picker (default today, max = today), the readings for that date, an Add/Edit form, and Edit/Delete buttons on each row.
- /reports (protected): a date picker, then three cards: Daily, Month-to-date, Previous month. Daily also shows its readings list.
- A navbar with links and a Logout button. Any unknown path redirects to /readings.

**Components**

- **ProtectedRoute:** if there is no token, redirect to /login.
- **ReadingForm:** fields date, slot (select with 4 labels), value (number input). Used for both add and edit. Shows the server error message next to the field named in error.field (or in a red box at the top of the form if no field). Clears the error when the user types.
- **ReadingList:** rows showing slot label, value and Edit/Delete. Delete asks for confirmation with a small in-page confirm step (do not rely on window.confirm if you plan UI tests).
- **ReportCard:** title, date range text (for example “1 Oct – 15 Oct 2026”), then Highest, Lowest, Average, Readings. If count is 0 show the friendly empty state instead of numbers.
- **ErrorMessage:** one small reusable component for red messages.

**API client (api/client.js):** one axios instance with baseURL from import.meta.env.VITE\_API\_URL (default http://localhost:4000/api). A request interceptor adds the Authorization header. A response interceptor logs the user out on 401. A small helper getErrorMessage(err) returns err.response.data.error.message or a generic “Something went wrong. Please try again.”

**UI rules**

- The server is the source of truth for validation. The client only helps: required attributes, max on the date input, and min/max on the number input. Never skip server validation.
- Show loading text while fetching and disable the Save button while saving (prevents double submits).
- After add, edit or delete, refresh the list from the server instead of patching local state. It is simpler and avoids bugs.
- Keep styling plain: one styles.css, a centered max-width container, readable buttons, a red error colour. A simple UI is perfectly fine.
- Display dates to the user as “15 Oct 2026” but always send YYYY-MM-DD to the API.

## 11. Testing plan (a few meaningful tests)

Use Jest + Supertest on the server, with a separate sweety\_test database (set NODE\_ENV=test; truncate tables in beforeEach; run test files with --runInBand so they do not fight over the DB).

**Unit tests (fast, no database)**

- dates.test.js: previous month for 15 Oct 2026 is 2026-09-01 to 2026-09-30; January rolls back to December of the previous year; leap-year February ends on the 29th; month-to-date on the 1st is a single day.
- readingValidator.test.js: empty value, 39, 40, 600, 601, 100.5, the text abc, future date, today allowed, missing slot, invalid slot.

**API tests (with database)**

- Register stores a hash (the password\_hash column does not equal the password); duplicate email returns 409; wrong password returns 401.
- A request without a token returns 401.
- Create a reading successfully; a duplicate slot on the same day returns 409 with the exact message; a fifth reading returns the max-4 message.
- User A cannot read, edit or delete User B’s reading (404).
- Edit moves a reading to another date and respects the rules; editing a reading without changing the slot does not trigger the duplicate error.
- Reports: seed known values (for example 100, 150 and 200 gives highest 200, lowest 100, average 150.0, count 3); a period with no readings returns count 0 and nulls; the previous-month report ignores readings from the current month.

Do not chase coverage numbers. These cases are the ones a reviewer will look for.

## 12. Three-day plan (about 10–15 hours)

**Day 1 – Backend foundations (4–5 h)**

- Project setup, Git, folder structure, config and db.js (0.5 h)
- schema.sql and migrate script (0.5 h)
- Register, login, JWT middleware, /me (1.5 h)
- Readings CRUD with the validator and error handler (2 h)
- Test every endpoint by hand with Postman, Thunder Client or curl. Commit.

**Day 2 – Reports and frontend (5–6 h)**

- dates.js and reportService with the three endpoints (1.5 h)
- Vite React setup, AuthContext, API client, Login/Register, ProtectedRoute (1.5 h)
- Readings page with ReadingForm and ReadingList (1.5 h)
- Reports page with ReportCard and empty states (1 h)
- Commit after each of these.

**Day 3 – Tests, polish, README (3–4 h)**

- Unit and API tests from section 11 (1.5 h)
- Manual run-through using the final checklist in section 16 (0.5 h)
- README, .env.example, cleanup of console.logs and unused code (1 h)
- Bonus (only if time is left): pagination first (easiest), then Docker, then a chart.

If you fall behind: skip all bonuses, keep the UI plain, and keep the tests short. A complete required scope beats a half-built bonus.

## 13. Antigravity prompts, phase by phase

**Before you start:** create an empty sweety folder, open it in Antigravity, and paste the “project rules” below into the project’s rules or instructions file (or at the top of your first prompt if you are unsure where it goes). Ask the agent to show you its plan first and approve it before it edits files. Paste this whole document into the project as docs/build/BUILD.md so the agent can read it. Features and settings in Antigravity change, so check its current docs if a menu is not where you expect.

**Project rules (paste once)**

```
You are helping a beginner build Sweety, a blood glucose tracker (Node.js + Express 4, PostgreSQL with the pg library, React 18 + Vite).
Read docs/build/BUILD.md first. It is the source of truth for the schema, API, validation messages and report rules.
Rules:
- Use ES modules. Keep files small and names clear. Add short comments that explain WHY, not what.
- Flow is route -> controller -> service -> db. No business rules in routes.
- Use parameterised SQL only. Every readings query is filtered by the logged-in user_id.
- Do not add libraries that are not listed in BUILD.md without asking me.
- Do not build bonus features unless I ask.
- Work on one phase at a time. Before coding, show a short plan. After coding, tell me how to run it and how to test it, and list the files you changed.
- If a requirement is ambiguous, pick the simplest option, tell me, and add it to the README assumptions.
```

**Phase 1 – Backend setup**

```
Phase 1. Create the server folder per section 5 of docs/build/BUILD.md: package.json (type module, scripts: dev, start, migrate, test), config.js, db.js with a pg Pool and pg.types.setTypeParser(1082, v => v), app.js and index.js, AppError, errorHandler middleware, constants.js (slots with labels, MIN_VALUE 40, MAX_VALUE 600). Add db/schema.sql exactly as in section 6 and db/migrate.js. Add a GET /api/health route. Add .env.example and .gitignore. Show me how to run the migration and start the server.
```

**Phase 2 – Auth**

```
Phase 2. Implement register, login and /me exactly as in section 8. Hash passwords with bcrypt (10 salt rounds). Lowercase and trim the email. Password minimum 8 characters. Return JWT tokens signed with JWT_SECRET. Add auth middleware that sets req.user.id and returns 401 with the standard error format when the token is missing or invalid. Never return password_hash. Give me curl commands to test each endpoint.
```

**Phase 3 – Readings with validation**

```
Phase 3. Implement readings CRUD (section 8) with a pure validateReadingInput function (section 7) and the DB checks (max 4 per day, duplicate slot) in readingService, in the order from assumption 6. Map PostgreSQL error 23505 to the duplicate-slot message. Use today's date in APP_TIMEZONE for the future-date check via utils/dates.js (use Intl.DateTimeFormat with the en-CA locale to get YYYY-MM-DD). Return readings sorted by date and slot order with slotLabel included. Other users' readings must return 404. Give me curl commands that trigger each validation message.
```

**Phase 4 – Reports**

```
Phase 4. Implement the three report endpoints from sections 8 and 9. Put all date range maths in utils/dates.js as pure, exported functions (getDailyRange, getMonthToDateRange, getPreviousMonthRange) that take a YYYY-MM-DD string and return { from, to }. Use one SQL query for the stats and a second one for the daily readings list. Return nulls (not 0 or NaN) when count is 0. Convert average to a number.
```

**Phase 5 – Frontend**

```
Phase 5. Create the client folder with Vite + React. Build the pages and components in section 10 of docs/build/BUILD.md: AuthContext, protected routes, Login, Register, Readings (date picker, ReadingForm for add and edit, ReadingList with delete), and Reports (three ReportCards with empty states). Show server error messages next to the right field. Use plain CSS in one file. Do it in two steps: first auth + API client, then readings + reports. Pause after step one so I can test.
```

**Phase 6 – Tests**

```
Phase 6. Write the tests listed in section 11 using Jest and Supertest with the sweety_test database. Keep them readable: one clear describe block per feature and descriptive test names. Add a test script that runs with --runInBand. Run them and fix any failures in the application code, not by weakening the tests.
```

**Phase 7 – README and review**

```
Phase 7. Write README.md using the template in section 14 of docs/build/BUILD.md. Then review the whole project for: missing await, queries not filtered by user_id, plain-text passwords or secrets in code, unused files, and any place where an error message does not match section 7 exactly. List problems first, then fix them.
```

**Habits that make Antigravity useful for learning**

- After every phase ask: “Explain this file to me like I know Python but not JavaScript.” Then change one small thing yourself (a message, a colour) to prove you understand it.
- If something breaks, give the agent the exact error text and the file name, not “it doesn’t work”.
- Keep prompts small. A prompt that asks for the whole app produces code you cannot review.
- Never paste real secrets into prompts. Use fake values in .env.example.
- Commit with meaningful messages such as “add readings validation”. Reviewers read your Git history.

## 14. README template

```
# Sweety - Blood Glucose Tracker
Short description (2 lines).

## Tech stack
Node.js, Express, PostgreSQL, React (Vite), JWT, bcrypt.

## Prerequisites
Node 20+, PostgreSQL 15+.

## Setup
1. Clone the repo.
2. createdb sweety && createdb sweety_test
3. cd server && cp .env.example .env (edit values) && npm install
4. npm run migrate && npm run dev     (API on http://localhost:4000)
5. cd client && npm install && npm run dev   (UI on http://localhost:5173)

## Running tests
cd server && npm test

## API summary
Table or list of endpoints (copy from the build doc).

## Assumptions
List from section 2 (timezone, check order, monthly = previous month, etc.).

## What I would do with more time
2-4 honest bullets (refresh tokens, rate limiting, UI tests, pagination).

## Bonus done
None / list.
```

## 15. Bonus tasks (only after the required parts are done and tested)

Suggested order from easiest to hardest:

- **Pagination:** GET /api/readings?page=1&limit=20. Use LIMIT and OFFSET, validate page and limit (limit max 100), and return { data, page, limit, total, totalPages }. Add one test.
- **Docker:** a docker-compose.yml with a postgres:16 service (volume, environment, port 5432, healthcheck). Optionally add the server and client. Document docker compose up in the README.
- **Charts:** install recharts, add a LineChart of the month’s readings on the Reports page (x-axis date, y-axis value, one line per slot or a single line of daily averages). Needs a GET /api/readings?from=&to= filter or reuse the list endpoint.
- **React Testing Library:** test that ReadingForm shows “Please enter a glucose value.” when submitted empty and calls the API with the right payload when valid.
- **Redis caching, BullMQ job, Doctor role:** these are advanced. Attempt them only if you have a full spare half-day and understand the required parts well. Describe the design in the README instead if you run out of time.

## 16. Final checklist and common pitfalls

**Manual walkthrough before submitting**

- [ ] Register two users, log in as each, and confirm neither can see the other’s readings.
- [ ] The password column in the database is a bcrypt hash (starts with $2).
- [ ] Each of the 5 validation messages appears in the UI with the exact wording.
- [ ] Add 4 readings for one day, then confirm the fifth shows the max-4 message.
- [ ] Edit a reading (value only, then slot, then date) and delete one.
- [ ] Daily, month-to-date and previous-month reports match numbers you calculate by hand.
- [ ] A date with no readings shows the empty state, not zeros or NaN.
- [ ] Selecting the 1st of a month and a date in January both give correct report ranges.
- [ ] Refreshing the page keeps you logged in; logging out clears the token.
- [ ] npm test passes on a fresh database. A fresh clone can run following only the README.
- [ ] No .env file, node\_modules or secrets in Git.

**Common pitfalls**

- Forgetting await on a database call (you get a Promise printed instead of data).
- Dates shifting by one day because of JavaScript Date and time zones (use the pg type parser fix and string dates).
- Calling NaN or 0 the average of an empty period.
- Using == instead of ===, or comparing a numeric string with a number.
- Not filtering readings by user\_id on update and delete, not only on list.
- Showing a generic “Error” instead of the server’s specific message.
- Spending Day 3 on bonus features while the README and tests are missing.

Good luck. A small app that works, is tested and is well explained will beat a big app that is half finished.

## 17. Docker setup (included in the plan)

This section replaces the Docker bullet in section 15. Do it **after the required features and tests work**, as the first thing on Day 3 (budget about 1 hour). Goal: a reviewer runs one command, docker compose up --build, and gets PostgreSQL, the API and the React app running with no manual database setup.

**Files to add**

```
sweety/
├── docker-compose.yml
├── server/
│   ├── Dockerfile
│   └── .dockerignore        (node_modules, .env, tests)
└── client/
    ├── Dockerfile
    ├── nginx.conf
    └── .dockerignore        (node_modules, dist)
```

**docker-compose.yml (project root)**

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: sweety
    ports:
      - '5433:5432'          # 5433 on your laptop so it does not clash with a local PostgreSQL
    volumes:
      - sweety_pgdata:/var/lib/postgresql/data
      - ./server/db/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U postgres -d sweety']
      interval: 5s
      timeout: 5s
      retries: 10

  server:
    build: ./server
    environment:
      PORT: 4000
      DATABASE_URL: postgres://postgres:password@db:5432/sweety
      JWT_SECRET: ${JWT_SECRET:-dev-secret-change-me}
      JWT_EXPIRES_IN: 7d
      APP_TIMEZONE: Asia/Kolkata
      CLIENT_ORIGIN: http://localhost:5173
    ports:
      - '4000:4000'
    depends_on:
      db:
        condition: service_healthy

  client:
    build:
      context: ./client
      args:
        VITE_API_URL: http://localhost:4000/api
    ports:
      - '5173:80'
    depends_on:
      - server

volumes:
  sweety_pgdata:
```

**server/Dockerfile**

```dockerfile
FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 4000
CMD node src/index.js
```

**client/Dockerfile** (build the React app, then serve the static files with nginx)

```dockerfile
FROM node:20-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:4000/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

**client/nginx.conf** (without the fallback line, refreshing /reports gives a 404 because React Router handles that path, not nginx)

```
server {
  listen 80;
  root /usr/share/nginx/html;
  location / {
    try_files $uri /index.html;
  }
}
```

**Commands**

```bash
docker compose up --build        # first run: builds images, creates the database, starts everything
docker compose up -d             # run in the background afterwards
docker compose logs -f server    # watch API logs
docker compose down              # stop (data is kept in the volume)
docker compose down -v           # stop AND wipe the database (use this to re-run schema.sql)
```

Open http://localhost:5173 for the app and http://localhost:4000/api/health for the API.

**How it works (so you can explain it)**

- Inside Docker, containers talk to each other by service name. The API reaches the database at host db, not localhost. That is why DATABASE\_URL uses @db:5432.
- PostgreSQL runs every .sql file in /docker-entrypoint-initdb.d once, when the data volume is first created. That is how the tables appear without running npm run migrate. If you change schema.sql later, run docker compose down -v and start again.
- The healthcheck plus condition: service\_healthy makes the API wait until the database is ready, so it does not crash at startup.
- VITE\_API\_URL is baked into the React build at build time. It points at localhost:4000 because the browser (on your laptop) calls the API, not the client container.
- Your normal local workflow (npm run dev in server and client) still works. To use only the Docker database while developing, run docker compose up db and set DATABASE\_URL to postgres://postgres:password@localhost:5433/sweety.

**Running tests with the Docker database**

```bash
docker compose up -d db
docker compose exec db createdb -U postgres sweety_test
docker compose exec -T db psql -U postgres -d sweety_test < server/db/schema.sql
# in server/.env
TEST_DATABASE_URL=postgres://postgres:password@localhost:5433/sweety_test
cd server && npm test
```

**Antigravity prompt (Phase 8)**

```
Phase 8. Add Docker support as described in section 17 of docs/build/BUILD.md: docker-compose.yml at the root with db (postgres:16, healthcheck, schema.sql mounted into docker-entrypoint-initdb.d, named volume), server and client services; server/Dockerfile; client/Dockerfile (multi-stage build with nginx) and nginx.conf with the SPA fallback; .dockerignore files. Do not change application code except where needed to read config from environment variables. Then give me the exact commands to start, stop and reset everything, and tell me how to verify each service is healthy.
```

**Docker troubleshooting**

- **Port already in use:** change the left side of the port mapping (for example ‘4001:4000’), or stop the program using it. Remember to update CLIENT\_ORIGIN and VITE\_API\_URL if you change the API or client ports.
- **Server says connection refused or ENOTFOUND:** DATABASE\_URL still says localhost. Inside Docker it must say db.
- **Tables missing:** the volume already existed before schema.sql was mounted. Run docker compose down -v, then up --build.
- **CORS error in the browser:** CLIENT\_ORIGIN on the server must exactly match the address you open in the browser (http://localhost:5173).
- **bcrypt fails to build in the image:** keep node:20-slim (not alpine), or switch the dependency to bcryptjs.
- **Changes not showing up:** rebuild with docker compose up --build.

**Updated Day 3 order:** Docker (1 h) → tests (1.5 h) → manual checklist (0.5 h) → README (1 h). Add to the README: the docker compose up --build command, the three URLs above, and the reset command. Add a Docker item to the section 16 checklist: a fresh clone starts with docker compose up --build and you can register, add a reading and see a report.

## 18. Git workflow: one pull request per feature

This section changes how you use the “commit after each phase” advice from sections 0, 12 and 13: **every phase or feature now lives on its own branch and is merged through its own pull request (PR).** Reviewers can then read your work feature by feature, and the PR list becomes proof of how you think and work. Do this from the very first commit.

**One-time setup**

```bash
# on GitHub: create an empty repo called sweety (public or private, as the company asks)
git init
git branch -M main
git remote add origin <your-repo-url>
# first commit goes straight to main: only README.md and .gitignore
git add README.md .gitignore
git commit -m 'chore: initial commit'
git push -u origin main
```

Make sure .gitignore includes node\_modules, .env, dist and coverage before anything else is committed. After the first commit, **nothing goes directly to main**. If you want a hard guard, in GitHub go to Settings, Branches, add a rule for main and tick “Require a pull request before merging”.

**Branch names:** type/short-name in lowercase with hyphens. Types: feature, fix, test, docs, chore. Example: feature/auth, test/readings-api.

**Commit messages (Conventional Commits):** type: short sentence in the present tense.

- feat: add reading validation
- fix: keep dates as strings from pg
- test: cover duplicate slot error
- docs: add assumptions to README
- chore: add .env.example
- refactor: move date maths to utils/dates.js

Make small commits (a few per PR), each one working on its own. Avoid messages like “update”, “final” or “fix stuff”.

**The PR plan (one PR per item, merged in this order)**

- **PR 1 – chore/project-setup:** folder structure, .gitignore, .env.example, README skeleton, docs/build/BUILD.md. (Day 1)
- **PR 2 – feature/backend-foundation:** Express app, config, db.js with the type parser, schema.sql, migrate script, error handler, health route. (Day 1)
- **PR 3 – feature/auth:** register, login, /me, JWT middleware, plus its API tests. (Day 1)
- **PR 4 – feature/readings-crud:** readings endpoints, validator, dates utils, plus validator unit tests and readings API tests. If it grows past about 400 changed lines, split it: feature/reading-validation first, then feature/readings-crud. (Day 1–2)
- **PR 5 – feature/reports:** the three report endpoints, range maths, plus report tests. (Day 2)
- **PR 6 – feature/frontend-auth:** Vite app, AuthContext, API client, Login, Register, ProtectedRoute. (Day 2)
- **PR 7 – feature/frontend-readings:** Readings page, ReadingForm, ReadingList, error display. (Day 2)
- **PR 8 – feature/frontend-reports:** Reports page, ReportCard, empty states. (Day 2)
- **PR 9 – feature/docker:** docker-compose.yml, Dockerfiles, nginx.conf, .dockerignore files. (Day 3)
- **PR 10 – docs/readme-final:** finished README with setup, assumptions, API summary and a list of merged PRs. (Day 3)
- **Bonus PRs:** one PR each, for example feature/pagination, feature/charts, test/reading-form-ui, chore/github-actions-ci.

Put each feature’s tests **in the same PR as the feature**, not in one giant test PR at the end. Use a separate test/ PR only for tests you add later to fill gaps. Keep PRs small: one idea, ideally under 400 changed lines, so you can genuinely review them.

**Steps for every PR**

```bash
git switch main && git pull                  # start from the latest main
git switch -c feature/auth                   # new branch for this feature
# ...build the feature, run it, run the tests...
git add -p                                   # review what you stage, avoid adding .env or junk
git commit -m 'feat: add register and login endpoints'
git push -u origin feature/auth
gh pr create --fill                          # GitHub CLI; or click the green button on GitHub
```

Then:

1. Open the PR page and read the **Files changed** tab as if you were the reviewer. Add a few comments on the tricky parts, for example why 404 is returned for another user’s reading. Fix anything you find in new commits on the same branch.
2. Tick the PR checklist (template below). Tests must pass.
3. Merge with **Squash and merge** (gives one clean commit per feature on main) and delete the branch.
4. Locally: git switch main && git pull. Only then start the next branch. This avoids conflicts, since each PR starts from the already merged work.

**PR template (create .github/pull\_request\_template.md in PR 1)**

```markdown
## What does this PR do?
One or two sentences.

## Why?
Which requirement or phase of docs/build/BUILD.md this covers.

## How to test
1. Steps or curl commands
2. Expected result

## Checklist
- [ ] The feature works when I run it myself
- [ ] Tests added or updated, and npm test passes
- [ ] Validation messages match the spec exactly (if relevant)
- [ ] Readings queries are filtered by user_id (if relevant)
- [ ] No secrets, .env, node_modules or debug logs committed
- [ ] README or assumptions updated if behaviour changed

## Screenshots (UI PRs)
Attach one or two images.

## Notes / assumptions
Anything the reviewer should know.
```

**Using Antigravity with Git (add these lines to the project rules from section 13)**

```
Git rules:
- Never commit to main. For each phase create a branch named type/short-name and tell me the name first.
- Make small commits using Conventional Commits (feat:, fix:, test:, docs:, chore:).
- Never commit .env, node_modules, dist or secrets. Check git status before committing.
- At the end of the phase push the branch and give me a PR title and a PR description following .github/pull_request_template.md. Do NOT merge. I will review the diff and merge myself.
```

Useful follow-up prompt before you merge each PR:

```
Review the diff of this branch against main as a strict code reviewer. Check for missing await, queries not filtered by user_id, validation messages that differ from docs/build/BUILD.md section 7, missing tests, leftover console.log and unused code. List problems by file and fix only the ones I approve.
```

You still make the merge decision yourself, and you should be able to explain every PR in your own words.

**Optional CI (a good bonus PR: chore/github-actions-ci).** A small workflow that runs the server tests on every PR so the PR page shows a green tick. Save as .github/workflows/ci.yml. It assumes your test setup creates the tables in the test database (for example in a Jest globalSetup that runs schema.sql), and reads TEST\_DATABASE\_URL.

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  server-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: password
          POSTGRES_DB: sweety_test
        ports:
          - '5432:5432'
        options: >-
          --health-cmd pg_isready --health-interval 5s --health-timeout 5s --health-retries 10
    env:
      NODE_ENV: test
      JWT_SECRET: test-secret
      TEST_DATABASE_URL: postgres://postgres:password@localhost:5432/sweety_test
    defaults:
      run:
        working-directory: server
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: server/package-lock.json
      - run: npm ci
      - run: npm test
```

**Mention it in the README:** add a “Development workflow” section saying the project was built with one branch and one reviewed PR per feature, Conventional Commit messages, and squash merges, with a list or link to the merged PRs (the GitHub Pull requests tab, filtered to closed).

**Git pitfalls**

- Starting a new branch before the previous PR is merged, then getting conflicts. Merge first, pull main, then branch.
- One giant PR with auth, readings and the frontend together. Reviewers cannot follow it and neither can you.
- Committing .env or node\_modules. If it happens, remove it from Git, rotate any secret that was exposed, and add it to .gitignore.
- Force pushing (git push --force) to main. Never. On your own feature branch it is acceptable, but avoid it when you can.
- Merging with failing tests because “I will fix it in the next PR”.
- Leaving branches unmerged at the end. Every planned PR should be merged into main before you submit.

**Final checklist additions (section 16):**

- [ ] main contains only merged PRs; no stray unmerged branches that hold needed work.
- [ ] Each PR has a clear title, a filled description and passing tests.
- [ ] Commit messages follow the convention and none contain secrets.
- [ ] README lists the PR workflow and links to the repository’s PRs.

## 19. Repository ownership and what to paste where

**This document is not the README.** It is the build spec for you and Antigravity. The README is a separate, shorter file that you and the agent write during the project (template in section 14). Use the pieces like this:

- **docs/build/BUILD.md:** save this whole document into the project at docs/build/BUILD.md (copy the text, or export it from the doc as Markdown). The agent reads it as the source of truth.
- **Project rules:** paste the combined rules block below once into Antigravity’s rules or instructions (or at the top of your first prompt if unsure).
- **Prompts:** paste the kickoff prompt below first, then the phase prompts from section 13 one at a time.
- **README.md:** do not paste this document. Create it from the section 14 template (first as a skeleton in PR 1, finished in the last PR).

**You create the GitHub repository manually.** Antigravity must never create, connect or push to a remote repository on its own. Until you tell it the repository is ready, everything stays on your computer.

**Order of events**

1. Start in an empty local folder. The agent may run git init and make local branches and commits. Nothing else Git-related.
2. Create the repository yourself on GitHub: a new empty repo named sweety. Do **not** tick “Add a README”, .gitignore or a license, because the project creates those. Copy the repository URL.
3. Do this early, on Day 1 before the first PR, so that every feature is a real pull request. You (not the agent) connect and push the first commit:

```bash
git remote add origin <your-repo-url>
git push -u origin main
```

4. After that, tell the agent “the remote is ready”. From then on it may push **feature branches** and open PRs with gh pr create, but never push to main and never merge. You review and merge every PR yourself.
5. If you postpone creating the repository, keep working on local feature branches, one per feature, each started from the previous one. When the repository exists, push main and all branches and open the PRs in order. Reviewers will see the PRs only from that point, so creating the repository early is better.

**Combined project rules (paste once; replaces the rules in sections 13 and 18)**

```
You are helping a beginner build Sweety, a blood glucose tracker (Node.js + Express 4, PostgreSQL with the pg library, React 18 + Vite, Docker).
Read docs/build/BUILD.md first. It is the source of truth for the schema, API, validation messages, report rules, Docker setup and Git workflow.
Code rules:
- Use ES modules. Keep files small and names clear. Comments explain WHY, not what.
- Flow is route -> controller -> service -> db. No business rules in routes.
- Use parameterised SQL only. Every readings query is filtered by the logged-in user_id.
- Do not add libraries that are not listed in BUILD.md without asking me.
- Do not build bonus features unless I ask.
- Work on one phase at a time. Before coding, show a short plan. After coding, tell me how to run and test it and list the files you changed.
- If a requirement is ambiguous, pick the simplest option, tell me, and add it to the README assumptions.
Git rules:
- Never create, add or change a remote repository. Do NOT run: gh repo create, git remote add, git remote set-url, or git push, until I explicitly say the remote is ready. I will create the GitHub repository myself.
- Never commit to main after the first commit. For each phase create a branch named type/short-name and tell me the name first.
- Make small commits using Conventional Commits (feat:, fix:, test:, docs:, chore:).
- Never commit .env, node_modules, dist or secrets. Check git status before committing.
- Once I say the remote is ready: you may push feature branches and run gh pr create using .github/pull_request_template.md. Never push to main and never merge a PR. I review and merge.
- Never use or ask for my GitHub tokens or passwords.
```

**Kickoff prompt (paste first, before Phase 1)**

```
Read docs/build/BUILD.md fully and summarise the plan back to me in 10 lines so I can confirm you understood it. Then initialise a local Git repository on branch main, add a .gitignore (node_modules, .env, dist, coverage), a short README.md skeleton and .github/pull_request_template.md from section 18, and make one commit: 'chore: initial commit'. Do NOT create or connect any remote repository and do NOT push. I will create the GitHub repository myself and tell you when the remote is ready. After that, wait for my instruction before starting Phase 1 on the branch chore/project-setup.
```

**Before you submit:** confirm that the repository you created is the one with all merged PRs, that it is accessible to the reviewers (public, or invited as collaborators if private), and that the README contains its URL and the setup steps.
