import { refreshAccessToken } from "./auth";

let refreshPromise = null;

const BASE_URL = import.meta.env.VITE_API_URL || "/api/v1";

function requestHeaders(token, options = {}) {
  return {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request(path, options = {}, token) {
  try {
    return await fetch(BASE_URL + path, {
      ...options,
      headers: {
        ...requestHeaders(token, options),
        ...(options.headers || {}),
      },
    });
  } catch (err) {
    const networkError = new Error(
      "Cannot reach the API. Check your connection and try again.",
    );
    networkError.status = 0;
    networkError.cause = err;
    throw networkError;
  }
}

export const api = async (path, options = {}) => {
  const token = localStorage.getItem("yuusell_token");

  let res = await request(path, options, token);

  if (res.status === 401) {
    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const newToken = await refreshPromise;
      res = await request(path, options, newToken);
    } catch (_) {
      // Refresh failed — fall through and throw the original 401 response below.
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: "Request failed" }));
    error.status = error.status || res.status;
    error.statusCode = error.statusCode || res.status;
    throw error;
  }

  return res.json();
};
