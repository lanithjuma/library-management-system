import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { postJson } from '../api.js';

const TOKEN_KEY = 'library_token';
const AuthContext = createContext(null);

function decodeToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function isUsable(token) {
  const payload = token && decodeToken(token);
  return !!payload && (!payload.exp || payload.exp * 1000 > Date.now());
}

function readStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    return isUsable(token) ? token : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readStoredToken);

  const saveSession = useCallback((newToken) => {
    try {
      localStorage.setItem(TOKEN_KEY, newToken);
    } catch {
      /* storage unavailable: the session just won't survive a refresh */
    }
    setToken(newToken);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const data = await postJson('/auth/login', { email, password });
      saveSession(data.access_token);
    },
    [saveSession],
  );

  // /auth/register returns { user, access_token }, so signing up also signs in.
  const register = useCallback(
    async (name, email, password) => {
      const data = await postJson('/auth/register', { name, email, password });
      saveSession(data.access_token);
    },
    [saveSession],
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    setToken(null);
  }, []);

  const value = useMemo(() => {
    const payload = token ? decodeToken(token) : null;
    const user = payload ? { id: payload.sub, email: payload.email, role: payload.role } : null;
    return { user, token, isAuthenticated: !!user, login, register, logout };
  }, [token, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
