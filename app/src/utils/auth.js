const BASE_URL = import.meta.env.VITE_API_URL || "/api/v1";

async function authFetch(path, options) {
  try {
    return await fetch(BASE_URL + path, options);
  } catch {
    const networkError = new Error(
      "Cannot reach the API. Check your connection and try again.",
    );
    networkError.status = 0;
    throw networkError;
  }
}
const TOKEN_KEY = "yuusell_token";
const REFRESH_KEY = "yuusell_refresh_token";
const USER_KEY = "yuusell_user";

function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

/** Login/register wrap tokens as `{ data: { user, tokens } }`. Refresh returns `{ data: { accessToken, refreshToken } }`. */
function readAuthTokens(json) {
  const data = json?.data ?? json;
  const nested = data?.tokens ?? data;
  const accessToken = nested?.accessToken;
  const refreshToken = nested?.refreshToken;
  if (!accessToken || !refreshToken) {
    throw new Error("Auth response missing tokens");
  }
  return {
    accessToken,
    refreshToken,
    user: data?.user ?? null,
  };
}

function persistSession({ accessToken, refreshToken, user }) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export async function loginUser(email, password) {
  const res = await authFetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: String(email || "").trim().toLowerCase(),
      password,
    }),
  });
  if (!res.ok) throw await res.json();
  const session = readAuthTokens(await res.json());
  persistSession(session);
  return session.user;
}

export function authErrorMessage(err, fallback = "Request failed") {
  if (!err) return fallback;
  if (typeof err === "string" && err.trim()) return err;
  const msg = err.message;
  if (Array.isArray(msg)) return msg.filter(Boolean).join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
}

export async function registerUser({
  email,
  password,
  phone,
  firstName,
  lastName,
  referralCode,
} = {}) {
  const payload = {
    email: String(email || "").trim().toLowerCase(),
    password,
  };
  if (firstName) payload.firstName = String(firstName).trim();
  if (lastName) payload.lastName = String(lastName).trim();
  if (phone) payload.phone = phone;
  if (referralCode) payload.referralCode = referralCode;

  const res = await authFetch("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({ message: "Registration failed" }));
  if (!res.ok) throw json;

  const data = json?.data ?? json;
  const onboardingToken = data?.onboardingToken ?? json?.onboardingToken ?? null;
  const nested = data?.tokens ?? data;
  if (nested?.accessToken && nested?.refreshToken) {
    const session = readAuthTokens(json);
    persistSession(session);
    return {
      user: session.user,
      onboardingToken,
      needsVerification: false,
    };
  }

  if (onboardingToken) {
    return {
      user: data?.user ?? null,
      onboardingToken,
      needsVerification: true,
    };
  }

  throw new Error("Auth response missing tokens");
}

export async function logoutUser() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    await authFetch("/auth/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (_) {}
  clearStoredSession();
}

export function isAuthenticated() {
  const token = localStorage.getItem(TOKEN_KEY);
  return !!token && token !== "undefined";
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw || raw === "undefined") return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function updateStoredUser(partial) {
  const current = getStoredUser() || {};
  const next = { ...current, ...partial };
  localStorage.setItem(USER_KEY, JSON.stringify(next));
  return next;
}

export async function refreshAccessToken() {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken || refreshToken === "undefined") {
    clearStoredSession();
    throw new Error("No refresh token");
  }

  const res = await authFetch("/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) {
    clearStoredSession();
    throw await res.json();
  }
  try {
    const session = readAuthTokens(await res.json());
    persistSession(session);
    return session.accessToken;
  } catch (err) {
    clearStoredSession();
    throw err;
  }
}

export async function loginWithGoogle(idToken) {
  const res = await authFetch("/auth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, role: "CUSTOMER" }),
  });
  if (!res.ok) throw await res.json();
  const session = readAuthTokens(await res.json());
  persistSession(session);
  return session.user;
}

export async function requestPasswordReset(email) {
  const res = await authFetch("/auth/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw await res.json();
  return res.json();
}

export async function resetPassword(token, newPassword) {
  const res = await authFetch("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword }),
  });
  if (!res.ok) throw await res.json();
  return res.json();
}
