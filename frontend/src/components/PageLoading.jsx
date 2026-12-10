import { Box, CircularProgress, Paper, Typography, useTheme } from "@mui/material";

/**
 * PageLoading displays a full-screen centered loading overlay.
 *
 * Use it around <Outlet /> in route layouts so a polite loading animation
 * shows while the next page mounts during client-side navigation.
 *
 * @param {boolean} open - whether the overlay is visible
 * @param {string} [message] - optional message beneath the spinner
 */
export default function PageLoading({ open = true, message = "Loading…" }) {
  const theme = useTheme();

  if (!open) return null;

  return (
    <Box
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: 1400,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor:
          theme.palette.mode === "dark"
            ? "rgba(0, 0, 0, 0.55)"
            : "rgba(255, 255, 255, 0.6)",
        backdropFilter: "blur(2px)",
      }}
    >
      <Paper
        sx={{
          p: 3,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1.5,
          borderRadius: 2,
          bgcolor: "background.paper",
          boxShadow: 8,
          border: "1px solid",
          borderColor: "divider",
          minWidth: 200,
        }}
      >
        <CircularProgress size={34} thickness={4} />
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontWeight: 600 }}
        >
          {message}
        </Typography>
      </Paper>
    </Box>
  );
}
