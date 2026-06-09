import { ApiError } from '../utils/http.js';

/**
 * Validate `req[source]` against a Zod schema, replacing it with the parsed
 * (coerced) result. On failure responds with a 400 + field messages.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      const message = details.map((d) => `${d.field}: ${d.message}`).join('; ');
      const err = new ApiError(400, message || 'Validasi gagal', 'VALIDATION_ERROR');
      err.details = details;
      return next(err);
    }
    req[source] = result.data;
    next();
  };
}
