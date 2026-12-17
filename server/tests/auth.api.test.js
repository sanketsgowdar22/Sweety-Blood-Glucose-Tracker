import request from 'supertest';
import app from '../src/app.js';
import pool from '../src/db.js';
import { closeTestDb, ensureTestSchema, truncateAll } from './helpers/testDb.js';

describe('Auth API', () => {
  beforeAll(async () => {
    await ensureTestSchema();
  });

  beforeEach(async () => {
    await truncateAll();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  describe('POST /api/auth/register', () => {
    test('creates a user, returns token, and stores a bcrypt password hash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha',
        email: '  Asha@Example.com ',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Asha',
        email: 'asha@example.com',
      });
      expect(res.body.user.password_hash).toBeUndefined();

      const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [
        res.body.user.id,
      ]);
      expect(rows[0].password_hash).not.toBe('password123');
      expect(rows[0].password_hash.startsWith('$2')).toBe(true);
    });

    test('returns 409 when registering with an existing email regardless of case', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Asha',
        email: 'asha@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha Duplicate',
        email: 'ASHA@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({
        code: 'CONFLICT',
        field: 'email',
      });
    });

    test('returns 400 when password is shorter than 8 characters', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha',
        email: 'asha@example.com',
        password: 'short',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        field: 'password',
      });
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Asha',
        email: 'asha@example.com',
        password: 'password123',
      });
    });

    test('returns 200 with user and token for valid credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: '  ASHA@EXAMPLE.COM ',
        password: 'password123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Asha',
        email: 'asha@example.com',
      });
      expect(res.body.user.password_hash).toBeUndefined();
    });

    test('returns 401 with generic message for wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'asha@example.com',
        password: 'wrong-password',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password.');
    });

    test('returns 401 with the same message for unknown email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password.');
    });
  });

  describe('GET /api/auth/me', () => {
    test('returns 401 when no token is provided', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.error).toMatchObject({
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      });
    });

    test('returns 401 when token is invalid', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-real-jwt');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('returns the authenticated user profile when token is valid', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Asha',
        email: 'asha@example.com',
        password: 'password123',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        user: {
          id: registerRes.body.user.id,
          name: 'Asha',
          email: 'asha@example.com',
        },
      });
    });
  });
});
