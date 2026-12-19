import request from 'supertest';
import app from '../src/app.js';
import config from '../src/config.js';
import { getTodayInTimezone } from '../src/utils/dates.js';
import { closeTestDb, ensureTestSchema, truncateAll } from './helpers/testDb.js';

async function registerUser(name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  return res.body;
}

async function seedReading(token, date, slot, value) {
  const res = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ date, slot, value });
  expect(res.status).toBe(201);
  return res.body;
}

describe('Reports API', () => {
  let today;

  beforeAll(async () => {
    await ensureTestSchema();
    today = getTodayInTimezone(config.appTimezone);
  });

  beforeEach(async () => {
    await truncateAll();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  test('requires authentication for all report endpoints', async () => {
    for (const path of [
      '/api/reports/daily',
      '/api/reports/month-to-date',
      '/api/reports/monthly',
    ]) {
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
    }
  });

  test('rejects an invalid date query parameter with 400 VALIDATION_ERROR', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    const res = await request(app)
      .get('/api/reports/daily?date=2025-02-30')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Please select a valid date.',
      field: 'date',
    });
  });

  test('returns count 0 and null stats when a period has no readings', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    const dailyRes = await request(app)
      .get('/api/reports/daily?date=2025-10-15')
      .set('Authorization', `Bearer ${token}`);
    expect(dailyRes.status).toBe(200);
    expect(dailyRes.body).toEqual({
      type: 'daily',
      from: '2025-10-15',
      to: '2025-10-15',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });

    const mtdRes = await request(app)
      .get('/api/reports/month-to-date?date=2025-10-15')
      .set('Authorization', `Bearer ${token}`);
    expect(mtdRes.status).toBe(200);
    expect(mtdRes.body).toEqual({
      type: 'month-to-date',
      from: '2025-10-01',
      to: '2025-10-15',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });

    const monthlyRes = await request(app)
      .get('/api/reports/monthly?date=2025-10-15')
      .set('Authorization', `Bearer ${token}`);
    expect(monthlyRes.status).toBe(200);
    expect(monthlyRes.body).toEqual({
      type: 'monthly',
      from: '2025-09-01',
      to: '2025-09-30',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  test('computes daily stats and returns readings ordered by slot with slotLabel', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    // Insert out of slot order to verify explicit slot ordering in SQL.
    await seedReading(token, '2025-10-15', 'AFTER_DINNER', 200);
    await seedReading(token, '2025-10-15', 'MORNING_FASTING', 100);
    await seedReading(token, '2025-10-15', 'AFTER_LUNCH', 150);

    const res = await request(app)
      .get('/api/reports/daily?date=2025-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      type: 'daily',
      from: '2025-10-15',
      to: '2025-10-15',
      count: 3,
      highest: 200,
      lowest: 100,
      average: 150,
      readings: [
        {
          id: expect.any(Number),
          slot: 'MORNING_FASTING',
          slotLabel: 'Morning (fasting)',
          value: 100,
        },
        {
          id: expect.any(Number),
          slot: 'AFTER_LUNCH',
          slotLabel: 'After lunch',
          value: 150,
        },
        {
          id: expect.any(Number),
          slot: 'AFTER_DINNER',
          slotLabel: 'After dinner',
          value: 200,
        },
      ],
    });
  });

  test('defaults omitted or empty ?date to today in app timezone', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');
    await seedReading(token, today, 'MORNING_FASTING', 112);

    const omitted = await request(app)
      .get('/api/reports/daily')
      .set('Authorization', `Bearer ${token}`);

    expect(omitted.status).toBe(200);
    expect(omitted.body.from).toBe(today);
    expect(omitted.body.to).toBe(today);
    expect(omitted.body.count).toBe(1);

    const empty = await request(app)
      .get('/api/reports/daily?date=')
      .set('Authorization', `Bearer ${token}`);

    expect(empty.status).toBe(200);
    expect(empty.body.from).toBe(today);
    expect(empty.body.count).toBe(1);
  });

  test('month-to-date includes readings from 1st of month through selected date only', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    await seedReading(token, '2025-09-30', 'MORNING_FASTING', 80);
    await seedReading(token, '2025-10-01', 'MORNING_FASTING', 100);
    await seedReading(token, '2025-10-10', 'AFTER_LUNCH', 150);
    await seedReading(token, '2025-10-15', 'AFTER_DINNER', 200);
    await seedReading(token, '2025-10-20', 'MORNING_FASTING', 300);

    const res = await request(app)
      .get('/api/reports/month-to-date?date=2025-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      type: 'month-to-date',
      from: '2025-10-01',
      to: '2025-10-15',
      count: 3,
      highest: 200,
      lowest: 100,
      average: 150,
    });
  });

  test('previous-month report ignores current-month and earlier-month readings', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    await seedReading(token, '2025-08-31', 'MORNING_FASTING', 70);
    await seedReading(token, '2025-09-01', 'MORNING_FASTING', 100);
    await seedReading(token, '2025-09-18', 'AFTER_LUNCH', 150);
    await seedReading(token, '2025-09-30', 'AFTER_DINNER', 200);
    await seedReading(token, '2025-10-05', 'MORNING_FASTING', 400);

    const res = await request(app)
      .get('/api/reports/monthly?date=2025-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      type: 'monthly',
      from: '2025-09-01',
      to: '2025-09-30',
      count: 3,
      highest: 200,
      lowest: 100,
      average: 150,
    });
  });

  test('isolates report data by authenticated user', async () => {
    const userA = await registerUser('Asha', 'asha@example.com');
    const userB = await registerUser('Vikram', 'vikram@example.com');

    await seedReading(userA.token, '2025-10-15', 'MORNING_FASTING', 110);
    await seedReading(userB.token, '2025-10-15', 'AFTER_DINNER', 280);
    await seedReading(userB.token, '2025-09-15', 'MORNING_FASTING', 260);

    const dailyA = await request(app)
      .get('/api/reports/daily?date=2025-10-15')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(dailyA.status).toBe(200);
    expect(dailyA.body.count).toBe(1);
    expect(dailyA.body.highest).toBe(110);
    expect(dailyA.body.readings).toHaveLength(1);
    expect(dailyA.body.readings[0].value).toBe(110);

    const mtdA = await request(app)
      .get('/api/reports/month-to-date?date=2025-10-15')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(mtdA.status).toBe(200);
    expect(mtdA.body.count).toBe(1);
    expect(mtdA.body.highest).toBe(110);

    const monthlyA = await request(app)
      .get('/api/reports/monthly?date=2025-10-15')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(monthlyA.status).toBe(200);
    expect(monthlyA.body).toEqual({
      type: 'monthly',
      from: '2025-09-01',
      to: '2025-09-30',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  describe('GET /api/reports/chart', () => {
    test('returns ascending grouped daily points with 1-decimal averages for both ranges', async () => {
      const userA = await registerUser('Asha', 'asha@example.com');
      const userB = await registerUser('Vikram', 'vikram@example.com');

      await seedReading(userA.token, '2025-09-12', 'MORNING_FASTING', 100);
      await seedReading(userA.token, '2025-09-12', 'AFTER_LUNCH', 141);
      await seedReading(userA.token, '2025-10-05', 'AFTER_DINNER', 160);
      await seedReading(userA.token, '2025-10-01', 'MORNING_FASTING', 96);
      await seedReading(userA.token, '2025-10-01', 'AFTER_LUNCH', 151);
      await seedReading(userB.token, '2025-10-02', 'MORNING_FASTING', 250);

      const mtd = await request(app)
        .get('/api/reports/chart?range=month-to-date&date=2025-10-15')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(mtd.status).toBe(200);
      expect(mtd.body).toEqual({
        range: 'month-to-date',
        from: '2025-10-01',
        to: '2025-10-15',
        points: [
          {
            date: '2025-10-01',
            readings: { MORNING_FASTING: 96, AFTER_LUNCH: 151 },
            average: 123.5,
          },
          {
            date: '2025-10-05',
            readings: { AFTER_DINNER: 160 },
            average: 160,
          },
        ],
      });

      const prev = await request(app)
        .get('/api/reports/chart?range=previous-month&date=2025-10-15')
        .set('Authorization', `Bearer ${userA.token}`);

      expect(prev.status).toBe(200);
      expect(prev.body).toEqual({
        range: 'previous-month',
        from: '2025-09-01',
        to: '2025-09-30',
        points: [
          {
            date: '2025-09-12',
            readings: { MORNING_FASTING: 100, AFTER_LUNCH: 141 },
            average: 120.5,
          },
        ],
      });
    });

    test('returns empty points array when period has no readings and rejects invalid range', async () => {
      const { token } = await registerUser('Asha', 'asha@example.com');

      const empty = await request(app)
        .get('/api/reports/chart?date=2025-10-15')
        .set('Authorization', `Bearer ${token}`);
      expect(empty.status).toBe(200);
      expect(empty.body).toEqual({
        range: 'month-to-date',
        from: '2025-10-01',
        to: '2025-10-15',
        points: [],
      });

      const badRange = await request(app)
        .get('/api/reports/chart?range=yearly&date=2025-10-15')
        .set('Authorization', `Bearer ${token}`);
      expect(badRange.status).toBe(400);
      expect(badRange.body.error).toEqual({
        code: 'VALIDATION_ERROR',
        message: 'Range must be month-to-date or previous-month.',
        field: 'range',
      });
    });
  });
});
