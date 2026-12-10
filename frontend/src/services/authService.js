const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// =========================================
// DEVICE ID (browser fingerprint for trust-this-browser)
// =========================================

const DEVICE_ID_KEY = "foodstore_device_id";

function getDeviceId() {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

// =========================================
// API RESPONSE HANDLING
// =========================================

async function handleApiResponse(response, fallbackMessage) {
  const result = await response.json().catch(() => null);

  if (response.status === 403) {
    clearCsrfCache();
  }

  if (!response.ok) {
    const error = new Error(
      result?.message || result?.detail || result?.error || fallbackMessage,
    );

    error.status = response.status;
    throw error;
  }

  return result;
}

// =========================================
// CSRF
// =========================================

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

  const result = await handleApiResponse(
    response,
    "Unable to initialize a secure request. Please try again.",
  );

  cachedCsrf = result;
  return result;
}

// =========================================
// CURRENT USER
// =========================================

export async function getCurrentUser() {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  if (response.status === 401) {
    return null;
  }

  return handleApiResponse(response, "Unable to load your account.");
}

// =========================================
// LOGIN
// =========================================

export async function login(credentials, { trustBrowser = false } = {}) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({
      ...credentials,
      trustBrowser,
      deviceId: getDeviceId(),
    }),
  });

  return handleApiResponse(response, "Unable to sign in.");
}

// =========================================
// EMAIL VERIFICATION
// =========================================

export async function verifyCode({ email, code, purpose, trustBrowser = false }) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/verify-code`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ email, code, purpose, trustBrowser, deviceId: getDeviceId() }),
  });

  return handleApiResponse(response, "Unable to verify your code.");
}

export async function resendCode({ email, purpose = "REGISTRATION" }) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/resend-code`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ email, purpose }),
  });

  return handleApiResponse(response, "Unable to resend verification code.");
}

// =========================================
// REGISTER
// =========================================

export async function register(userData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(userData),
  });

  return handleApiResponse(response, "Unable to create your account.");
}

// =========================================
// LOGOUT
// =========================================

export async function logout() {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
  });

  if (response.status === 204 || response.ok) {
    return true;
  }

  return handleApiResponse(response, "Unable to sign out.");
}

// =========================================
// PROFILE & SECURITY
// =========================================

export async function updateProfile(profileData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/customer/profile`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(profileData),
  });

  return handleApiResponse(response, "Unable to update profile.");
}

export async function changePassword({ currentPassword, newPassword }) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/customer/security/password`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  return handleApiResponse(response, "Unable to change password.");
}

export async function changeEmail({ currentPassword, newEmail }) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/customer/security/email`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ currentPassword, newEmail }),
  });

  return handleApiResponse(response, "Unable to change email.");
}

export async function verifyEmailChange({ newEmail, code }) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/customer/security/email/verify`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ newEmail, code }),
  });

  return handleApiResponse(response, "Unable to verify email change.");
}
