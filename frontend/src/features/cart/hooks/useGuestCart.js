import { useCallback, useEffect, useState } from "react";

import { cartApi } from "../../../services/cartApi";
import { useAuth } from "../../auth/context/AuthContext";

import sanitizeError from "../../../utils/sanitizeError";

// =========================================
// CART FORMAT
// =========================================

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

function formatCartResponse(data) {
  return {
    cart: (data?.items || []).map(formatCartItem),
    subtotal: Number(data?.subtotal || 0),
    totalItems: Number(data?.totalItems || 0),
  };
}

// =========================================
// CART HOOK
// =========================================

export default function useGuestCart() {
  const { user, isLoading: authLoading } = useAuth();

  const [guestSessionId, setGuestSessionId] = useState(null);

  const [cart, setCart] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isCustomer = Boolean(user);

  // =========================================
  // APPLY CART RESPONSE
  // =========================================

  const applyCartResponse = useCallback((data) => {
    const formatted = formatCartResponse(data);

    setCart(formatted.cart);
    setSubtotal(formatted.subtotal);
    setTotalItems(formatted.totalItems);
  }, []);

  // =========================================
  // GET CURRENT GUEST SESSION
  // =========================================

  const getCurrentGuestSessionId = useCallback(async () => {
    const id = await cartApi.initializeGuestSession();

    setGuestSessionId(id);

    return id;
  }, []);

  // =========================================
  // LOAD CURRENT OWNER'S CART
  // =========================================

  const loadCurrentCart = useCallback(async () => {
    if (isCustomer) {
      return cartApi.getCustomerCart();
    }

    await getCurrentGuestSessionId();

    return cartApi.getCart();
  }, [isCustomer, getCurrentGuestSessionId]);

  // =========================================
  // CART ITEM OPERATIONS
  // =========================================

  const addCurrentItem = useCallback(
    async (productId, quantity = 1) => {
      if (isCustomer) {
        return cartApi.addCustomerItem(productId, quantity);
      }

      await getCurrentGuestSessionId();

      return cartApi.addItem(productId, quantity);
    },
    [isCustomer, getCurrentGuestSessionId],
  );

  const updateCurrentItem = useCallback(
    async (cartItemId, quantity) => {
      if (isCustomer) {
        return cartApi.updateCustomerItem(cartItemId, quantity);
      }

      await getCurrentGuestSessionId();

      return cartApi.updateItem(cartItemId, quantity);
    },
    [isCustomer, getCurrentGuestSessionId],
  );

  const removeCurrentItem = useCallback(
    async (cartItemId) => {
      if (isCustomer) {
        return cartApi.removeCustomerItem(cartItemId);
      }

      await getCurrentGuestSessionId();

      return cartApi.removeItem(cartItemId);
    },
    [isCustomer, getCurrentGuestSessionId],
  );

  // =========================================
  // REFRESH CART
  // =========================================

  const refreshCart = useCallback(async () => {
    try {
      setError("");

      const data = await loadCurrentCart();

      applyCartResponse(data);

      return data;
    } catch (err) {
      setError(sanitizeError(err));
      throw err;
    }
  }, [loadCurrentCart, applyCartResponse]);

  // =========================================
  // INITIAL LOAD / AUTHENTICATION CHANGE
  // =========================================

  useEffect(() => {
    if (authLoading) {
      return;
    }

    let cancelled = false;

    async function loadCart() {
      try {
        setLoading(true);
        setError("");

        if (!isCustomer) {
          const id = await cartApi.initializeGuestSession();

          if (!cancelled) {
            setGuestSessionId(id);
          }
        }

        const data = isCustomer
          ? await cartApi.getCustomerCart()
          : await cartApi.getCart();

        if (!cancelled) {
          applyCartResponse(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(sanitizeError(err));
          setCart([]);
          setSubtotal(0);
          setTotalItems(0);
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
  }, [authLoading, isCustomer, applyCartResponse]);

  // =========================================
  // ADD TO CART
  // =========================================

  const addToCart = useCallback(
    async (product) => {
      try {
        setError("");

        const data = await addCurrentItem(product.id, 1);

        applyCartResponse(data);

        return data;
      } catch (err) {
        setError(sanitizeError(err));
        throw err;
      }
    },
    [addCurrentItem, applyCartResponse],
  );

  // =========================================
  // INCREASE QUANTITY
  // =========================================

  const increaseQuantity = useCallback(
    async (item) => {
      try {
        setError("");

        const data = await updateCurrentItem(
          item.cartItemId,
          item.quantity + 1,
        );

        applyCartResponse(data);

        return data;
      } catch (err) {
        setError(sanitizeError(err));
        throw err;
      }
    },
    [updateCurrentItem, applyCartResponse],
  );

  // =========================================
  // DECREASE QUANTITY
  // =========================================

  const decreaseQuantity = useCallback(
    async (item) => {
      try {
        setError("");

        if (item.quantity <= 1) {
          const data = await removeCurrentItem(item.cartItemId);

          applyCartResponse(data);

          return data;
        }

        const data = await updateCurrentItem(
          item.cartItemId,
          item.quantity - 1,
        );

        applyCartResponse(data);

        return data;
      } catch (err) {
        setError(sanitizeError(err));
        throw err;
      }
    },
    [updateCurrentItem, removeCurrentItem, applyCartResponse],
  );

  // =========================================
  // REMOVE ITEM
  // =========================================

  const removeFromCart = useCallback(
    async (item) => {
      try {
        setError("");

        const data = await removeCurrentItem(item.cartItemId);

        applyCartResponse(data);

        return data;
      } catch (err) {
        setError(sanitizeError(err));
        throw err;
      }
    },
    [removeCurrentItem, applyCartResponse],
  );

  // =========================================
  // CLEAR CURRENT CART
  // =========================================

  const clearCart = useCallback(async () => {
    try {
      setError("");

      for (const item of [...cart]) {
        const data = await removeCurrentItem(item.cartItemId);

        applyCartResponse(data);
      }
    } catch (err) {
      setError(sanitizeError(err));
      throw err;
    }
  }, [cart, removeCurrentItem, applyCartResponse]);

  return {
    guestSessionId,

    cart,
    subtotal,
    totalItems,

    loading: loading || authLoading,
    error,

    refreshCart,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  };
}
