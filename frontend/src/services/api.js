const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

async function request(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

export const productApi = {
  getProducts({ categoryId, search } = {}) {
    const params = new URLSearchParams();

    if (categoryId) {
      params.append("categoryId", categoryId);
    }

    if (search) {
      params.append("search", search);
    }

    const query = params.toString();

    return request(`/products${query ? `?${query}` : ""}`);
  },

  getProduct(id) {
    return request(`/products/${id}`);
  },

  getCategories() {
    return request("/categories");
  },
};
