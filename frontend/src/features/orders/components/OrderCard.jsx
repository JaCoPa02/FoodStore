import { Box, Button, Divider, Paper, Stack, Typography } from "@mui/material";
import { Clock3 } from "lucide-react";

import OrderItemsAccordion from "./order-items/OrderItemsAccordion";
import OrderMetadata from "./OrderMetadata";
import StatusChip from "./StatusChip";

import { formatDate, formatPrice } from "../utils/orderFormatters";
import { memo } from "react";

export default memo(function OrderCard({ order, onGeneratePickupCode }) {
  const itemCount =
    order.items?.reduce(
      (total, item) => total + Number(item.quantity || 0),
      0,
    ) || 0;

  const isReady = order.status === "READY";

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 1,
        overflow: "hidden",
        width: "100%",
        minWidth: 0,
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          px: { xs: 1.75, sm: 2.5, md: 3 },
          pt: { xs: 1.75, sm: 2.5, md: 3 },
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "stretch", sm: "center" },
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                flexWrap: "wrap",
                rowGap: 1,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  overflowWrap: "anywhere",
                  fontWeight: 800,
                }}
              >
                {order.orderCode}
              </Typography>

              <StatusChip status={order.status} />
            </Stack>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "flex",
                alignItems: "center",
                mt: 0.5,
              }}
            >
              <Clock3
                size={12}
                style={{
                  flexShrink: 0,
                  marginRight: 5,
                }}
              />

              {formatDate(order.createdAt)}
            </Typography>
          </Box>

          <Box
            sx={{
              textAlign: { xs: "left", sm: "right" },
              flexShrink: 0,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Order Total
            </Typography>

            <Typography
              variant="h6"
              sx={{
                lineHeight: 1.3,
                fontWeight: 700,
              }}
            >
              {formatPrice(order.total)}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

        <OrderMetadata order={order} itemCount={itemCount} />

        {isReady && onGeneratePickupCode && (
          <Box
            sx={{
              mt: 1.5,
              p: 1.5,
              border: 1,
              borderColor: "divider",
              borderRadius: "8px",
              bgcolor: "action.hover",
              display: "flex",
              alignItems: "center",
              gap: 1.5,
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              Ready for pickup
            </Typography>

            <Button
              size="small"
              variant="contained"
              onClick={() => onGeneratePickupCode(order)}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                ml: "auto",
              }}
            >
              Generate Pickup Code
            </Button>
          </Box>
        )}

        <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />
      </Box>

      <Box sx={{ px: { xs: 1.25, sm: 1.5, md: 2 }, pb: { xs: 1.5, sm: 2 } }}>
        <OrderItemsAccordion items={order.items || []} />
      </Box>
    </Paper>
  );
});
