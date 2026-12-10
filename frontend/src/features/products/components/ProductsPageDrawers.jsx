import { Box, Drawer } from "@mui/material";

const drawerBackdropProps = {
  sx: {
    backgroundColor: "transparent",
    backdropFilter: "none",
    transition: "none",
  },
};

export default function ProductsPageDrawers({
  filterDrawerOpen,
  setFilterDrawerOpen,
  cartDrawerOpen,
  setCartDrawerOpen,
  filtersContent,
  cartContent,
}) {
  return (
    <>
      {/* FILTER DRAWER */}
      <Drawer
        anchor="left"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        slotProps={{
          backdrop: drawerBackdropProps,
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
          backdrop: drawerBackdropProps,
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
