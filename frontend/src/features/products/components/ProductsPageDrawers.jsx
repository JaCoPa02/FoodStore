import { Badge, Box, Drawer, Fab } from "@mui/material";

import { SlidersHorizontal, ShoppingCart } from "lucide-react";

export default function ProductsPageDrawers({
  isMobileTablet,
  isLargeLaptop,
  filterDrawerOpen,
  setFilterDrawerOpen,
  cartDrawerOpen,
  setCartDrawerOpen,
  filtersContent,
  cartContent,
  cartItemCount,
}) {
  return (
    <>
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
    </>
  );
}
