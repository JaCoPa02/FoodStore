const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

const GUEST_SESSION_KEY = "foodstore_guest_session_id";
const LEGACY_GUEST_ID_KEY = "foodstore_guest_id";
const GUEST_ORDERS_KEY = "foodstore_guest_orders";
const GUEST_SESSION_VERSION_KEY = "foodstore_guest_session_v2_initialized";

let guestSessionPromise = null;

// =========================================
// API RESPONSE
// =========================================

async function handleApiResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const result = await response.json().catch(() => null);

  if (response.status === 403) {
    // CSRF token rotated or expired; clear cache so next mutation re-fetches.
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
    throw error;
  }

  return result;
}

// =========================================
// CSRF TOKEN
// =========================================

// CSRF token cached in-module to halve write-request round-trips
// (one GET /auth/csrf instead of one per mutation). Invalidated on 403.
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

  const result = await handleApiResponse(response);

  if (!result?.token || !result?.headerName) {
    throw new Error("Unable to initialize a secure request. Please try again.");
  }

  cachedCsrf = result;
  return result;
}

// =========================================
// INITIALIZE SERVER GUEST SESSION
// =========================================

export async function initializeGuestSession() {
  if (guestSessionPromise) {
    return guestSessionPromise;
  }

  guestSessionPromise = (async () => {
    // Discard old test guest data once.
    if (!localStorage.getItem(GUEST_SESSION_VERSION_KEY)) {
      localStorage.removeItem(GUEST_SESSION_KEY);
      localStorage.removeItem(LEGACY_GUEST_ID_KEY);
      localStorage.removeItem(GUEST_ORDERS_KEY);

      localStorage.setItem(GUEST_SESSION_VERSION_KEY, "true");
    }

    const response = await fetch(`${API_BASE_URL}/guest-session/current`, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
    });

    const result = await handleApiResponse(response);

    if (!result?.guestSessionId) {
      throw new Error("Unable to initialize your guest session.");
    }

    // This ID is an identifier, not a secret.
    // The secret stays inside the HttpOnly cookie.
    localStorage.setItem(GUEST_SESSION_KEY, result.guestSessionId);

    return result.guestSessionId;
  })();

  try {
    return await guestSessionPromise;
  } catch (error) {
    guestSessionPromise = null;
    throw error;
  }
}

// =========================================
// SHARED REQUEST
// =========================================

async function request(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = await getCsrfToken();
    headers[csrf.headerName] = csrf.token;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    method,
    credentials: "include",
    headers,
  });

  return handleApiResponse(response);
}

// =========================================
// GUEST CART
// =========================================

const guestCartApi = {
  async getCart() {
    const guestSessionId = await initializeGuestSession();

    return request(`/cart/${encodeURIComponent(guestSessionId)}`);
  },

  async addItem(productId, quantity = 1) {
    const guestSessionId = await initializeGuestSession();

    return request(`/cart/${encodeURIComponent(guestSessionId)}/items`, {
      method: "POST",
      body: JSON.stringify({
        productId,
        quantity,
      }),
    });
  },

  async updateItem(cartItemId, quantity) {
    const guestSessionId = await initializeGuestSession();

    return request(
      `/cart/${encodeURIComponent(guestSessionId)}/items/${cartItemId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      },
    );
  },

  async removeItem(cartItemId) {
    const guestSessionId = await initializeGuestSession();

    return request(
      `/cart/${encodeURIComponent(guestSessionId)}/items/${cartItemId}`,
      {
        method: "DELETE",
      },
    );
  },
};

// =========================================
// CUSTOMER CART
// =========================================

const customerCartApi = {
  getCart() {
    return request("/customer/cart");
  },

  addItem(productId, quantity = 1) {
    return request("/customer/cart/items", {
      method: "POST",
      body: JSON.stringify({
        productId,
        quantity,
      }),
    });
  },

  updateItem(cartItemId, quantity) {
    return request(`/customer/cart/items/${cartItemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
  },

  removeItem(cartItemId) {
    return request(`/customer/cart/items/${cartItemId}`, {
      method: "DELETE",
    });
  },
};

// =========================================
// PUBLIC CART API
// =========================================

export const cartApi = {
  initializeGuestSession,

  getCart: guestCartApi.getCart,
  addItem: guestCartApi.addItem,
  updateItem: guestCartApi.updateItem,
  removeItem: guestCartApi.removeItem,

  getCustomerCart: customerCartApi.getCart,
  addCustomerItem: customerCartApi.addItem,
  updateCustomerItem: customerCartApi.updateItem,
  removeCustomerItem: customerCartApi.removeItem,
};
