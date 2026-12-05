export const API_URL = import.meta.env.VITE_API_URL;

async function parseError(res) {
  let message = `Request failed (${res.status})`;
  try {
    const body = await res.json();
    // Nest returns { message: string } or { message: string[] } for validation errors
    if (body?.message) {
      message = Array.isArray(body.message) ? body.message.join('. ') : body.message;
    }
  } catch {
    /* body wasn't JSON; keep the default message */
  }
  const err = new Error(message);
  err.status = res.status;
  return err;
}

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Can’t reach the server. Check your connection and try again.');
  }
  if (!res.ok) throw await parseError(res);
  return res.json();
}

// opts: { token, signal }
export const getJson = (path, opts) => request(path, opts);
export const postJson = (path, body, opts = {}) => request(path, { ...opts, method: 'POST', body });
export const patchJson = (path, body = {}, opts = {}) => request(path, { ...opts, method: 'PATCH', body });
