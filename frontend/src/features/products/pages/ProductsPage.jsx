import { useEffect, useMemo, useState } from "react";

import {
  Badge,
  Box,
  Typography,
  Drawer,
  Fab,
  Paper,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import { SlidersHorizontal, ShoppingCart } from "lucide-react";

import ProductFilters from "../components/ProductFilters";
import ProductGrid from "../components/ProductGrid";
import ProductPagination from "../components/ProductPagination";
import CartPanel from "../components/CartPanel";
import CheckoutDialog from "../../../components/CheckoutDialog";

import useProducts from "../hooks/useProducts";
import useGuestCart from "../../cart/hooks/useGuestCart";

const PRODUCTS_PER_PAGE = 6;

// ------------------------------------
// Product helpers
// ------------------------------------

const getProductRating = (product) => {
  const rating = Number(product.rating);

  return Number.isFinite(rating) ? rating : 0;
};

const getProductAvailability = (product) => {
  if (typeof product.available === "boolean") {
    return product.available;
  }

  if (typeof product.isAvailable === "boolean") {
    return product.isAvailable;
  }

  return true;
};

const getProductPopularity = (product) => {
  const popularity = Number(product.popularity ?? product.sales ?? 0);

  return Number.isFinite(popularity) ? popularity : 0;
};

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
  // Backend guest cart
  // ------------------------------------

  const {
    cart,
    subtotal,
    totalItems: cartItemCount,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
  } = useGuestCart();

  // ------------------------------------
  // Pagination state
  // ------------------------------------

  const [currentPage, setCurrentPage] = useState(0);

  const [animationDirection, setAnimationDirection] = useState("down");

  // ------------------------------------
  // Drawer states
  // ------------------------------------

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // ------------------------------------
  // Checkout dialog state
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
  // Pagination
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

  // CartPanel can pass either the cart item ID
  // or the product ID. Find the matching cart item.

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
  // Page layout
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

        py: {
          xs: 1,
          lg: 2,
        },
      }}
    >
      <Box
        sx={{
          width: "100%",
          height: "100%",
          minWidth: 0,
          minHeight: 0,

          display: "grid",

          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            md: "220px minmax(0, 1fr)",
            xl: "260px minmax(0, 1fr) 320px",
          },

          gridTemplateRows: "minmax(0, 1fr)",

          gap: {
            xs: 0,
            sm: 1,
            md: 1.5,
            xl: 2,
          },

          overflow: "hidden",
        }}
      >
        {/* LEFT FILTER PANEL */}

        {!isMobileTablet && (
          <Paper
            elevation={0}
            sx={{
              display: "flex",
              flexDirection: "column",

              width: "100%",
              height: "100%",

              minWidth: 0,
              minHeight: 0,

              overflow: "hidden",

              borderRadius: 1,
            }}
          >
            {filtersContent}
          </Paper>
        )}

        {/* MIDDLE PRODUCTS PANEL */}

        <Paper
          elevation={0}
          sx={{
            position: "relative",

            width: "100%",
            height: "100%",

            minWidth: 0,
            minHeight: 0,

            overflow: "hidden",

            backgroundColor: "transparent",

            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Product scroll container */}

          <Box
            sx={{
              flex: "1 1 0",
              minWidth: 0,
              minHeight: 0,

              overflowY: "auto",
              overflowX: "hidden",
              overscrollBehavior: "contain",

              p: {
                xs: 1.5,
                md: 1,
              },

              scrollbarWidth: "none",

              "&::-webkit-scrollbar": {
                display: "none",
                width: 0,
              },
            }}
          >
            {loading ? (
              <Box
                sx={{
                  minHeight: 240,
                  display: "grid",
                  placeItems: "center",
                  color: "text.secondary",
                }}
              >
                <Typography>Loading products...</Typography>
              </Box>
            ) : error ? (
              <Box
                sx={{
                  minHeight: 240,
                  display: "grid",
                  placeItems: "center",
                  px: 2,
                  textAlign: "center",
                }}
              >
                <Typography color="error">{error}</Typography>
              </Box>
            ) : filteredProducts.length === 0 ? (
              <Box
                sx={{
                  minHeight: 240,
                  display: "grid",
                  placeItems: "center",
                  px: 2,
                  textAlign: "center",
                }}
              >
                <Typography color="text.secondary">
                  No products found.
                </Typography>
              </Box>
            ) : (
              <ProductGrid
                products={visibleProducts}
                onAddToCart={handleAddToCart}
                animationDirection={animationDirection}
                pageKey={safeCurrentPage}
                compactHeight={isShortScreen}
                mobileLayout={isMobileTablet}
              />
            )}
          </Box>

          {/* Pagination */}

          <Box
            sx={{
              flexShrink: 0,
              width: "100%",
              borderRadius: 1,
              backgroundColor: "background.paper",
            }}
          >
            <ProductPagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              onPrevious={handlePreviousPage}
              onNext={handleNextPage}
            />
          </Box>
        </Paper>

        {/* RIGHT CART PANEL */}

        {isLargeLaptop && (
          <Paper
            elevation={0}
            sx={{
              display: "flex",
              flexDirection: "column",

              flex: "1 1 0",
              width: "100%",
              height: "100%",

              minWidth: 0,
              minHeight: 0,

              overflow: "hidden",

              borderRadius: 1,
            }}
          >
            <Box
              sx={{
                flex: "1 1 0",
                minWidth: 0,
                minHeight: 0,

                display: "flex",
                flexDirection: "column",

                overflow: "hidden",

                p: 2,
              }}
            >
              {cartContent}
            </Box>
          </Paper>
        )}
      </Box>

      {/* FLOATING FILTER BUTTON */}

      {isMobileTablet && (
        <Fab
          size="medium"
          color="primary"
          aria-label="Open filters"
          onClick={() => setFilterDrawerOpen(true)}
          sx={{
            position: "absolute",
            left: 16,
            bottom: 16,
            zIndex: 20,
            boxShadow: 3,
          }}
        >
          <SlidersHorizontal size={20} />
        </Fab>
      )}

      {/* FLOATING CART BUTTON */}

      {!isLargeLaptop && (
        <Fab
          size="medium"
          color="primary"
          aria-label="Open cart"
          onClick={() => setCartDrawerOpen(true)}
          sx={{
            position: "absolute",
            right: 16,
            bottom: 16,
            zIndex: 20,
            boxShadow: 3,
          }}
        >
          <Badge badgeContent={cartItemCount} color="error" overlap="circular">
            <ShoppingCart size={20} />
          </Badge>
        </Fab>
      )}

      {/* FILTER DRAWER */}

      <Drawer
        anchor="left"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: {
                xs: "min(86vw, 320px)",
                sm: 340,
              },

              maxWidth: "100%",
              height: "100dvh",

              overflow: "hidden",

              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            p: 1,
            overflow: "hidden",
          }}
        >
          {filtersContent}
        </Box>
      </Drawer>

      {/* CART DRAWER */}

      <Drawer
        anchor="right"
        open={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: {
                xs: "min(86vw, 320px)",
                sm: 340,
              },

              maxWidth: "100%",
              height: "100dvh",

              overflow: "hidden",

              display: "flex",
              flexDirection: "column",
            },
          },
        }}
      >
        <Box
          sx={{
            width: "100%",
            height: "100%",
            minHeight: 0,
            flex: "1 1 0",

            display: "flex",
            flexDirection: "column",
            p: 1.5,
            overflow: "hidden",
          }}
        >
          {cartContent}
        </Box>
      </Drawer>

      {/* CHECKOUT DIALOG */}

      <CheckoutDialog
        open={checkoutOpen}
        onClose={handleCloseCheckout}
        cart={cart}
        subtotal={subtotal}
      />
    </Box>
  );
}
