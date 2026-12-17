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

describe('Readings API', () => {
  let today;
  let yesterday;

  beforeAll(async () => {
    await ensureTestSchema();
    today = getTodayInTimezone(config.appTimezone);
    const [y, m, d] = today.split('-').map(Number);
    const prev = new Date(Date.UTC(y, m - 1, d - 1));
    yesterday = prev.toISOString().slice(0, 10);
  });

  beforeEach(async () => {
    await truncateAll();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  test('requires an auth token for all reading endpoints', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('creates a reading, enforces duplicate slot and max-4-per-day rules', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 142 });

    expect(created.status).toBe(201);
    expect(created.body).toEqual({
      id: expect.any(Number),
      date: today,
      slot: 'AFTER_LUNCH',
      slotLabel: 'After lunch',
      value: 142,
    });

    const dup = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 150 });

    expect(dup.status).toBe(409);
    expect(dup.body.error).toEqual({
      code: 'DUPLICATE_SLOT',
      message: 'You already have an After lunch reading for this date.',
      field: 'slot',
    });

    for (const [slot, value] of [
      ['MORNING_FASTING', 95],
      ['AFTER_BREAKFAST', 130],
      ['AFTER_DINNER', 155],
    ]) {
      const r = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot, value });
      expect(r.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 120 });

    expect(fifth.status).toBe(409);
    expect(fifth.body.error).toEqual({
      code: 'MAX_READINGS_PER_DAY',
      message: 'You can add only 4 readings per day.',
      field: 'date',
    });
  });

  test('lists readings sorted by date descending and slot order, with optional ?date filter', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: yesterday, slot: 'AFTER_DINNER', value: 160 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 140 });
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 92 });

    const all = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${token}`);

    expect(all.status).toBe(200);
    expect(all.body.map((r) => `${r.date}:${r.slot}`)).toEqual([
      `${today}:MORNING_FASTING`,
      `${today}:AFTER_LUNCH`,
      `${yesterday}:AFTER_DINNER`,
    ]);

    const filtered = await request(app)
      .get(`/api/readings?date=${yesterday}`)
      .set('Authorization', `Bearer ${token}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body).toHaveLength(1);
    expect(filtered.body[0].date).toBe(yesterday);
  });

  test('prevents User A from reading, editing, or deleting User B readings (returns 404)', async () => {
    const userA = await registerUser('Asha', 'asha@example.com');
    const userB = await registerUser('Vikram', 'vikram@example.com');

    const createdByB = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 105 });

    const listA = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(listA.status).toBe(200);
    expect(listA.body).toEqual([]);

    const editA = await request(app)
      .put(`/api/readings/${createdByB.body.id}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 110 });
    expect(editA.status).toBe(404);

    const deleteA = await request(app)
      .delete(`/api/readings/${createdByB.body.id}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(deleteA.status).toBe(404);
  });

  test('supports editing value/slot/date and respects target-day max-4 rule', async () => {
    const { token } = await registerUser('Asha', 'asha@example.com');

    for (const [slot, value] of [
      ['MORNING_FASTING', 95],
      ['AFTER_BREAKFAST', 130],
      ['AFTER_LUNCH', 145],
      ['AFTER_DINNER', 160],
    ]) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: yesterday, slot, value });
    }

    const todayReading = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 98 });

    // Updating value on the same slot must not trigger duplicate-slot error.
    const sameSlotEdit = await request(app)
      .put(`/api/readings/${todayReading.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING_FASTING', value: 102 });
    expect(sameSlotEdit.status).toBe(200);
    expect(sameSlotEdit.body.value).toBe(102);

    // Moving to a day that already has 4 readings must be rejected.
    const moveToFullDay = await request(app)
      .put(`/api/readings/${todayReading.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: yesterday, slot: 'MORNING_FASTING', value: 102 });
    expect(moveToFullDay.status).toBe(409);
    expect(moveToFullDay.body.error.message).toBe('You can add only 4 readings per day.');

    const deleted = await request(app)
      .delete(`/api/readings/${todayReading.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
  });
});
