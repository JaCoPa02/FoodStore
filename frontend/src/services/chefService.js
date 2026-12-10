const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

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

  if (!result?.token || !result?.headerName) {
    throw new Error("Unable to initialize a secure request.");
  }

  cachedCsrf = result;
  return result;
}

// =========================================
// CHEF QUEUE
// =========================================

export async function getKitchenQueue({ page = 0, size = 10, sort = "asc" } = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size), sort });

  const response = await fetch(`${API_BASE_URL}/chef/queue?${params}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load kitchen queue.");
}

export async function getKitchenOrder(orderId) {
  const response = await fetch(`${API_BASE_URL}/chef/orders/${orderId}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load order details.");
}

export async function startPreparation(orderId, chefEmail) {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/chef/orders/${orderId}/start-preparation?chefEmail=${encodeURIComponent(chefEmail)}`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    },
  );

  return handleApiResponse(response, "Unable to start preparation.");
}

export async function markReady(orderId, chefEmail) {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/chef/orders/${orderId}/mark-ready?chefEmail=${encodeURIComponent(chefEmail)}`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    },
  );

  return handleApiResponse(response, "Unable to mark order ready.");
}
