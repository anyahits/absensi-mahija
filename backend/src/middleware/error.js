import { env } from '../config/env.js';

export function notFoundHandler(_req, res) {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || 500;
  const payload = {
    success: false,
    message: err.message || 'Terjadi kesalahan pada server.',
  };
  if (err.code) payload.code = err.code;
  if (err.details) payload.details = err.details;

  if (status >= 500) {
    // Never leak stack traces / sheet errors to clients in production.
    console.error('[error]', err);
    if (env.isProd) payload.message = 'Terjadi kesalahan pada server.';
  }

  res.status(status).json(payload);
}
