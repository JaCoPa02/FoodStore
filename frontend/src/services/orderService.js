const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

// Must match the key used by useGuestCart.js.
const GUEST_SESSION_KEY = "foodstore_guest_session_id";

// Legacy key retained for compatibility with existing guest sessions.
const LEGACY_GUEST_ID_KEY = "foodstore_guest_id";

const GUEST_ORDERS_KEY = "foodstore_guest_orders";

/* =========================================
   GUEST SESSION
========================================= */

function getGuestSessionId() {
  let guestSessionId = localStorage.getItem(GUEST_SESSION_KEY);

  if (!guestSessionId) {
    // Reuse the previous guest ID if one exists.
    guestSessionId = localStorage.getItem(LEGACY_GUEST_ID_KEY);
  }

  if (!guestSessionId) {
    guestSessionId = crypto.randomUUID();
  }

  // Keep both keys synchronized for compatibility.
  localStorage.setItem(GUEST_SESSION_KEY, guestSessionId);
  localStorage.setItem(LEGACY_GUEST_ID_KEY, guestSessionId);

  return guestSessionId;
}

/* =========================================
   API RESPONSE HANDLING
========================================= */

async function handleApiResponse(response, fallbackMessage) {
  const result = await response.json().catch(() => null);

  if (response.status === 403) {
    // CSRF token rotated or expired; clear cache so next mutation re-fetches.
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

/* =========================================
   CSRF
========================================= */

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

/* =========================================
   GUEST ORDER STORAGE
========================================= */

function getSavedGuestOrders() {
  try {
    const saved = localStorage.getItem(GUEST_ORDERS_KEY);
    const orders = saved ? JSON.parse(saved) : [];

    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

/**
 * Returns the saved tracking token for a guest order, if one was stored
 * at checkout. Used to prove ownership when generating a pickup code.
 */
export function getGuestTrackingToken(orderCode) {
  if (!orderCode) {
    return null;
  }

  const saved = getSavedGuestOrders().find(
    (order) => order.orderCode === orderCode.trim().toUpperCase(),
  );

  return saved ? saved.trackingToken : null;
}

function saveGuestOrder(orderCode, trackingToken) {
  if (!orderCode || !trackingToken) {
    return;
  }

  const orders = getSavedGuestOrders();

  const updatedOrders = [
    ...orders.filter((order) => order.orderCode !== orderCode),
    { orderCode, trackingToken },
  ];

  localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(updatedOrders));
}

/* =========================================
   PLACE ORDER
========================================= */

export async function placeOrder(orderDetails, cart) {
  const orderItems = cart.map((item) => {
    const productId = item.productId ?? item.product?.id ?? item.id;
    const quantity = Number(item.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
      throw new Error(
        `Invalid cart item: ${
          item.productName ?? item.name ?? "Unknown product"
        }`,
      );
    }

    return {
      productId: Number(productId),
      quantity,
    };
  });

  const requestBody = {
    guestId: getGuestSessionId(),
    customerName: orderDetails.customerName,
    contactNumber: orderDetails.contactNumber,
    orderType: orderDetails.orderType,
    tableNumber:
      orderDetails.orderType === "DINE_IN" ? orderDetails.tableNumber : null,
    paymentMethod: orderDetails.paymentMethod,
    paymentVerified: orderDetails.paymentVerified === true,
    items: orderItems,
  };

  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(requestBody),
  });

  const result = await handleApiResponse(
    response,
    "We couldn't place your order. Please check your information and try again.",
  );

  // Guest tracking credentials are saved when the backend returns them.
  if (result.trackingToken && result.orderCode) {
    saveGuestOrder(result.orderCode, result.trackingToken);
  }

  return result;
}

/* =========================================
   GUEST ORDER HISTORY
========================================= */

export async function getGuestOrders() {
  const savedOrders = getSavedGuestOrders();

  if (savedOrders.length === 0) {
    return [];
  }

  const results = await Promise.all(
    savedOrders.map(async (order) => {
      try {
        return await trackOrder(order.orderCode, order.trackingToken);
      } catch {
        return null;
      }
    }),
  );

  return results.filter(Boolean);
}

/* =========================================
   CUSTOMER ORDER HISTORY
========================================= */

export async function getCustomerOrders({ page = 0, size = 10, sort = "desc" } = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size), sort });

  const response = await fetch(`${API_BASE_URL}/customer/orders?${params}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(
    response,
    "Unable to load your account orders. Please try again.",
  );
}

/* =========================================
   PICKUP CODE GENERATION
========================================= */

/**
 * Generates a 6-digit pickup code for a READY order.
 * Only the rightful owner can generate it:
 *   - Authenticated customers: ownership is verified via session cookie.
 *   - Guests: must supply the tracking token received at checkout.
 * Returns the raw code and its expiry timestamp.
 */
export async function generatePickupCode(orderCode, trackingToken) {
  const csrf = await getCsrfToken();

  const url = trackingToken
    ? `${API_BASE_URL}/orders/${encodeURIComponent(orderCode.trim())}/pickup-code?trackingToken=${encodeURIComponent(trackingToken)}`
    : `${API_BASE_URL}/orders/${encodeURIComponent(orderCode.trim())}/pickup-code`;

  const response = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      [csrf.headerName]: csrf.token,
    },
  });

  return handleApiResponse(
    response,
    "Unable to generate pickup code. Please make sure you own this order.",
  );
}

/* =========================================
   TRACK ORDER
========================================= */

export async function trackOrder(orderCode, trackingToken) {
  if (!orderCode || !orderCode.trim()) {
    throw new Error("Please enter your order code.");
  }

  const normalizedOrderCode = orderCode.trim();

  const savedOrder = getSavedGuestOrders().find(
    (order) => order.orderCode === normalizedOrderCode,
  );

  const token = trackingToken || savedOrder?.trackingToken;

  if (!token) {
    throw new Error(
      "Tracking credentials are missing. Please use the tracking details from your order confirmation.",
    );
  }

  const params = new URLSearchParams({
    trackingToken: token,
  });

  const response = await fetch(
    `${API_BASE_URL}/orders/${encodeURIComponent(normalizedOrderCode)}?${params.toString()}`,
    {
      credentials: "include",
    },
  );

  return handleApiResponse(
    response,
    "We couldn't find your order. Please check your order code and tracking details.",
  );
}
