const TOKEN_KEY = "token";

function decode(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

// Returns the stored JWT, or null if there is none, it's malformed, or it has expired.
export function getToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const payload = decode(token);
    if (payload && (!payload.exp || payload.exp * 1000 > Date.now())) return token;
    localStorage.removeItem(TOKEN_KEY); // clean up a bad or expired token
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Turns an axios error into a message a user can read.
// Nest sends { message: string } or { message: string[] } for validation errors.
export function errorMessage(err) {
  const message = err.response?.data?.message;
  if (Array.isArray(message)) return message.join(". ");
  if (message) return message;
  if (err.request && !err.response) return "Can't reach the server. Check your connection.";
  return "Something went wrong. Please try again.";
}
