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
  getProducts({
    categoryId, search, minPrice, maxPrice, minRating,
    page = 0, size = 6, sort = "popular"
  } = {}) {
    const params = new URLSearchParams();

    if (categoryId) {
      params.append("categoryId", categoryId);
    }

    if (search) {
      params.append("search", search);
    }

    if (minPrice != null) {
      params.append("minPrice", String(minPrice));
    }

    if (maxPrice != null) {
      params.append("maxPrice", String(maxPrice));
    }

    if (minRating != null) {
      params.append("minRating", String(minRating));
    }

    params.append("page", String(page));
    params.append("size", String(size));
    params.append("sort", sort);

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
