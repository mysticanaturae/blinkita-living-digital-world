import { supabaseConfig, getSupabaseConfigurationStatus } from "./supabaseConfig.js";

const SESSION_STORAGE_KEY = "blinkita.supabase.session";
const REFRESH_MARGIN_SECONDS = 60;

const authListeners = new Set();
let refreshPromise = null;

function ensureConfigured() {
  const status = getSupabaseConfigurationStatus();
  if (!status.configured) {
    throw new Error(status.message);
  }
}

function getStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function readStoredSession() {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredSession(session) {
  const storage = getStorage();
  if (!storage) return;

  try {
    if (session) storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    else storage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    throw new Error("This browser cannot retain the sign-in session.");
  }
}

function notifyAuthListeners(event, session) {
  authListeners.forEach((listener) => {
    try {
      listener(event, session);
    } catch (error) {
      console.error("BLINKITA auth listener failed:", error);
    }
  });
}

async function authRequest(path, options = {}) {
  ensureConfigured();
  const response = await fetch(`${supabaseConfig.url}/auth/v1/${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      apikey: supabaseConfig.anonKey,
      ...(options.headers || {})
    }
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.msg || payload.message || payload.error_description || "Authentication request failed.");
    error.status = response.status;
    error.code = payload.code || payload.error || null;
    throw error;
  }
  return payload;
}

function normalizeSession(payload) {
  if (!payload?.access_token || !payload?.refresh_token) return null;
  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    token_type: payload.token_type || "bearer",
    expires_at: payload.expires_at || (payload.expires_in
      ? Math.floor(Date.now() / 1000) + payload.expires_in
      : null),
    user: payload.user || null
  };
}

export function isInvalidRefreshTokenError(error) {
  if (error?.status !== 400 && error?.status !== 401) return false;
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();
  return [
    "invalid_grant",
    "refresh_token_not_found",
    "refresh_token_already_used",
    "invalid_refresh_token"
  ].includes(code) || message.includes("refresh token") && (
    message.includes("invalid") || message.includes("not found") || message.includes("already used")
  );
}

async function refreshSession(session) {
  if (!session?.refresh_token) return null;
  if (refreshPromise) return refreshPromise;

  refreshPromise = authRequest("token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: session.refresh_token })
  })
    .then((payload) => {
      const nextSession = normalizeSession(payload);
      if (!nextSession) {
        throw new Error("The authentication service returned an incomplete refreshed session.");
      }
      writeStoredSession(nextSession);
      notifyAuthListeners("TOKEN_REFRESHED", nextSession);
      return nextSession;
    })
    .catch((error) => {
      if (isInvalidRefreshTokenError(error)) {
        writeStoredSession(null);
        notifyAuthListeners("SIGNED_OUT", null);
      }
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export async function getSession() {
  ensureConfigured();
  const session = readStoredSession();
  if (!session) return null;

  if (session.expires_at && session.expires_at <= Math.floor(Date.now() / 1000) + REFRESH_MARGIN_SECONDS) {
    return refreshSession(session);
  }
  return session;
}

export async function signUp({ email, password, displayName = "" }) {
  const payload = await authRequest("signup", {
    method: "POST",
    body: JSON.stringify({
      email: email.trim(),
      password,
      data: { full_name: displayName.trim() }
    })
  });

  const session = normalizeSession(payload);
  if (session) {
    writeStoredSession(session);
    notifyAuthListeners("SIGNED_IN", session);
  }
  return { user: payload.user || session?.user || null, session, needsEmailConfirmation: !session };
}

export async function signInWithPassword({ email, password }) {
  const payload = await authRequest("token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email: email.trim(), password })
  });
  const session = normalizeSession(payload);
  if (!session) throw new Error("The authentication service did not return a valid session.");

  writeStoredSession(session);
  notifyAuthListeners("SIGNED_IN", session);
  return { user: session.user, session };
}

export async function signOut() {
  const session = readStoredSession();
  if (session?.access_token) {
    await authRequest("logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}` }
    });
  }
  writeStoredSession(null);
  notifyAuthListeners("SIGNED_OUT", null);
}

export function onAuthStateChange(callback) {
  authListeners.add(callback);
  return () => authListeners.delete(callback);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session?.access_token) return null;

  const payload = await authRequest("user", {
    method: "GET",
    headers: { Authorization: `Bearer ${session.access_token}` }
  });
  return payload || null;
}

export async function supabaseTableRequest(table, {
  method = "GET",
  query = "",
  body,
  returning = "representation"
} = {}) {
  if (!/^[a-z][a-z0-9_]*$/.test(table)) {
    throw new Error("Invalid database table name.");
  }

  const session = await getSession();
  if (!session?.access_token) throw new Error("Please sign in to continue.");

  const response = await fetch(`${supabaseConfig.url}/rest/v1/${table}${query ? `?${query}` : ""}`, {
    method,
    headers: {
      apikey: supabaseConfig.anonKey,
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      Prefer: `return=${returning}`
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.message || payload?.hint || "The Academy cloud request failed.");
  }
  return payload;
}

if (typeof globalThis.addEventListener === "function") {
  globalThis.addEventListener("storage", (event) => {
    if (event.key === SESSION_STORAGE_KEY) {
      const nextSession = readStoredSession();
      notifyAuthListeners(nextSession ? "SIGNED_IN" : "SIGNED_OUT", nextSession);
    }
  });
}
