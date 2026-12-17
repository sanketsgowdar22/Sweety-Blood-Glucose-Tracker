import jwt from 'jsonwebtoken';
import config from '../config.js';
import { AppError } from '../utils/AppError.js';

/**
 * Verifies the Authorization Bearer JWT and attaches req.user = { id }.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token.'));
    }

    req.user = { id: userId };
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token.'));
  }
}
