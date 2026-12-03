import { useCallback, useEffect, useState } from "react";
import { cartApi } from "../../../services/cartApi";

const GUEST_SESSION_KEY = "foodstore_guest_session_id";

function getGuestSessionId() {
  let guestSessionId = localStorage.getItem(GUEST_SESSION_KEY);

  if (!guestSessionId) {
    guestSessionId = crypto.randomUUID();
    localStorage.setItem(GUEST_SESSION_KEY, guestSessionId);
  }

  return guestSessionId;
}

function formatCartItem(item) {
  return {
    id: item.productId,
    cartItemId: item.id,
    name: item.name,
    image: item.imageUrl,
    imageUrl: item.imageUrl,
    price: Number(item.price),
    type: item.type,
    available: item.available,
    quantity: item.quantity,
    lineTotal: Number(item.lineTotal),
  };
}

export default function useGuestCart() {
  const [guestSessionId] = useState(getGuestSessionId);

  const [cart, setCart] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const applyCartResponse = useCallback((data) => {
    setCart(data.items.map(formatCartItem));
    setSubtotal(Number(data.subtotal));
    setTotalItems(Number(data.totalItems));
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      setError("");

      const data = await cartApi.getCart(guestSessionId);

      applyCartResponse(data);
    } catch (err) {
      setError(err.message || "Unable to load cart.");
      throw err;
    }
  }, [guestSessionId, applyCartResponse]);

  useEffect(() => {
    let cancelled = false;

    async function loadCart() {
      try {
        setLoading(true);

        const data = await cartApi.getCart(guestSessionId);

        if (!cancelled) {
          applyCartResponse(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load cart.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCart();

    return () => {
      cancelled = true;
    };
  }, [guestSessionId, applyCartResponse]);

  const addToCart = useCallback(
    async (product) => {
      try {
        setError("");

        const data = await cartApi.addItem(guestSessionId, product.id, 1);

        applyCartResponse(data);
      } catch (err) {
        setError(err.message || "Unable to add product.");
        throw err;
      }
    },
    [guestSessionId, applyCartResponse],
  );

  const increaseQuantity = useCallback(
    async (item) => {
      try {
        setError("");

        const data = await cartApi.updateItem(
          guestSessionId,
          item.cartItemId,
          item.quantity + 1,
        );

        applyCartResponse(data);
      } catch (err) {
        setError(err.message || "Unable to update quantity.");
        throw err;
      }
    },
    [guestSessionId, applyCartResponse],
  );

  const decreaseQuantity = useCallback(
    async (item) => {
      try {
        setError("");

        if (item.quantity <= 1) {
          const data = await cartApi.removeItem(
            guestSessionId,
            item.cartItemId,
          );

          applyCartResponse(data);
          return;
        }

        const data = await cartApi.updateItem(
          guestSessionId,
          item.cartItemId,
          item.quantity - 1,
        );

        applyCartResponse(data);
      } catch (err) {
        setError(err.message || "Unable to update quantity.");
        throw err;
      }
    },
    [guestSessionId, applyCartResponse],
  );

  const removeFromCart = useCallback(
    async (item) => {
      try {
        setError("");

        const data = await cartApi.removeItem(guestSessionId, item.cartItemId);

        applyCartResponse(data);
      } catch (err) {
        setError(err.message || "Unable to remove item.");
        throw err;
      }
    },
    [guestSessionId, applyCartResponse],
  );

  const clearCart = useCallback(async () => {
    try {
      setError("");

      // Remove items one at a time to avoid simultaneous
      // updates to the same backend cart.
      for (const item of [...cart]) {
        const data = await cartApi.removeItem(guestSessionId, item.cartItemId);

        applyCartResponse(data);
      }
    } catch (err) {
      setError(err.message || "Unable to clear cart.");
      throw err;
    }
  }, [cart, guestSessionId, applyCartResponse]);

  return {
    guestSessionId,
    cart,
    subtotal,
    totalItems,
    loading,
    error,

    refreshCart,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  };
}
