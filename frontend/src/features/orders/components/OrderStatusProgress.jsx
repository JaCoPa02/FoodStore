import { Alert, Box, Stack, Typography } from "@mui/material";

import { ORDER_STEPS, STATUS_LABELS } from "../constants/orderStatus";

export default function OrderStatusProgress({ status }) {
  if (status === "CANCELLED") {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        This order has been cancelled.
      </Alert>
    );
  }

  const currentIndex = ORDER_STEPS.indexOf(status);

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 700 }}>
        Order Progress
      </Typography>

      <Stack
        direction="row"
        spacing={0.5}
        sx={{
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        {ORDER_STEPS.map((step, index) => {
          const completed = currentIndex >= index;
          const active = currentIndex === index;

          return (
            <Box
              key={step}
              sx={{
                flex: 1,
                minWidth: 0,
                textAlign: "center",
              }}
            >
              <Box
                sx={{
                  height: 7,
                  borderRadius: 5,
                  mb: 1,
                  bgcolor: completed
                    ? "success.main"
                    : "action.disabledBackground",
                }}
              />

              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  lineHeight: 1.3,
                  fontSize: { xs: 8, sm: 10, md: 11 },
                  fontWeight: active ? 800 : 500,
                  color: completed ? "text.primary" : "text.disabled",
                  overflowWrap: "anywhere",
                }}
              >
                {STATUS_LABELS[step]}
              </Typography>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
