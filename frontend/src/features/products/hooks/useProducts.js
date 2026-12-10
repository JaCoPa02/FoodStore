import { useEffect, useState } from "react";
import { productApi } from "../../../services/api";

export default function useProducts({
  categoryId, search, minPrice, maxPrice, minRating,
  page = 0, size = 6, sort = "popular"
} = {}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    page: 0, size: 6, totalElements: 0, totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [productData, categoryData] = await Promise.all([
          productApi.getProducts({
            categoryId, search, minPrice, maxPrice, minRating, page, size, sort,
          }),
          productApi.getCategories(),
        ]);

        if (cancelled) return;

        // Backend now returns a paginated object { content, page, size,
        // totalElements, totalPages, ... } instead of a flat list. Older
        // callers that still receive a flat array are handled defensively.
        const content = productData.content ?? productData;
        const isPaginated = productData.content != null;

        const formattedProducts = content.map((product) => ({
          ...product,
          image: product.imageUrl,
          category: product.category?.name ?? "Uncategorized",
          available: product.available,
        }));

        setProducts(formattedProducts);
        setCategories(categoryData);

        if (isPaginated) {
          setPagination({
            page: productData.page ?? 0,
            size: productData.size ?? size,
            totalElements: productData.totalElements ?? 0,
            totalPages: productData.totalPages ?? 0,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            "Unable to load products. Please check if the backend is running.",
          );
        }

        console.error("Failed to load products:", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [categoryId, search, minPrice, maxPrice, minRating, page, size, sort]);

  return {
    products,
    categories,
    pagination,
    loading,
    error,
  };
}
