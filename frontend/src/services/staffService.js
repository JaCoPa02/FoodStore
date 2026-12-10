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
// STAFF ORDERS
// =========================================

export async function createOrder(orderData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/staff/orders/create`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(orderData),
  });

  return handleApiResponse(response, "Unable to create order.");
}

export async function getStaffOrders({ page = 0, size = 10, sort = "desc" } = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size), sort });

  const response = await fetch(`${API_BASE_URL}/staff/orders?${params}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load staff orders.");
}

export async function getStaffOrder(orderId) {
  const response = await fetch(`${API_BASE_URL}/staff/orders/${orderId}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load order details.");
}

export async function confirmOrder(orderId, staffEmail) {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/staff/orders/${orderId}/confirm?staffEmail=${encodeURIComponent(staffEmail)}`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    },
  );

  return handleApiResponse(response, "Unable to confirm order.");
}

export async function cancelOrder(orderId, staffEmail, reason) {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/staff/orders/${orderId}/cancel`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        [csrf.headerName]: csrf.token,
      },
      body: JSON.stringify({ staffEmail, reason }),
    },
  );

  return handleApiResponse(response, "Unable to cancel order.");
}

export async function completePickup(orderId, pickupCode) {
  const csrf = await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/staff/orders/${orderId}/pickup-complete?pickupCode=${encodeURIComponent(pickupCode)}`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        [csrf.headerName]: csrf.token,
      },
    },
  );

  return handleApiResponse(response, "Unable to complete pickup.");
}

// =========================================
// STAFF PRODUCTS
// =========================================

export async function getStaffProducts() {
  const response = await fetch(`${API_BASE_URL}/staff/products`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load staff products.");
}

export async function getStaffProduct(productId) {
  const response = await fetch(`${API_BASE_URL}/staff/products/${productId}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load product.");
}

export async function createProduct(productData) {
  const csrf = await getCsrfToken();

  const formData = new FormData();

  const requestBlob = new Blob(
    [JSON.stringify(productData.request)],
    { type: "application/json" },
  );

  formData.append("request", requestBlob);

  if (productData.image) {
    formData.append("image", productData.image);
  }

  const response = await fetch(`${API_BASE_URL}/products`, {
    method: "POST",
    credentials: "include",
    headers: {
      // Do not set Content-Type: the browser sets it with the multipart boundary.
      [csrf.headerName]: csrf.token,
    },
    body: formData,
  });

  return handleApiResponse(response, "Unable to create product.");
}

export async function updateProduct(productId, productData) {
  const csrf = await getCsrfToken();

  const formData = new FormData();

  const requestBlob = new Blob(
    [JSON.stringify(productData.request)],
    { type: "application/json" },
  );

  formData.append("request", requestBlob);

  if (productData.image) {
    formData.append("image", productData.image);
  }

  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      [csrf.headerName]: csrf.token,
    },
    body: formData,
  });

  return handleApiResponse(response, "Unable to update product.");
}

export async function deactivateProduct(productId) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: "DELETE",
    credentials: "include",
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  return handleApiResponse(response, "Unable to deactivate product.");
}
