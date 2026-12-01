import { useEffect, useState } from "react";
import { productApi } from "../../../services/api";

export default function useProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [productData, categoryData] = await Promise.all([
          productApi.getProducts(),
          productApi.getCategories(),
        ]);

        if (cancelled) return;

        // Convert the backend response to the shape
        // currently used by your ProductCard.
        const formattedProducts = productData.map((product) => ({
          ...product,
          image: product.imageUrl,
          category: product.category?.name ?? "Uncategorized",
          available: product.available,
        }));

        setProducts(formattedProducts);
        setCategories(categoryData);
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
  }, []);

  return {
    products,
    categories,
    loading,
    error,
  };
}
