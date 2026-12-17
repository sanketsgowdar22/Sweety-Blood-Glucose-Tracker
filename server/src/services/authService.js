import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import config from '../config.js';
import pool from '../db.js';
import { AppError } from '../utils/AppError.js';

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId) {
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Registers a new user, hashes their password with bcrypt, and returns { user, token }.
 */
export async function register({ name, email, password }) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter your name.', 'name');
  }
  if (trimmedName.length > 100) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Name must be 100 characters or fewer.', 'name');
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.', 'email');
  }

  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Password must be at least 8 characters.',
      'password'
    );
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [trimmedName, normalizedEmail, passwordHash]
    );
    const user = rows[0];
    const token = signToken(user.id);
    return { user, token };
  } catch (err) {
    // Handle unique index violation (users_email_unique) cleanly even under concurrent signups.
    if (err.code === '23505') {
      throw new AppError(409, 'CONFLICT', 'An account with this email already exists.', 'email');
    }
    throw err;
  }
}

/**
 * Verifies user credentials and returns { user, token }.
 */
export async function login({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter your email.', 'email');
  }
  if (typeof password !== 'string' || password.length === 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter your password.', 'password');
  }

  const { rows } = await pool.query(
    `SELECT id, name, email, password_hash
     FROM users
     WHERE lower(email) = $1`,
    [normalizedEmail]
  );

  const row = rows[0];
  if (!row) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const matches = await bcrypt.compare(password, row.password_hash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const user = { id: row.id, name: row.name, email: row.email };
  const token = signToken(user.id);
  return { user, token };
}

/**
 * Fetches the authenticated user's public profile (never exposing password_hash).
 */
export async function getMe(userId) {
  const { rows } = await pool.query(
    `SELECT id, name, email
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!rows[0]) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
  }

  return rows[0];
}
