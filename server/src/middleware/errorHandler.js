import { AppError } from '../utils/AppError.js';

/**
 * Formats all errors into the consistent API envelope:
 * { error: { code, message, field? } }.
 */
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    const payload = {
      code: err.code,
      message: err.message,
    };
    if (err.field) {
      payload.field = err.field;
    }
    return res.status(err.status).json({ error: payload });
  }

  // Handle malformed JSON request bodies cleanly rather than returning 500.
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
    },
  });
}
