/**
 * Operational HTTP error carrying a stable error code and optional input field name.
 */
export class AppError extends Error {
  constructor(status, code, message, field = null) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.field = field;
    this.isOperational = true;
  }
}
