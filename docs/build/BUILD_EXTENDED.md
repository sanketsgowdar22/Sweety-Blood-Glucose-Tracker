# Sweety – Extended Build Document (Bonus Tasks)

> **This is the extended version. It must be added to the existing `BUILD.md`, not used instead of it.**
> Save this file as `docs/build/BUILD_EXTENDED.md` next to `docs/build/BUILD.md`, and add one line at the top of `BUILD.md`:
> *"Bonus tasks and the UI upgrade are in BUILD_EXTENDED.md (sections 20 onward)."*
>
> Sections 1–19 of `BUILD.md` stay the source of truth for the required features, validation messages, API, Docker (section 17) and the Git/PR workflow (sections 18–19). Numbering here continues at **20**. Where this file changes something from `BUILD.md`, it says so in a **"Changes from BUILD.md"** note.
>
> Companion file: `docs/design/skills.md` holds the UI and component guidance used in section 23.

## Current status (as of this document)

- Required features: **done**.
- Docker bonus: **done** (BUILD.md section 17).
- README update PR (PR 10 in BUILD.md section 18): **not merged yet**. Section 20 handles this first.
- UI: works but is very simple. Section 23 and `skills.md` upgrade it.
- Remaining bonuses: pagination, charts, frontend tests, Redis caching, BullMQ job, doctor role.

---

## Project decisions and path conventions (these override anything below)

Four decisions were made for this repository. Where a later section says something different, **this block wins**.

**1. Breaking response shape in PR 13 (`feature/pagination`).** `GET /api/readings` changes from a bare array `[...]` to the envelope `{ data, page, limit, total, totalPages }` (section 24). Both sides are updated **inside the same PR**, so the UI and the tests are never red on `main`:

- `client/src/pages/Readings.jsx` (and any other component that reads the list) now uses `response.data.data`.
- `server/tests/readings.api.test.js` is updated to the new shape, with the new pagination tests added in the same PR.

**2. Docker assets live in `docker/` with the project root as build context.** The files are `docker/docker-compose.yml` and `docker/server.Dockerfile` (and the client Dockerfile in the same folder), and each service builds with `context: ..`. Consequences:

- Every command needs the file flag: `docker compose -f docker/docker-compose.yml up --build` (the same applies to `down`, `logs`, `config`). Add a short `npm run` or `make` alias at the repository root if typing it gets tiring.
- Paths inside `docker/docker-compose.yml` are relative to the `docker/` folder (for example `../server/db/migrations`), while `COPY` lines inside a Dockerfile are relative to the build context, which is the project root (for example `COPY server/package*.json ./`).
- Section 22 (migrations) and section 31 (extra services) are adapted accordingly below.

**3. Locked contract: validation messages and form labels.** During UI polish (PR 12) and every later change:

- All five reading validation messages from `BUILD.md` section 7 stay character-for-character identical.
- The accessible names of the form controls stay exactly `Date`, `Time slot` and `Glucose value (mg/dl)`.
- This keeps the backend contract and the React Testing Library queries in section 26 from drifting. If a test fails after a UI change, restore the label or message; do not edit the test to match.

**4. Documentation files and the `v1.0.0` snapshot.** `docs/build/BUILD_EXTENDED.md` and `docs/design/skills.md` are currently **untracked** on `main`. Do not commit them directly to `main`.

- They are committed in **PR 11 (`chore/db-migrations`)**, together with a one-line cross-reference at the top of `docs/build/BUILD.md`: *"Bonus tasks and the UI upgrade are in BUILD_EXTENDED.md (sections 20 onward)."* Use a separate commit such as `docs: add extended build guide and UI skills`, so the PR history stays readable. (If you prefer one idea per PR, a tiny `docs/extended-build-docs` PR first works equally well.)
- Optionally, **before creating PR 11**, tag the current `main` commit `4b4185d` as `v1.0.0` (section 20). Tagging first means the tag does not contain the new docs.

---

## 20. Pre-flight: merge the README PR first

Do this before creating any bonus branch.

**Why first**

- The README is the first thing a reviewer opens. It must be on `main`.
- Every bonus branch should start from a complete, runnable `main`. If you branch before the README PR is merged, each bonus PR will conflict with it, because each bonus also edits the README.

**Steps**

1. Open the README PR on GitHub and read the **Files changed** tab as a reviewer.
2. Check the README against reality. Follow it yourself on a fresh clone (or a fresh folder) and confirm:
   - [ ] `docker compose -f docker/docker-compose.yml up --build` starts the database, API and client, and you can register, add a reading and open a report.
   - [ ] The non-Docker setup steps work (`createdb`, `.env`, `npm run migrate`, `npm run dev`, tests).
   - [ ] The assumptions list matches BUILD.md section 2 (timezone, check order, monthly = previous month).
   - [ ] The "Bonus done" section says: *Docker (done)*. Everything else is not listed yet.
   - [ ] Links to the repo and PRs are correct. No `.env` values or secrets appear anywhere.
3. Make sure `npm test` passes and the PR checklist is ticked.
4. **Squash and merge**, delete the branch, then locally:

```bash
git switch main && git pull
git tag -a v1.0.0 4b4185d -m 'Required features + Docker complete'   # 4b4185d = the merged main commit
git push origin v1.0.0
```

Tag **before** creating the PR 11 branch. Tagging by hash makes sure the tag points at the right commit even if you run it later. Untracked files in `docs/` do not affect the tag or the branch switch; they simply travel with you until PR 11 commits them.

The tag marks a safe, submission-ready snapshot. If you run out of time during the bonuses, you can always submit this tag.

**Rule from now on:** `main` must always start with `docker compose -f docker/docker-compose.yml up --build` and pass `npm test`. A bonus that breaks this is not merged.

**README rule for every bonus PR:** each bonus PR updates the README in the same PR (the "Bonus done" list, new environment variables, new commands). The README is then never out of date.

---

## 21. Choosing and ordering the bonuses

Effort estimates assume you use Antigravity and review every diff.

| Item | Effort | Risk | Notes |
|---|---|---|---|
| UI polish (`skills.md`) | 3–4 h | Low | Not an official bonus, but the cheapest visible improvement |
| Pagination | 1–1.5 h | Low | Changes the shape of `GET /readings` |
| Charts | 2–3 h | Low–medium | Needs a chart endpoint and demo data |
| Frontend tests (React Testing Library) | 1.5–2 h | Low | Do after UI polish so selectors stop changing |
| CI with GitHub Actions | 0.5–1 h | Low | Optional extra |
| Redis caching | 2–3 h | Medium | Adds Redis to Docker |
| BullMQ reminder job | 2–3 h | Medium | Reuses the Redis service |
| Doctor role | 4–6 h | High | Touches database, auth, API and UI |

**Recommended order:** UI polish → pagination → charts → frontend tests → CI → Redis → BullMQ → doctor role.

**Pick by time available**

- About 1 day: UI polish + pagination + frontend tests.
- About 2 days: add charts, CI and Redis caching.
- 3 days or more: add BullMQ, then the doctor role.

Reviewers prefer two or three bonuses that are tested, documented and merged cleanly over seven half-built ones. Stop adding bonuses when you have less than half a day left, and spend that time on tests, README and a final walkthrough.

**One PR per bonus.** Existing tests for required features must stay green on every PR.

---

## 22. Prerequisite PR: database migrations (`chore/db-migrations`)

Needed before the doctor role. Optional but recommended before any bonus that changes tables.

**The problem.** In BUILD.md section 17, `schema.sql` is mounted into `/docker-entrypoint-initdb.d`. PostgreSQL runs it **only when the data volume is first created**. Any later table change would need `docker compose -f docker/docker-compose.yml down -v` and would delete all data.

**The fix.** Versioned migration files that the app applies at startup.

```
server/db/
├── migrate.js
└── migrations/
    ├── 001_initial.sql        (the current schema.sql, unchanged)
    └── 002_doctor_role.sql    (added later in section 30)
```

**migrate.js behaviour**

1. Create `schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())` if it does not exist.
2. Read `db/migrations/*.sql`, sorted by file name.
3. For each file not yet recorded, run it inside a transaction, then insert its name. Roll back on error and exit with a non-zero code.
4. Exit with code 0 when finished. It must work with `DATABASE_URL`, or with `TEST_DATABASE_URL` when `NODE_ENV=test`.

`001_initial.sql` uses `IF NOT EXISTS` everywhere, so existing databases (your current local and Docker data) accept it safely and just record it as applied. Nobody has to reset data.

**Changes from BUILD.md**

- Section 6: `schema.sql` becomes `migrations/001_initial.sql`. Keep a note in the README.
- Section 17 (now in `docker/`): in `docker/docker-compose.yml` remove the `../server/db/schema.sql:/docker-entrypoint-initdb.d/...` volume line from the `db` service (the path may read `./server/...` or `../server/...` depending on how you wrote it). In `docker/server.Dockerfile` change the last line to the exec form:

```dockerfile
CMD ["sh", "-c", "npm run migrate && node src/index.js"]
```

The `sh -c` wrapper is needed because the exec form does not understand `&&` by itself. The API container therefore migrates and then starts the HTTP server. **Only the `server` service uses this default command.** Other services that reuse the same image (the `worker` in section 31) override `command` and skip migrations.

- Test setup: run the migrations against `sweety_test` in a Jest `globalSetup`, so the test database is always current (also needed for CI).

**Tests.** Run `migrate` twice on an empty database: no errors, and the `schema_migrations` table has one row per file. Run it on a database that already has the tables: no errors.

**Antigravity prompt**

```
Branch chore/db-migrations. Implement section 22 of docs/build/BUILD_EXTENDED.md. Move db/schema.sql to db/migrations/001_initial.sql, rewrite db/migrate.js to apply unapplied migrations in order inside transactions and record them in schema_migrations, update docker/server.Dockerfile so CMD is ["sh", "-c", "npm run migrate && node src/index.js"] and remove the schema.sql mount from docker/docker-compose.yml (build context stays .. and all commands use -f docker/docker-compose.yml), add a Jest globalSetup that migrates the test database, and add the two tests described. Put the commits in this order: 1) feat: versioned migrations, 2) chore: run migrations on container start, 3) test: migration tests, 4) docs: add docs/build/BUILD_EXTENDED.md and docs/design/skills.md plus the one-line cross-reference at the top of docs/build/BUILD.md. Do not change any API behaviour. Verify that docker compose -f docker/docker-compose.yml up --build still works on both a fresh volume and an existing one, and tell me how you verified it.
```

---

## 23. UI polish (`feature/ui-polish`)

The functionality is complete, the interface is plain. Use `docs/design/skills.md` as the single source of truth for the design system, components, motion, accessibility and copy. Do it **before** charts and frontend tests, so charts use the same design tokens and tests are written against final labels.

**Scope (keep it to one PR, or two if the diff passes about 600 lines)**

1. Design tokens, typography and layout shell (skills.md sections 3–5).
2. Readings page: the "day rail" with four slot rows, and the add/edit dialog (skills.md sections 6–7).
3. Reports page: the range bar and stat layout, empty states (skills.md section 8).
4. Loading, error and empty states, toasts, confirm dialog (skills.md section 9).
5. Accessibility pass (skills.md section 12).

**Hard constraints**

- Validation messages stay **exactly** as in BUILD.md section 7. Do not reword them.
- API calls and request/response shapes do not change.
- Form fields keep real `<label>` elements with the exact accessible names `Date`, `Time slot` and `Glucose value (mg/dl)`. The frontend tests in section 26 query by label and role. This is the locked contract from the decisions block at the top: no renaming, no extra words in the label, no icon-only replacement.
- The five validation messages from BUILD.md section 7 are displayed exactly as the server sends them.
- No UI kit library (no MUI, Chakra, Bootstrap). Allowed additions: `lucide-react` and the two fonts named in skills.md.

**Definition of done:** works at 390 px and 1280 px wide, keyboard-only use works, `prefers-reduced-motion` is respected, all existing tests pass, and the PR contains before/after screenshots.

---

## 24. Bonus: Pagination (`feature/pagination`)

### Step 0 – demo data (in this PR, reused by charts)

Add `server/db/seed-demo.js` with the script `npm run seed:demo`.

- Creates the user `demo@sweety.test` (password `Demo@1234`) if missing, then inserts readings for the last 60 days.
- Values between 70 and 220, with some days missing slots and a few days missing entirely, so reports and charts look realistic. Use a seeded pseudo-random generator so the data is the same each run.
- Skips rows that already exist. Refuses to run when `NODE_ENV=production`.
- Document it in the README as development-only.

### API

`GET /api/readings?page=1&limit=20` (optional `date=YYYY-MM-DD` still works as a filter)

- `page`: whole number, 1 or more, default 1.
- `limit`: whole number from 1 to 100, default 20.
- Sort order: newest date first; within a day, slot order (morning, breakfast, lunch, dinner); `id` as the final tie-breaker so pages never shuffle.

```json
{ "data": [ { "id": 7, "date": "2026-10-15", "slot": "MORNING_FASTING", "slotLabel": "Morning (fasting)", "value": 96 } ],
  "page": 1, "limit": 20, "total": 57, "totalPages": 3 }
```

- Errors (400): `Page must be a whole number of 1 or more.` (field `page`) and `Limit must be a whole number between 1 and 100.` (field `limit`).
- A page beyond the last returns 200 with `data: []`. Record this as an assumption in the README.
- `totalPages` is `Math.ceil(total / limit)`, and 0 when there are no readings.

```sql
SELECT id, reading_date, slot, value
FROM readings
WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)
ORDER BY reading_date DESC,
         CASE slot WHEN 'MORNING_FASTING' THEN 1 WHEN 'AFTER_BREAKFAST' THEN 2 WHEN 'AFTER_LUNCH' THEN 3 ELSE 4 END,
         id
LIMIT $3 OFFSET $4;

SELECT COUNT(*)::int AS total
FROM readings
WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2);
```

Always pass limit and offset as parameters. Do not build SQL strings from query values.

**Changes from BUILD.md (section 8):** `GET /api/readings` now **always** returns the envelope above instead of a plain array. This is a breaking change, so the producer and its consumers change **in the same PR (PR 13)**:

- `client/src/pages/Readings.jsx`: read the list from `response.data.data`, and pass `limit` and `date` as query parameters.
- `server/tests/readings.api.test.js`: change the existing assertions from array checks to `response.body.data`, and add the new pagination tests below.
- Search the client for any other caller of `GET /readings` (`grep -rn "/readings" client/src`) and update it too.
- Run `npm test` in `server` and a manual walkthrough of the Readings page before opening the PR. Do not merge with either side red.

### Frontend

- New route `/history` with a "History" navbar link: a list of all readings, grouped visually by date, with **Previous / Next** buttons and "Page 2 of 5".
- Keep the page number in the URL (`?page=2`) using `useSearchParams`, so refresh and the back button work.
- Disable Previous on page 1 and Next on the last page. Show a loading state while fetching and the empty state when there are no readings.
- Edit and delete from this list must reuse the existing form and confirm components.

### Tests

- Defaults (page 1, limit 20); custom limit; second page contains the right rows.
- 45 readings with limit 20 gives `totalPages` 3 and a last page of 5 rows.
- Invalid `page` / `limit` (0, -1, 101, `abc`, 1.5) return the exact messages.
- Another user's readings are never counted or returned.
- Ordering is stable across pages (no duplicates, nothing missing).

**Antigravity prompt**

```
Branch feature/pagination. Implement section 24 of docs/build/BUILD_EXTENDED.md: first the seed-demo script, then the paginated GET /api/readings with validation and tests, then update the existing frontend code and tests that used the old array response, then add the /history page with URL-based pagination, following docs/design/skills.md for styling. Show me a plan before coding. At the end list every file that read the old response shape.
```

---

## 25. Bonus: Charts (`feature/reports-chart`)

A line chart of the month's readings on the Reports page, using Recharts (already compatible with the project; `npm i recharts` in `client`).

### API

`GET /api/reports/chart?range=month-to-date|previous-month&date=YYYY-MM-DD`

- `range` defaults to `month-to-date`. `date` defaults to today in `APP_TIMEZONE`.
- Reuse `getMonthToDateRange` and `getPreviousMonthRange` from `utils/dates.js`. Do not duplicate date maths.
- Return only the dates that have readings, in ascending order:

```json
{ "range": "month-to-date", "from": "2026-10-01", "to": "2026-10-15",
  "points": [ { "date": "2026-10-01", "readings": { "MORNING_FASTING": 96, "AFTER_LUNCH": 150 }, "average": 123.0 } ] }
```

- Invalid `range` returns 400 `Range must be month-to-date or previous-month.` (field `range`).

### Frontend (`components/ReadingsChart.jsx`)

- A small pure function `toChartData(points)` turns the API response into an array like `{ date: '2026-10-01', MORNING_FASTING: 96, AFTER_LUNCH: 150 }`. Unit test it.
- `LineChart` with **one line per slot**, `connectNulls` on, visible dots, a `Tooltip` that shows slot labels, and a `Legend`. X axis shows days like `1 Oct`; Y axis starts at 40.
- Wrap in `ResponsiveContainer` inside a parent with an **explicit height** (for example 320 px). A parent without a height is the most common reason a Recharts chart does not appear.
- A segmented control: **Month to date / Previous month**.
- Optional reference band using `ReferenceArea` (default 70–180 mg/dl), defined as a constant in `client/src/constants.js` and labelled "General reference range". It is a display aid only, not medical advice; mention this in the README and the UI.
- Colour is not the only signal: each slot line also has a different dot shape and a direct label (see skills.md section 8). Provide a "View as table" toggle that shows the same data in an accessible table.
- Empty state when there are no points: reuse the report empty state.

### Tests

- API: correct `from`/`to` for both ranges, readings grouped by date, `average` rounded to one decimal, empty period gives `points: []`, other users' data excluded, invalid `range` gives the exact message.
- `toChartData` unit test, including a day with only one slot.

**Antigravity prompt**

```
Branch feature/reports-chart. Implement section 25 of docs/build/BUILD_EXTENDED.md: the chart endpoint with tests, then ReadingsChart with toChartData and its unit test, then the Reports page integration. Use the design tokens and chart rules in docs/design/skills.md. Install recharts in client only. Use the demo seed data to check it visually and tell me what you saw.
```

---

## 26. Bonus: Frontend tests (`test/frontend-rtl`)

Vite projects work best with **Vitest** (same API as Jest) plus React Testing Library.

```bash
cd client
npm i -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

`vite.config.js`:

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.js', css: false },
});
```

`src/test/setup.js`:

```js
import '@testing-library/jest-dom/vitest';
```

Add `"test": "vitest run"` to `client/package.json`.

### What to test (the ReadingForm is required; others are good extras)

**ReadingForm**

1. Renders labelled controls for date, time slot and value.
2. The date input's `max` equals today (fake only the `Date`, so user-event timers still work).
3. Shows the server's message next to the right field when the API rejects. Example: the API mock rejects with `You already have an After lunch reading for this date.` and the message appears.
4. Shows `Please enter a glucose value.` when the server rejects an empty value (the message comes from the server response, per BUILD.md section 10).
5. On a valid submit calls the API once with the right payload and then calls the success callback.
6. The Save button is disabled while saving (prevents double submits).
7. Edit mode: fields are pre-filled and the update call is used instead of create.

**Extras:** `ReportCard` shows the empty state when `count` is 0 and shows numbers otherwise; `ProtectedRoute` redirects to `/login` without a token; `getErrorMessage` returns the server message, or the generic fallback.

### Pattern

```jsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import ReadingForm from '../components/ReadingForm';
import api from '../api/client';

vi.mock('../api/client', () => ({ default: { post: vi.fn(), put: vi.fn() } }));

test('shows the server error next to the form when the slot is taken', async () => {
  api.post.mockRejectedValueOnce({
    response: { data: { error: { code: 'CONFLICT', field: 'slot',
      message: 'You already have an After lunch reading for this date.' } } },
  });
  const user = userEvent.setup();
  render(<ReadingForm onSaved={vi.fn()} />);

  await user.type(screen.getByLabelText(/value/i), '120');
  await user.click(screen.getByRole('button', { name: /save reading/i }));

  expect(await screen.findByText('You already have an After lunch reading for this date.')).toBeInTheDocument();
});
```

The example is a pattern, not exact code. **Read `ReadingForm` first** and match its real props, labels and API call names.

**Rules**

- Query by role and label (`getByRole`, `getByLabelText`), not by CSS class or test ids. This also proves the form is accessible.
- Do not test implementation details such as component state.
- Never weaken a test to make it pass. Fix the component.

**CI:** add the client tests to the workflow in section 27.

**Antigravity prompt**

```
Branch test/frontend-rtl. Implement section 26 of docs/build/BUILD_EXTENDED.md. Read ReadingForm, ReportCard, ProtectedRoute and the API client first, then set up Vitest + React Testing Library and write the listed tests using labels and roles. Run them and fix failures in the tests only if the test is wrong; if the component is wrong, tell me before changing it.
```

---

## 27. Optional: CI (`chore/github-actions-ci`)

Start from the workflow in BUILD.md section 18 and extend it.

- **Server job:** unchanged, but run `npm run migrate` first (or rely on the Jest `globalSetup` from section 22). Add the Redis service when the Redis bonus is merged (section 28).
- **Client job:**

```yaml
  client:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: client
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: client/package-lock.json
      - run: npm ci
      - run: npm test
      - run: npm run build
```

- Add a status badge to the README. Mark both jobs as required checks in the repository's branch protection if you enabled it.

---

## 28. Bonus: Redis caching of reports (`feature/redis-cache`)

Cache report results in Redis and clear them when a reading changes.

### Design

- Library: **ioredis** (BullMQ in section 29 also uses it).
- Cache key: `report:{userId}:{type}:{from}:{to}`, for example `report:12:daily:2026-10-15:2026-10-15`. The dates are part of the key, so "today" never goes stale across midnight. Apply it to the three report endpoints and, optionally, the chart endpoint.
- Value: the final JSON the endpoint returns. TTL: 1 hour (`REPORT_CACHE_TTL_SECONDS`, default 3600). The TTL is a safety net, not the main invalidation.
- **Invalidation:** keep a Redis set per user, `report-keys:{userId}`, holding every cache key created for that user. After a reading is created, updated or deleted **successfully**, read the set, delete all its keys and the set itself with `UNLINK`. This clears exactly that user's reports and nobody else's. (Do not use `KEYS *`, which blocks Redis.)
- **Fail open:** if `REDIS_URL` is not set, or Redis is down or slow, skip the cache and compute from PostgreSQL. A cache problem must never break a request. Log a warning once, not on every request.
- Add the response header `X-Cache: HIT` or `MISS` on report endpoints. It makes testing and demos easy.

```js
// server/src/services/cacheService.js (shape only; adapt to the project's logger and config)
import Redis from 'ioredis';
const TTL = Number(process.env.REPORT_CACHE_TTL_SECONDS || 3600);
const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false })
  : null;

export async function cached(userId, parts, compute) {
  if (!redis) return { value: await compute(), cache: 'MISS' };
  const key = `report:${userId}:${parts.join(':')}`;
  try {
    const hit = await redis.get(key);
    if (hit) return { value: JSON.parse(hit), cache: 'HIT' };
  } catch (err) { /* log once, then fall through to the database */ }
  const value = await compute();
  try {
    await redis.multi()
      .set(key, JSON.stringify(value), 'EX', TTL)
      .sadd(`report-keys:${userId}`, key)
      .expire(`report-keys:${userId}`, TTL)
      .exec();
  } catch (err) { /* ignore: caching is best effort */ }
  return { value, cache: 'MISS' };
}

export async function invalidateUserReports(userId) {
  if (!redis) return;
  try {
    const setKey = `report-keys:${userId}`;
    const keys = await redis.smembers(setKey);
    await redis.unlink(...keys, setKey);
  } catch (err) { /* ignore */ }
}
```

Call `invalidateUserReports(userId)` in `readingService` after each successful create, update and delete (after the database write has finished).

**Known limitation to write in the README:** a request that reads the database just before a change and writes the cache just after the invalidation can store stale data until the TTL expires. This is rare and bounded by the TTL.

### Docker and config

- Add the `redis` service to `docker/docker-compose.yml` (section 31) and `REDIS_URL=redis://redis:6379` to the server environment.
- `.env.example`: `REDIS_URL=redis://localhost:6379` and `REPORT_CACHE_TTL_SECONDS=3600`. Leave it commented out so local development works without Redis.
- Tests use a separate Redis database number (`redis://localhost:6379/1`) and call `FLUSHDB` before each test.

### Tests

- Two identical report calls: first `X-Cache: MISS`, second `HIT`, same body.
- Create, edit and delete a reading, each followed by a report call: `MISS` and the new numbers.
- User A's change does not clear user B's cache (B still gets `HIT`).
- With `REDIS_URL` unset, or Redis stopped, reports still return 200 with correct data.

**Antigravity prompt**

```
Branch feature/redis-cache. Implement section 28 of docs/build/BUILD_EXTENDED.md using ioredis. Add cacheService with the per-user key-set invalidation and fail-open behaviour, wire it into the three report endpoints and the reading create/update/delete paths, add the X-Cache header, add the redis service to docker/docker-compose.yml with a healthcheck, and write the four tests. Do not change report results or response shapes. Explain to me, in plain language, why the invalidation uses a set instead of KEYS.
```

---

## 29. Bonus: BullMQ reminder job (`feature/reminder-worker`)

A background job that runs once a day and **logs** a reminder for every user who has fewer than 4 readings that day. No emails or notifications are sent; the log is the deliverable.

### Design

- Libraries: `bullmq` and `ioredis`. Redis is required; this bonus builds on section 28's Redis service.
- Queue name `reminders`. A **repeatable job** runs daily at `REMINDER_CRON` (default `0 20 * * *`, 8 pm) in `APP_TIMEZONE`.
  - BullMQ's API for repeatable jobs has changed across versions (newer versions use job schedulers such as `upsertJobScheduler`). Check the BullMQ documentation for the exact version you install before using any example from memory.
- The worker is a **separate process**: `server/src/worker.js`, run with `npm run worker`, and as its own `worker` service in Docker. The API process only registers the schedule.
- ioredis connections used by BullMQ workers need `maxRetriesPerRequest: null`.
- `ENABLE_REMINDERS=false` turns the whole feature off.

### The query (put it in its own function, `findUsersMissingReadings(date)`)

```sql
SELECT u.id, u.name, u.email, COUNT(r.id)::int AS count
FROM users u
LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
GROUP BY u.id
HAVING COUNT(r.id) < 4
ORDER BY u.id;
```

Users with **zero** readings are included (that is what the `LEFT JOIN` is for). `$1` is today's date in `APP_TIMEZONE`, from `utils/dates.js`.

### Job behaviour

For each user returned, write one structured log line:

```
[reminder] 2026-10-15 user=12 email=asha@example.com has 2/4 readings today
```

Finish with a summary line (`reminded N users`). Return `{ date, remindedUsers }` from the job so it is visible in BullMQ. Use a job id that includes the date (`reminder:2026-10-15`) so the same day can never be queued twice.

### Extra scripts

- `npm run reminders:run-now` adds one job immediately, so you can test and demo without waiting until 8 pm.
- Handle `SIGTERM` in the worker: close the worker and the Redis connection, then exit.

### Tests

- Test `findUsersMissingReadings` against the test database: a user with 0 readings, with 3 readings and with 4 readings. Only the first two are returned, with the right counts; readings from other dates do not count.
- Keep BullMQ internals out of the tests. Check only that the job handler calls the function and logs one line per user (spy on the logger).

**Antigravity prompt**

```
Branch feature/reminder-worker. Implement section 29 of docs/build/BUILD_EXTENDED.md. First check the installed BullMQ version's documentation for the current way to create a repeatable job. Add findUsersMissingReadings with its tests, the queue and schedule registration, worker.js with graceful shutdown, the npm scripts, and a worker service in docker/docker-compose.yml that reuses the server image: build: { context: .., dockerfile: docker/server.Dockerfile } and command: ["node", "src/worker.js"], so it neither re-runs migrations nor starts the HTTP server. Show me how to trigger it with reminders:run-now and what the log should look like.
```

---

## 30. Bonus: Doctor role (`feature/doctor-role`)

A doctor account can view **reports** of the patients assigned to them. This is the biggest bonus. Do it last, after `chore/db-migrations` (section 22) is merged.

### Decisions (copy into the README assumptions)

1. Roles are `PATIENT` (default) and `DOCTOR`.
2. Public registration can only create patients. Doctors are created by a script (`npm run create-doctor -- --name "Dr. Rao" --email rao@example.com --password ...`) so nobody can give themselves doctor access. The seed-demo script also creates `doctor@sweety.test`.
3. **The patient assigns a doctor** by entering the doctor's registered email (patient consent model). No approval step. The patient can remove the doctor at any time, and access ends immediately.
4. Doctors have **read-only** access to reports and readings of their assigned patients. They cannot create, edit or delete readings, and they have no readings of their own.
5. A doctor asking for a patient who is not assigned gets 404 (same style as BUILD.md section 2, assumption 10).
6. Entering an email that is not a doctor gets the same message as an unknown email: `No doctor account found with that email.` (This reveals whether an account exists; acceptable for an assignment, and worth a README note.)

### Migration `002_doctor_role.sql`

```sql
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'PATIENT' CHECK (role IN ('PATIENT', 'DOCTOR'));

CREATE TABLE IF NOT EXISTS doctor_patients (
  doctor_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (doctor_id, patient_id),
  CHECK (doctor_id <> patient_id)
);
CREATE INDEX IF NOT EXISTS doctor_patients_patient ON doctor_patients (patient_id);
```

### Auth changes

- Include `role` in the JWT payload and in `/api/auth/me` and login/register responses.
- Add middleware `requireRole('PATIENT')` and `requireRole('DOCTOR')`.
- Existing patient routes (`/api/readings`, `/api/reports`) now require `PATIENT`, so a doctor token gets 403 there. Authentication stays as before (401 for missing/invalid token).
- Write one helper, `assertDoctorHasPatient(doctorId, patientId)`, that throws a 404 `AppError`. **Every** doctor route about a patient must call it before touching data. Never trust an id from the URL.

### Endpoints

Patient side (`PATIENT` only):

- `POST /api/me/doctors` with `{ email }` returns 201 with the doctor `{ id, name, email }`. 404 `No doctor account found with that email.` 409 `You already share your data with this doctor.`
- `GET /api/me/doctors` lists the doctors with access.
- `DELETE /api/me/doctors/:doctorId` returns 204.

Doctor side (`DOCTOR` only):

- `GET /api/doctor/patients` returns `[ { id, name, email, lastReadingDate } ]`, sorted by name.
- `GET /api/doctor/patients/:patientId/reports/daily|month-to-date|monthly?date=` returns **exactly the same JSON** as the patient endpoints. Call the existing `reportService` with the patient's id; do not copy report logic.
- `GET /api/doctor/patients/:patientId/readings?date=` read-only list, using the same paginated shape if pagination is merged.

The Redis cache (section 28) keeps working unchanged, because it is keyed by the patient's id.

### Frontend

- Role-based navigation: a patient sees Readings, History, Reports and **My doctors**; a doctor sees **Patients** only. After login send each role to its own home page.
- **My doctors** (patient): an email field, an "Add doctor" button, the list with "Remove access" and the same confirm dialog as elsewhere.
- **Patients** (doctor): a list of patients; selecting one opens a report page that reuses `ReportCard` and the chart, with a visible banner: "Viewing Asha's data. Read-only." Empty state for a doctor with no patients: explain that patients add doctors by email.
- Do not show Add, Edit or Delete controls anywhere in the doctor view.

### Tests (the access rules are the point of this bonus)

- A patient cannot register as a doctor (a `role` field in the request is ignored).
- Assigned doctor gets the patient's reports and they equal what the patient sees.
- Unassigned doctor gets 404 for reports and readings of that patient.
- Doctor token on `/api/readings` (create, edit, delete, list) gets 403.
- Patient token on `/api/doctor/...` gets 403.
- After the patient removes the doctor, the doctor immediately gets 404.
- Patient A cannot add or remove links for patient B. Duplicate assignment gives 409. Unknown or non-doctor email gives 404.
- A doctor cannot see patients assigned to another doctor.

**Antigravity prompt**

```
Branch feature/doctor-role (chore/db-migrations is already merged). Implement section 30 of docs/build/BUILD_EXTENDED.md in this order, pausing after each step so I can test: 1) migration 002 and the create-doctor script, 2) role in JWT and requireRole middleware, 3) patient endpoints for managing doctors, 4) doctor endpoints that reuse reportService, with assertDoctorHasPatient on every patient route, 5) the access-rule tests, 6) the frontend. Never copy report logic. Never skip the assignment check. If the PR grows past about 700 changed lines, propose a split into backend and frontend PRs.
```

---

## 31. Docker Compose additions (only for the bonuses you build)

BUILD.md section 17 stays as the base, now living in `docker/docker-compose.yml` with `context: ..` (see the decisions block). Add these pieces **in the PR of the bonus that needs them** (and the `schema.sql` mount is already gone if you did section 22).

```yaml
services:
  redis:                          # needed by sections 28 and 29
    image: redis:7-alpine
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 5s
      timeout: 3s
      retries: 10

  server:
    environment:
      REDIS_URL: redis://redis:6379          # add to the existing environment block
      REPORT_CACHE_TTL_SECONDS: 3600
      REMINDER_CRON: '0 20 * * *'
      ENABLE_REMINDERS: 'true'
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy

  worker:                         # needed by section 29 (PR 18, feature/reminder-worker)
    build:
      context: ..                              # project root, same as the server service
      dockerfile: docker/server.Dockerfile     # same image recipe: no extra Dockerfile to maintain
    command: ["node", "src/worker.js"]         # overrides the server CMD: no migrations, no HTTP server
    environment:
      DATABASE_URL: postgres://postgres:password@db:5432/sweety
      REDIS_URL: redis://redis:6379
      APP_TIMEZONE: Asia/Kolkata
      REMINDER_CRON: '0 20 * * *'
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
```

Merge these into your existing `docker/docker-compose.yml` (do not create duplicate `server` keys). Check with `docker compose -f docker/docker-compose.yml config`, which prints the merged result and reports mistakes.

Why the worker overrides `command`: the image's default `CMD ["sh", "-c", "npm run migrate && node src/index.js"]` (section 22) is right for the API. The worker only needs `node src/worker.js`. It depends on `db` and `redis` being healthy, and because the `server` service has already run the migrations, the worker does not run them again. If you start the worker alone on a brand-new database, start `server` once first. Redis does not need a published port inside Compose; publish `6379:6379` only if you want to inspect it from your laptop.

---

## 32. Extended PR plan and schedule

PR numbers continue from BUILD.md section 18. PR 10 is the pending README PR.

1. **PR 10 – `docs/readme-final`** (pending; merge first, then tag `v1.0.0`). Section 20.
2. **PR 11 – `chore/db-migrations`** (recommended before any schema change). Section 22. This PR also commits `docs/build/BUILD_EXTENDED.md` and `docs/design/skills.md` (currently untracked) and adds the cross-reference line at the top of `docs/build/BUILD.md`, each in its own commit.
3. **PR 12 – `feature/ui-polish`.** Section 23 and `skills.md`.
4. **PR 13 – `feature/pagination`.** Section 24. Breaking response shape: `Readings.jsx` and `readings.api.test.js` are updated in this same PR.
5. **PR 14 – `feature/reports-chart`.** Section 25.
6. **PR 15 – `test/frontend-rtl`.** Section 26.
7. **PR 16 – `chore/github-actions-ci`** (optional). Section 27.
8. **PR 17 – `feature/redis-cache`.** Section 28.
9. **PR 18 – `feature/reminder-worker`.** Section 29. The `worker` service builds with `context: ..` and `docker/server.Dockerfile`, and uses `command: ["node", "src/worker.js"]`.
10. **PR 19 – `feature/doctor-role`** (or split into backend and frontend PRs). Section 30.
11. **PR 20 – `docs/readme-bonus-summary`.** Final README pass: bonus list, environment variables, commands, screenshots, known limitations.

Each PR follows the steps and template in BUILD.md section 18: one branch, small Conventional Commits, tests in the same PR, self-review of **Files changed**, squash merge, pull `main`, then the next branch. Tag a release after each merged bonus group (`v1.1.0` after UI, pagination, charts and tests; `v1.2.0` after Redis and BullMQ; `v2.0.0` after the doctor role).

**Suggested half-day blocks** (adjust to the time you really have)

- Block 1: PR 10, 11, then start 12.
- Block 2: finish 12, then 13.
- Block 3: 14 and 15.
- Block 4: 16 and 17.
- Block 5: 18.
- Block 6 and 7: 19, then 20.

---

## 33. README additions

Add these as you merge each bonus (inside that bonus's PR):

- **Bonus done:** list each merged bonus with one line on what it does and a link to its PR.
- **Environment variables:** `REDIS_URL`, `REPORT_CACHE_TTL_SECONDS`, `REMINDER_CRON`, `ENABLE_REMINDERS` (name, default, purpose).
- **Commands:** `npm run migrate`, `npm run seed:demo` (development only), `npm run worker`, `npm run reminders:run-now`, `npm run create-doctor`, client `npm test`.
- **Demo accounts** (development seed only): `demo@sweety.test` / `Demo@1234` and `doctor@sweety.test`. State clearly that these exist only after running the seed script and must never exist in production.
- **API changes:** `GET /api/readings` is paginated (breaking change from the first version); new endpoints for charts, doctors and reports.
- **Assumptions:** the new ones from sections 24, 28 and 30 (page beyond last, cache TTL and known race, how doctors are created and assigned).
- **Known limitations and what you would do with more time:** for example, a real notification channel for reminders, doctor approval flow, refresh tokens, rate limiting.
- **Screenshots:** the redesigned Readings page, Reports page and chart.

---

## 34. Additions to the Antigravity rules

Append to the combined rules in BUILD.md section 19 (do not replace them):

```
Extended-phase rules:
- Also read docs/build/BUILD_EXTENDED.md and docs/design/skills.md. Work only on the bonus I name in each prompt.
- Required features and their tests must keep passing. Do not change required behaviour, validation messages (BUILD.md section 7) or report maths.
- Every bonus is its own branch and its own PR, with tests and a README update inside it.
- Redis, the worker and doctor features must be optional: the app still starts and the required features still work without them.
- For UI work follow docs/design/skills.md exactly: design tokens, accessible labels, no UI kit libraries.
- Before writing code that uses a library API (BullMQ, Recharts, ioredis, Vitest), check the documentation for the installed version. Do not rely on memory for version-specific APIs.
- Remote rules from BUILD.md still apply: never create or change a remote, never push to main, never merge a PR.
```

**Kickoff prompt for the extended phase (paste first)**

```
Read docs/build/BUILD.md, docs/build/BUILD_EXTENDED.md and docs/design/skills.md. Summarise in 10 lines what is already done and what remains. Confirm that main is clean and tests pass. Then wait: I will merge the README PR myself and tell you which bonus to start. Do not create or push anything to the remote.
```

---

## 35. Extended final checklist, pitfalls and what to cut

**Definition of done for every bonus**

- [ ] Works when run by hand, and with `docker compose -f docker/docker-compose.yml up --build`.
- [ ] New tests added; all old tests still pass.
- [ ] Required features unchanged (spot-check the five validation messages and the three reports).
- [ ] README updated inside the same PR; `.env.example` updated if new variables exist.
- [ ] PR description filled in, checklist ticked, merged by you after reading **Files changed**.

**Final walkthrough before submitting**

- [ ] Fresh clone: `docker compose -f docker/docker-compose.yml up --build`, then register, add readings, open reports.
- [ ] `npm test` passes in `server` and `client`.
- [ ] Optional parts are really optional: stop Redis and confirm the API still works.
- [ ] The demo seed cannot run in production mode.
- [ ] No secrets or `.env` committed; demo passwords appear only in the README as development accounts.
- [ ] `main` holds only merged PRs; tags match the README; the repository is accessible to the reviewers.

**Common pitfalls**

- Starting a bonus before the README PR is merged and then fighting conflicts.
- Changing the shape of `GET /api/readings` for pagination without updating the frontend and old tests.
- A Recharts chart with no height wrapper (renders nothing).
- Caching without invalidating, or invalidating before the database write finishes.
- Letting a cache or worker problem crash the API (they must fail open or fail separately).
- BullMQ code copied from an old tutorial that no longer matches the installed version.
- Trusting a patient id from the URL in the doctor routes. Always check the assignment.
- Restyling the UI and accidentally rewording the validation messages.
- Doing all bonuses halfway. Finish and merge one before starting the next.

**What to cut if time runs short** (cut from the top)

1. Doctor role (describe the design in the README instead).
2. BullMQ reminders.
3. Redis caching.
4. CI.
5. Charts.

Do not cut: merging the README PR, tests for anything you ship, the README update, the final fresh-clone walkthrough.
