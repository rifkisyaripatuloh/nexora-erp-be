export class AppError extends Error {
  constructor(statusCode, message, errors = null, messageKey = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.messageKey = messageKey;
    this.isOperational = true;
  }
}

export function badRequest(message, errors = null, messageKey = null) {
  return new AppError(400, message, errors, messageKey);
}

export function unauthorized(message = 'Unauthorized', messageKey = 'unauthorized') {
  return new AppError(401, message, null, messageKey);
}

export function forbidden(message = 'Forbidden', messageKey = 'forbidden') {
  return new AppError(403, message, null, messageKey);
}

export function notFound(message = 'Not found', messageKey = 'notFound') {
  return new AppError(404, message, null, messageKey);
}

export function conflict(message = 'Conflict', messageKey = 'conflict') {
  return new AppError(409, message, null, messageKey);
}
