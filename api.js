export const API_URL = import.meta.env.VITE_API_URL;

// Small fetch wrapper: throws an Error carrying the HTTP status on non-2xx.
export async function getJson(path, { signal } = {}) {
  const res = await fetch(`${API_URL}${path}`, { signal });
  if (!res.ok) {
    const err = new Error(`Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
