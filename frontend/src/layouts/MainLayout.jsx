import { Box, Container } from "@mui/material";
import { Outlet } from "react-router";

import Navbar from "../components/Navbar";

export default function MainLayout() {
  return (
    <Box
      sx={{
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <Navbar />

      <Container
        maxWidth={false}
        disableGutters
        sx={{
          flex: 1,
          minHeight: 0,
          width: "100%",
          maxWidth: "none",
          boxSizing: "border-box",

          px: {
            xs: 1,
            sm: 2,
            md: 2.5,
            lg: 3,
            xl: 6,
          },


          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Outlet />
      </Container>
    </Box>
  );
}
