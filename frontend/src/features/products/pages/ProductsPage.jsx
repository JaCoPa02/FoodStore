import { useEffect, useMemo, useState } from "react";

import { Box, useMediaQuery, useTheme } from "@mui/material";

import ProductsPageLayout from "../components/ProductsPageLayout";
import ProductsPageDrawers from "../components/ProductsPageDrawers";
import ProductsPageCheckout from "../components/ProductsPageCheckout";

import ProductFilters from "../components/ProductFilters";
import CartPanel from "../components/CartPanel";

import {
  getProductRating,
  getProductAvailability,
  getProductPopularity,
} from "../utils/productUtils";

import useProducts from "../hooks/useProducts";
import useGuestCart from "../../cart/hooks/useGuestCart";

import { placeOrder } from "../../../services/orderService";

const PRODUCTS_PER_PAGE = 6;

export default function ProductsPage() {
  const theme = useTheme();

  // ------------------------------------
  // Backend product data
  // ------------------------------------

  const { products = [], categories = [], loading, error } = useProducts();

  const categoryOptions = useMemo(
    () => ["All", ...categories.map((category) => category.name)],
    [categories],
  );

  const productPrices = useMemo(
    () =>
      products
        .map((product) => Number(product.price))
        .filter((price) => Number.isFinite(price)),
    [products],
  );

  const MIN_PRODUCT_PRICE =
    productPrices.length > 0 ? Math.floor(Math.min(...productPrices)) : 0;

  const MAX_PRODUCT_PRICE =
    productPrices.length > 0 ? Math.ceil(Math.max(...productPrices)) : 1000;

  // ------------------------------------
  // Responsive breakpoints
  // ------------------------------------

  const isMobileTablet = useMediaQuery(theme.breakpoints.down("md"));

  const isLargeLaptop = useMediaQuery(theme.breakpoints.up("xl"));

  const isShortScreen = useMediaQuery("(max-height: 760px)");

  // ------------------------------------
  // Filter states
  // ------------------------------------

  const [search, setSearch] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");

  const [priceRange, setPriceRange] = useState([0, 1000]);

  useEffect(() => {
    if (products.length > 0) {
      setPriceRange([MIN_PRODUCT_PRICE, MAX_PRODUCT_PRICE]);
    }
  }, [products.length, MIN_PRODUCT_PRICE, MAX_PRODUCT_PRICE]);

  const [minRating, setMinRating] = useState(0);

  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [sortBy, setSortBy] = useState("popular");

  // ------------------------------------
  // Guest cart
  // ------------------------------------

  const {
    cart,
    subtotal,
    totalItems: cartItemCount,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useGuestCart();

  // ------------------------------------
  // Pagination
  // ------------------------------------

  const [currentPage, setCurrentPage] = useState(0);

  const [animationDirection, setAnimationDirection] = useState("down");

  // ------------------------------------
  // Drawer states
  // ------------------------------------

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // ------------------------------------
  // Checkout state
  // ------------------------------------

  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const handleOpenCheckout = () => {
    setCartDrawerOpen(false);
    setCheckoutOpen(true);
  };

  const handleCloseCheckout = () => {
    setCheckoutOpen(false);
  };

  // ------------------------------------
  // Place order and clear cart
  // ------------------------------------

  const handlePlaceOrder = async (orderDetails) => {
    // First, place the order successfully.
    const result = await placeOrder(orderDetails, cart);

    // Clear the cart only after successful order placement.
    try {
      await clearCart();
    } catch (err) {
      console.error(
        "Order placed successfully, but failed to clear the cart:",
        err,
      );
    }

    return result;
  };

  // ------------------------------------
  // Filtering and sorting
  // ------------------------------------

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const productPrice = Number(product.price);

      const safePrice = Number.isFinite(productPrice) ? productPrice : 0;

      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;

      const matchesSearch =
        !normalizedSearch ||
        product.name?.toLowerCase().includes(normalizedSearch) ||
        product.description?.toLowerCase().includes(normalizedSearch);

      const matchesPrice =
        safePrice >= priceRange[0] && safePrice <= priceRange[1];

      const matchesRating = getProductRating(product) >= minRating;

      const matchesAvailability =
        !onlyAvailable || getProductAvailability(product);

      return (
        matchesCategory &&
        matchesSearch &&
        matchesPrice &&
        matchesRating &&
        matchesAvailability
      );
    });

    switch (sortBy) {
      case "price-low":
        filtered.sort((a, b) => Number(a.price) - Number(b.price));
        break;

      case "price-high":
        filtered.sort((a, b) => Number(b.price) - Number(a.price));
        break;

      case "rating":
        filtered.sort((a, b) => getProductRating(b) - getProductRating(a));
        break;

      case "popular":
      default:
        filtered.sort(
          (a, b) => getProductPopularity(b) - getProductPopularity(a),
        );
        break;
    }

    return filtered;
  }, [
    products,
    search,
    selectedCategory,
    priceRange,
    minRating,
    onlyAvailable,
    sortBy,
  ]);

  // ------------------------------------
  // Pagination calculations
  // ------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages - 1);

  const visibleProducts = useMemo(() => {
    const startIndex = safeCurrentPage * PRODUCTS_PER_PAGE;

    return filteredProducts.slice(startIndex, startIndex + PRODUCTS_PER_PAGE);
  }, [filteredProducts, safeCurrentPage]);

  const handlePreviousPage = () => {
    setAnimationDirection("up");

    setCurrentPage((previousPage) =>
      previousPage <= 0 ? totalPages - 1 : previousPage - 1,
    );
  };

  const handleNextPage = () => {
    setAnimationDirection("down");

    setCurrentPage((previousPage) =>
      previousPage >= totalPages - 1 ? 0 : previousPage + 1,
    );
  };

  // ------------------------------------
  // Filter handlers
  // ------------------------------------

  const handleSearchChange = (value) => {
    setSearch(value);
    setCurrentPage(0);
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(0);
  };

  const handlePriceRangeChange = (value) => {
    if (!Array.isArray(value) || value.length < 2) {
      return;
    }

    setPriceRange(value);
    setCurrentPage(0);
  };

  const handleMinRatingChange = (value) => {
    setMinRating(value);
    setCurrentPage(0);
  };

  const handleOnlyAvailableChange = (value) => {
    setOnlyAvailable(value);
    setCurrentPage(0);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setCurrentPage(0);
  };

  // ------------------------------------
  // Cart handlers
  // ------------------------------------

  const handleAddToCart = async (product) => {
    try {
      await addToCart(product);
    } catch (err) {
      console.error("Failed to add product to cart:", err);
    }
  };

  const findCartItem = (id) => {
    return cart.find(
      (item) =>
        String(item.cartItemId) === String(id) ||
        String(item.id) === String(id),
    );
  };

  const handleIncrease = async (id) => {
    const cartItem = findCartItem(id);

    if (!cartItem) {
      console.error("Cart item not found for increase:", id, cart);
      return;
    }

    try {
      await increaseQuantity(cartItem);
    } catch (err) {
      console.error("Failed to increase cart quantity:", err);
    }
  };

  const handleDecrease = async (id) => {
    const cartItem = findCartItem(id);

    if (!cartItem) {
      console.error("Cart item not found for decrease:", id, cart);
      return;
    }

    try {
      await decreaseQuantity(cartItem);
    } catch (err) {
      console.error("Failed to decrease cart quantity:", err);
    }
  };

  const handleRemove = async (id) => {
    const cartItem = findCartItem(id);

    if (!cartItem) {
      console.error("Cart item not found for removal:", id, cart);
      return;
    }

    try {
      await removeFromCart(cartItem);
    } catch (err) {
      console.error("Failed to remove cart item:", err);
    }
  };

  // ------------------------------------
  // Shared filters
  // ------------------------------------

  const filtersContent = (
    <ProductFilters
      categories={categoryOptions}
      selectedCategory={selectedCategory}
      onCategoryChange={handleCategoryChange}
      search={search}
      onSearchChange={handleSearchChange}
      minPrice={MIN_PRODUCT_PRICE}
      maxPrice={MAX_PRODUCT_PRICE}
      priceRange={priceRange}
      onPriceRangeChange={handlePriceRangeChange}
      minRating={minRating}
      onMinRatingChange={handleMinRatingChange}
      onlyAvailable={onlyAvailable}
      onOnlyAvailableChange={handleOnlyAvailableChange}
      sortBy={sortBy}
      onSortChange={handleSortChange}
    />
  );

  // ------------------------------------
  // Shared cart
  // ------------------------------------

  const cartContent = (
    <CartPanel
      cart={cart}
      onIncrease={handleIncrease}
      onDecrease={handleDecrease}
      onRemove={handleRemove}
      subtotal={subtotal}
      onCheckout={handleOpenCheckout}
    />
  );

  // ------------------------------------
  // Page components
  // ------------------------------------

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        overflow: "hidden",
        position: "relative",
      }}
    >
      <ProductsPageLayout
        isMobileTablet={isMobileTablet}
        isLargeLaptop={isLargeLaptop}
        isShortScreen={isShortScreen}
        filtersContent={filtersContent}
        cartContent={cartContent}
        loading={loading}
        error={error}
        filteredProducts={filteredProducts}
        visibleProducts={visibleProducts}
        handleAddToCart={handleAddToCart}
        animationDirection={animationDirection}
        safeCurrentPage={safeCurrentPage}
        totalPages={totalPages}
        handlePreviousPage={handlePreviousPage}
        handleNextPage={handleNextPage}
      />

      <ProductsPageDrawers
        isMobileTablet={isMobileTablet}
        isLargeLaptop={isLargeLaptop}
        filterDrawerOpen={filterDrawerOpen}
        setFilterDrawerOpen={setFilterDrawerOpen}
        cartDrawerOpen={cartDrawerOpen}
        setCartDrawerOpen={setCartDrawerOpen}
        filtersContent={filtersContent}
        cartContent={cartContent}
        cartItemCount={cartItemCount}
      />

      <ProductsPageCheckout
        open={checkoutOpen}
        onClose={handleCloseCheckout}
        cart={cart}
        subtotal={subtotal}
        increaseQuantity={increaseQuantity}
        decreaseQuantity={decreaseQuantity}
        removeFromCart={removeFromCart}
        onPlaceOrder={handlePlaceOrder}
      />
    </Box>
  );
}
