import { useEffect, useMemo, useState } from "react";

import { Badge, Box, Fab, useMediaQuery, useTheme } from "@mui/material";

import { SlidersHorizontal, ShoppingCart } from "lucide-react";

import ProductsPageLayout from "../components/ProductsPageLayout";
import ProductsPageDrawers from "../components/ProductsPageDrawers";
import ProductsPageCheckout from "../components/ProductsPageCheckout";

import ProductFilters from "../components/ProductFilters";
import CartPanel from "../components/CartPanel";

import useProducts from "../hooks/useProducts";
import useGuestCart from "../../cart/hooks/useGuestCart";

import { placeOrder } from "../../../services/orderService";

import sanitizeError from "../../../utils/sanitizeError";

const PRODUCTS_PER_PAGE = 9;

export default function ProductsPage() {
  const theme = useTheme();

  // ------------------------------------
  // Filter states
  // ------------------------------------

  const [search, setSearch] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");

  // Backend category ID corresponding to selectedCategory (null = "All").
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);

  const [priceRange, setPriceRange] = useState([0, 1000]);

  const [minRating, setMinRating] = useState(0);

  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [sortBy, setSortBy] = useState("popular");

  // ------------------------------------
  // Pagination state (declared before useProducts so page can be passed)
  // ------------------------------------

  const [currentPage, setCurrentPage] = useState(0);
  const [animationDirection, setAnimationDirection] = useState("down");

  // ------------------------------------
  // Backend product data (server-side pagination + filtering)
  // ------------------------------------

  const {
    categories = [],
    pagination,
    products: pageProducts = [],
    loading,
    error,
  } = useProducts({
    categoryId: selectedCategoryId,
    search,
    minPrice: priceRange[0],
    maxPrice: priceRange[1],
    minRating,
    page: currentPage,
    size: PRODUCTS_PER_PAGE,
    sort: sortBy,
  });

  // Keep selectedCategoryId in sync with selectedCategory + categories.
  useEffect(() => {
    if (selectedCategory === "All") {
      setSelectedCategoryId(null);
      return;
    }

    const cat = categories.find((c) => c.name === selectedCategory);
    setSelectedCategoryId(cat?.id ?? null);
  }, [selectedCategory, categories]);

  // ------------------------------------
  // Responsive breakpoints
  // ------------------------------------

  const isMobileTablet = useMediaQuery(theme.breakpoints.down("md"));

  const isLargeLaptop = useMediaQuery(theme.breakpoints.up("xl"));

  const isShortScreen = useMediaQuery("(max-height: 760px)");

  const totalPages = Math.max(1, pagination.totalPages || 1);

  const safeCurrentPage = Math.min(currentPage, totalPages - 1);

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
  // Place order and clear cart
  // ------------------------------------

  const handlePlaceOrder = async (orderDetails) => {
    try {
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
    } catch (err) {
      throw new Error(sanitizeError(err));
    }
  };

  // ------------------------------------
  // Filter handlers (reset page to 0 on any filter change)
  // ------------------------------------

  const handleSearchChange = (value) => {
    setSearch(value);
    setCurrentPage(0);
  };

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(0);
    // selectedCategoryId is synced via the useEffect above.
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

  const categoryOptions = useMemo(
    () => ["All", ...categories.map((category) => category.name)],
    [categories],
  );

  const filtersContent = (
    <ProductFilters
      categories={categoryOptions}
      selectedCategory={selectedCategory}
      onCategoryChange={handleCategoryChange}
      search={search}
      onSearchChange={handleSearchChange}
      minPrice={0}
      maxPrice={1000}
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
  // Bottom action buttons
  // ------------------------------------

  const filterActionContent = isMobileTablet ? (
    <Fab
      disableRipple
      size="medium"
      color="primary"
      aria-label="Open filters"
      onClick={() => setFilterDrawerOpen(true)}
      sx={{
        boxShadow: 2,
      }}
    >
      <SlidersHorizontal size={20} />
    </Fab>
  ) : null;

  const cartActionContent = !isLargeLaptop ? (
    <Fab
      disableRipple
      size="medium"
      color="primary"
      aria-label="Open cart"
      onClick={() => setCartDrawerOpen(true)}
      sx={{
        boxShadow: 2,
      }}
    >
      <Badge badgeContent={cartItemCount} color="error" overlap="circular">
        <ShoppingCart size={20} />
      </Badge>
    </Fab>
  ) : null;

  // ------------------------------------
  // Page render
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
        filterActionContent={filterActionContent}
        cartActionContent={cartActionContent}
        loading={loading}
        error={error}
        filteredProducts={pageProducts}
        visibleProducts={pageProducts}
        handleAddToCart={handleAddToCart}
        animationDirection={animationDirection}
        safeCurrentPage={safeCurrentPage}
        totalPages={totalPages}
        handlePreviousPage={() => {
          setAnimationDirection("up");
          setCurrentPage((previousPage) => Math.max(0, previousPage - 1));
        }}
        handleNextPage={() => {
          setAnimationDirection("down");
          setCurrentPage((previousPage) => Math.min(totalPages - 1, previousPage + 1));
        }}
      />

      <ProductsPageDrawers
        filterDrawerOpen={filterDrawerOpen}
        setFilterDrawerOpen={setFilterDrawerOpen}
        cartDrawerOpen={cartDrawerOpen}
        setCartDrawerOpen={setCartDrawerOpen}
        filtersContent={filtersContent}
        cartContent={cartContent}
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
