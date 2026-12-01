const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed: ${response.status}`;

    try {
      const errorData = await response.json();
      message = errorData.message || errorData.error || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.json();
}

export const cartApi = {
  getCart(guestSessionId) {
    return request(`/cart/${guestSessionId}`);
  },

  addItem(guestSessionId, productId, quantity = 1) {
    return request(`/cart/${guestSessionId}/items`, {
      method: "POST",
      body: JSON.stringify({
        productId,
        quantity,
      }),
    });
  },

  updateItem(guestSessionId, cartItemId, quantity) {
    return request(`/cart/${guestSessionId}/items/${cartItemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
  },

  removeItem(guestSessionId, cartItemId) {
    return request(`/cart/${guestSessionId}/items/${cartItemId}`, {
      method: "DELETE",
    });
  },
};
