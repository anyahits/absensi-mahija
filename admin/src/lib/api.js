// Thin fetch wrapper that attaches the JWT and unwraps the API envelope.

const BASE = import.meta.env.VITE_API_BASE_URL || '';
const TOKEN_KEY = 'absensi_admin_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(path, { method = 'GET', body, raw = false } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (raw) {
    if (!res.ok) throw new ApiError('Gagal mengunduh data', res.status);
    return res;
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok || !payload?.success) {
    const message = payload?.message || `Request gagal (${res.status})`;
    if (res.status === 401) tokenStore.clear();
    throw new ApiError(message, res.status, payload?.code);
  }
  return payload.data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  raw: (p) => request(p, { raw: true }),
};
