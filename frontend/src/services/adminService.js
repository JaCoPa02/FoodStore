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
// ADMIN ACCOUNTS
// =========================================

export async function getAdminAccounts() {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/admin/accounts`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      [csrf.headerName]: csrf.token,
    },
  });

  return handleApiResponse(response, "Unable to load accounts.");
}

export async function getAdminAccount(accountId) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/admin/accounts/${accountId}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      [csrf.headerName]: csrf.token,
    },
  });

  return handleApiResponse(response, "Unable to load account details.");
}

export async function createAdminAccount(accountData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/admin/accounts`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(accountData),
  });

  return handleApiResponse(response, "Unable to create account.");
}

export async function updateAdminAccount(accountId, accountData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/admin/accounts/${accountId}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(accountData),
  });

  return handleApiResponse(response, "Unable to update account.");
}

export async function deactivateAdminAccount(accountId) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/admin/accounts/${accountId}`, {
    method: "DELETE",
    credentials: "include",
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  return handleApiResponse(response, "Unable to deactivate account.");
}

// =========================================
// ADMIN PRODUCTS
// =========================================

export async function getAdminProducts() {
  const response = await fetch(`${API_BASE_URL}/admin/products`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load admin products.");
}

export async function getAdminProduct(productId) {
  const response = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load product.");
}

export async function createAdminProduct(productData) {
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
      [csrf.headerName]: csrf.token,
    },
    body: formData,
  });

  return handleApiResponse(response, "Unable to create product.");
}

export async function updateAdminProduct(productId, productData) {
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

export async function deactivateAdminProduct(productId) {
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

// =========================================
// ADMIN CATEGORIES
// =========================================

export async function getAdminCategories() {
  const response = await fetch(`${API_BASE_URL}/categories`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  return handleApiResponse(response, "Unable to load categories.");
}

export async function createAdminCategory(categoryData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/categories`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(categoryData),
  });

  return handleApiResponse(response, "Unable to create category.");
}

export async function updateAdminCategory(categoryId, categoryData) {
  const csrf = await getCsrfToken();

  const response = await fetch(`${API_BASE_URL}/categories/${categoryId}`, {
    method: "PUT",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify(categoryData),
  });

  return handleApiResponse(response, "Unable to update category.");
}
