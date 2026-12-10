import { Box, Container } from "@mui/material";
import { Outlet, useNavigation } from "react-router";

import Navbar from "../components/Navbar";
import PageLoading from "../components/PageLoading";

export default function MainLayout() {
  const navigation = useNavigation();
  const isNavigating = navigation.state === "loading";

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
        <PageLoading open={isNavigating} message="Loading page…" />
        <Outlet />
      </Container>
    </Box>
  );
}
