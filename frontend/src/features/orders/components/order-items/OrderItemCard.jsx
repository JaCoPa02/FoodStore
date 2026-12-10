import { Box, Chip, Divider, Stack, Typography } from "@mui/material";

import OrderItemDetails from "./OrderItemDetails";
import { formatPrice } from "../../utils/orderFormatters";
import { memo } from "react";

export default memo(function OrderItemCard({ item }) {
  return (
    <Box
      sx={{
        p: 1.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
      }}
    >
      <OrderItemDetails item={item} />

      <Divider sx={{ my: 1.5 }} />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 1,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mb: 0.5 }}
          >
            Quantity
          </Typography>

          <Chip
            label={item.quantity}
            size="small"
            sx={{
              height: 25,
              minWidth: 32,
              fontWeight: 800,
              bgcolor: "action.selected",
              color: "text.primary",
              borderRadius: 1.5,
            }}
          />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mb: 0.5 }}
          >
            Unit Price
          </Typography>

          <Typography
            variant="body2"
            sx={{
              fontSize: "0.78rem",
              color: "text.secondary",
              fontWeight: 600,
              overflowWrap: "anywhere",
            }}
          >
            {formatPrice(item.unitPrice)}
          </Typography>
        </Box>

        <Box sx={{ minWidth: 0, textAlign: "right" }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mb: 0.5 }}
          >
            Subtotal
          </Typography>

          <Typography
            variant="body2"
            sx={{
              fontSize: "0.8rem",
              fontWeight: 800,
              overflowWrap: "anywhere",
            }}
          >
            {formatPrice(item.lineTotal)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
});
