import { Box, Typography } from "@mui/material";

import ProductCard from "./ProductCard";

export default function ProductGrid({
  products = [],
  onAddToCart,
  animationDirection,
  pageKey,
}) {
  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,

        // Let the parent ProductsPage scroll.
        height: "auto",
        minHeight: 0,
        overflow: "visible",

        position: "relative",

        pr: {
          xs: 0,
          md: 1,
        },

        pl: {
          xs: 0,
          md: 1,
        },
      }}
    >
      <Box
        key={pageKey}
        sx={{
          width: "100%",
          minWidth: 0,

          // The grid should grow naturally.
          height: "auto",

          display: "grid",

          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },

          // Don't force fixed grid rows.
          gridTemplateRows: "auto",
          gridAutoRows: "auto",

          gap: {
            xs: 1.5,
            sm: 2,
          },

          animation:
            animationDirection === "down"
              ? "slideInFromBottom 320ms ease both"
              : "slideInFromTop 320ms ease both",

          "@keyframes slideInFromBottom": {
            from: {
              opacity: 0,
              transform: "translateY(28px)",
            },
            to: {
              opacity: 1,
              transform: "translateY(0)",
            },
          },

          "@keyframes slideInFromTop": {
            from: {
              opacity: 0,
              transform: "translateY(-28px)",
            },
            to: {
              opacity: 1,
              transform: "translateY(0)",
            },
          },
        }}
      >
        {products.map((product) => (
          <Box
            key={product.id}
            sx={{
              width: "100%",
              minWidth: 0,

              // Keep card heights consistent.
              height: 350,

              minHeight: 0,
              overflow: "visible",
            }}
          >
            <ProductCard product={product} onAddToCart={onAddToCart} />
          </Box>
        ))}

        {products.length === 0 && (
          <Box
            sx={{
              gridColumn: "1 / -1",

              minHeight: 250,

              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography color="text.secondary">No products found.</Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}
