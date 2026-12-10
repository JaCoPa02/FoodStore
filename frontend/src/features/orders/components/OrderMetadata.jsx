import { Box, Chip, Stack, Typography } from "@mui/material";

import { Package, ShoppingBag, Utensils } from "lucide-react";

import { formatLabel } from "../utils/orderFormatters";

export default function OrderMetadata({ order, itemCount }) {
  const metadata = [
    {
      label: "Order Type",
      value: (
        <>
          {formatLabel(order.orderType)}
          {order.orderType === "DINE_IN" && order.tableNumber
            ? ` · Table ${order.tableNumber}`
            : ""}
        </>
      ),
      icon:
        order.orderType === "DINE_IN" ? (
          <Utensils size={17} />
        ) : (
          <ShoppingBag size={17} />
        ),
    },
    {
      label: "Payment Method",
      value: formatLabel(order.paymentMethod),
      icon: <Package size={17} />,
    },
    {
      label: "Items",
      value: `${itemCount} item(s)`,
      icon: <ShoppingBag size={17} />,
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          md: "repeat(3, minmax(0, 1fr))",
        },
        gap: { xs: 1.75, sm: 2, md: 3 },
        width: "100%",
      }}
    >
      {metadata.map((item) => (
        <Stack
          key={item.label}
          direction="row"
          spacing={1.25}
          sx={{
            alignItems: "center",
            minWidth: 0,
            justifySelf: { xs: "stretch", sm: "center" },
            width: { xs: "100%", sm: "auto" },
          }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: 1.5,
              bgcolor: "action.hover",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "text.secondary",
            }}
          >
            {item.icon}
          </Box>

          <Box
            sx={{
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
                lineHeight: 1.3,
                mb: 0.4,
              }}
            >
              {item.label}
            </Typography>

            <Typography
              variant="body2"
              sx={{
                lineHeight: 1.4,
                fontWeight: 700,
                overflowWrap: "anywhere",
              }}
            >
              {item.value}
            </Typography>
          </Box>
        </Stack>
      ))}
    </Box>
  );
}
