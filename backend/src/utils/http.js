/**
 * Standardized API response envelope + a typed application error.
 * Every endpoint returns { success, data?, message?, error? }.
 */

export class ApiError extends Error {
  constructor(statusCode, message, code = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isApiError = true;
  }
}

export const httpError = {
  badRequest: (msg = 'Bad request', code) => new ApiError(400, msg, code),
  unauthorized: (msg = 'Unauthorized', code) => new ApiError(401, msg, code),
  forbidden: (msg = 'Forbidden', code) => new ApiError(403, msg, code),
  notFound: (msg = 'Not found', code) => new ApiError(404, msg, code),
  conflict: (msg = 'Conflict', code) => new ApiError(409, msg, code),
  unprocessable: (msg = 'Unprocessable entity', code) => new ApiError(422, msg, code),
};

export function sendSuccess(res, data = null, message = undefined, status = 200) {
  return res.status(status).json({ success: true, message, data });
}

/** Wrap async route handlers so thrown errors hit the error middleware. */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
