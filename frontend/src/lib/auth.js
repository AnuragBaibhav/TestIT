const TOKEN_KEY = "testit_access_token";
const USER_KEY = "testit_user_cache";
let inMemoryAccessToken = null;
let csrfToken = null;

export function setAccessToken(token) {
  inMemoryAccessToken = token || null;
  if (typeof window !== "undefined") {
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_KEY, token);
        window.sessionStorage.setItem(TOKEN_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_KEY);
        window.sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch {
      // ignore storage quota errors
    }
  }
}

export function getAccessToken() {
  if (inMemoryAccessToken) return inMemoryAccessToken;
  if (typeof window !== "undefined") {
    try {
      const stored =
        window.sessionStorage.getItem(TOKEN_KEY) ||
        window.localStorage.getItem(TOKEN_KEY);
      if (stored) {
        inMemoryAccessToken = stored;
        return stored;
      }
    } catch {
      // ignore storage errors
    }
  }
  return null;
}

export function clearAccessToken() {
  inMemoryAccessToken = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(USER_KEY);
    } catch {
      // ignore storage errors
    }
  }
}

export function saveCachedUser(user) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(USER_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getCachedUser() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function syncSessionCookies(role) {
  if (typeof document === "undefined" || !role) return;
  document.cookie = `testit_role=${role}; path=/; max-age=604800; SameSite=Lax`;
  document.cookie = "testit_session=active; path=/; max-age=604800; SameSite=Lax";
  document.cookie = "testit_demo=; Max-Age=0; path=/";
}

export function clearSessionCookies() {
  if (typeof document === "undefined") return;
  document.cookie = "testit_session=; Max-Age=0; path=/";
  document.cookie = "testit_demo=; Max-Age=0; path=/";
  document.cookie = "testit_role=; Max-Age=0; path=/";
}

export function setCsrfToken(token) {
  csrfToken = token;
}

export function getCsrfToken() {
  if (csrfToken) return csrfToken;
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : null;
  }
  return null;
}
