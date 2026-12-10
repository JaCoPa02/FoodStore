import { Box, Paper, Typography } from "@mui/material";

import ProductGrid from "./ProductGrid";
import ProductPagination from "./ProductPagination";

export default function ProductsPageLayout({
  isMobileTablet,
  isLargeLaptop,
  isShortScreen,
  filtersContent,
  cartContent,
  filterActionContent,
  cartActionContent,
  loading,
  error,
  filteredProducts,
  visibleProducts,
  handleAddToCart,
  animationDirection,
  safeCurrentPage,
  totalPages,
  handlePreviousPage,
  handleNextPage,
}) {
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
          alignItems: "stretch",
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
              alignItems: "stretch",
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
          {/* PRODUCTS SCROLL AREA */}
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

          {/* BOTTOM TOOLBAR: FILTER, PAGINATION, CART */}
          <Box
            sx={{
              flexShrink: 0,
              position: "relative",
              width: "100%",
              minHeight: 64,
              boxSizing: "border-box",
              px: {
                xs: 1.5,
                sm: 2,
              },
              py: 1,
              display: "grid",
              gridTemplateColumns: "1fr auto 1fr",
              alignItems: "center",
              backgroundColor: "background.paper",
              borderRadius: 1,
              border: 1,
              borderColor: "divider",

              // Keep action buttons inside the toolbar.
              "& .MuiIconButton-root, & .MuiFab-root": {
                position: "static",
                transform: "none",
                flexShrink: 0,
                m: 0,
              },

              // Remove IconButton hover, click and focus backgrounds.
              "& .MuiIconButton-root": {
                backgroundColor: "transparent",
                "&:hover": {
                  backgroundColor: "transparent",
                },
                "&:active": {
                  backgroundColor: "transparent",
                },
                "&.Mui-focusVisible": {
                  backgroundColor: "transparent",
                },
                "& .MuiTouchRipple-root": {
                  display: "none",
                },
              },
            }}
          >
            {/* LEFT: FILTER ACTION */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                minWidth: 0,
                height: "100%",
              }}
            >
              {filterActionContent}
            </Box>

            {/* CENTER: PAGINATION */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 0,
                height: "100%",
              }}
            >
              <ProductPagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                onPrevious={handlePreviousPage}
                onNext={handleNextPage}
              />
            </Box>

            {/* RIGHT: CART ACTION */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                minWidth: 0,
                height: "100%",
              }}
            >
              {cartActionContent}
            </Box>
          </Box>
        </Paper>

        {/* RIGHT CART PANEL */}
        {isLargeLaptop && (
          <Paper
            elevation={0}
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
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
                alignItems: "stretch",
                overflow: "hidden",
                p: 2,
              }}
            >
              {cartContent}
            </Box>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
