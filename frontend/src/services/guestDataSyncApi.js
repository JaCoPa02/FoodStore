import { initializeGuestSession } from "./cartApi";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

async function handleResponse(response) {
  const result = await response.json().catch(() => null);

  if (response.status === 403) {
    clearCsrfCache();
  }

  if (!response.ok) {
    const error = new Error(
      result?.message ||
        result?.detail ||
        result?.error ||
        `Request failed: ${response.status}`,
    );

    error.status = response.status;
    error.result = result;
    throw error;
  }

  return result;
}

// CSRF token cached in-module to halve write-request round-trips.
// Invalidated on 403.
let cachedCsrf = null;

export function clearCsrfCache() {
  cachedCsrf = null;
}

async function getCsrfToken() {
  if (cachedCsrf) {
    return cachedCsrf;
  }

  const response = await fetch(`${API_BASE_URL}/auth/csrf`, {
    credentials: "include",
  });

  const result = await handleResponse(response);

  if (!result?.token || !result?.headerName) {
    throw new Error("Unable to initialize a secure request.");
  }

  cachedCsrf = result;
  return result;
}

export async function checkGuestDataStatus() {
  const guestSessionId = await initializeGuestSession();

  const response = await fetch(
    `${API_BASE_URL}/guest-session/status?guestSessionId=${encodeURIComponent(
      guestSessionId,
    )}`,
    {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    },
  );

  return handleResponse(response);
}

export async function synchronizeGuestData(cartChoice = null) {
  const guestSessionId = await initializeGuestSession();
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/guest-session/sync`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({
      guestSessionId,
      cartChoice,
    }),
  });

  return handleResponse(response);
}
