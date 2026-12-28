import type { SessionStore } from "../../application/ports";

// Sesión de administrador: un JWT en localStorage. La autorización real la hace la API.

const TOKEN_KEY = "admin_token";
const EXPIRES_KEY = "admin_token_expires_at";
const SESSION_EVENT = "admin-session-changed";

/**
 * Duración del token según el servidor (exp - iat). Se cuenta desde que se
 * recibe, así un reloj local desajustado no invalida un token recién emitido.
 */
function lifetimeMs(token: string): number {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp, iat } = JSON.parse(atob(payload)) as {
      exp?: unknown;
      iat?: unknown;
    };
    if (typeof exp !== "number" || typeof iat !== "number") return 0;
    return (exp - iat) * 1000;
  } catch {
    return 0;
  }
}

/** Devuelve el token vigente, o null si no hay sesión o ya venció. */
export function getAdminToken(): string | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiresAt = Number(localStorage.getItem(EXPIRES_KEY));
  return token && Date.now() < expiresAt ? token : null;
}

export function setAdminToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EXPIRES_KEY, String(Date.now() + lifetimeMs(token)));
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearAdminToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRES_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function subscribeToSession(callback: () => void): () => void {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export const sessionStore: SessionStore = {
  getToken: getAdminToken,
  save: setAdminToken,
  clear: clearAdminToken,
  subscribe: subscribeToSession,
};
