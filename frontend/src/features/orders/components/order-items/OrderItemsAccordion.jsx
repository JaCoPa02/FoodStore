import { useState } from "react";

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  Stack,
  Typography,
} from "@mui/material";

import { ChevronDown, ShoppingBag } from "lucide-react";

import OrderItemCard from "./OrderItemCard";

export default function OrderItemsAccordion({ items = [] }) {
  const [expanded, setExpanded] = useState(false);

  const totalQuantity = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const previewItems = items
    .slice(0, 2)
    .map((item) => item.productName)
    .join(", ");

  return (
    <Accordion
      expanded={expanded}
      onChange={(_, isExpanded) => setExpanded(isExpanded)}
      disableGutters
      elevation={0}
      sx={{
        width: "100%",
        overflow: "hidden",
        bgcolor: "background.paper",
        "&::before": {
          display: "none",
        },
        borderRadius: 1,
        p: 1,
      }}
    >
      <AccordionSummary
        expandIcon={<ChevronDown size={18} />}
        sx={{
          minHeight: 54,
          px: 1.5,
          "&.Mui-expanded": {
            minHeight: 54,
          },
          "& .MuiAccordionSummary-content": {
            my: 1,
            minWidth: 0,
            alignItems: "center",
          },
          "& .MuiAccordionSummary-content.Mui-expanded": {
            my: 1,
          },
          border: 1,
          borderColor: "divider",
          borderRadius: "8px !important",
        }}
      >
        <Stack
          direction="row"
          spacing={1.25}
          sx={{
            alignItems: "center",
            minWidth: 0,
            width: "100%",
          }}
        >
          <Box
            sx={{
              width: 34,
              height: 34,
              flexShrink: 0,
              borderRadius: 1.5,
              bgcolor: "action.hover",
              color: "primary.main",
              display: "grid",
              placeItems: "center",
            }}
          >
            <ShoppingBag size={17} />
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                flexWrap: "wrap",
                rowGap: 0.5,
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                Order Items
              </Typography>

              <Chip
                label={`${items.length} ${items.length === 1 ? "product" : "products"}`}
                size="small"
                color="primary"
                variant="outlined"
                sx={{
                  height: 21,
                  fontSize: "0.68rem",
                  fontWeight: 700,
                }}
              />
            </Stack>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
                mt: 0.25,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontSize: "0.72rem",
              }}
            >
              {items.length === 0
                ? "No items available"
                : `${totalQuantity} total item(s) · ${previewItems}${items.length > 2 ? "..." : ""}`}
            </Typography>
          </Box>
        </Stack>
      </AccordionSummary>

      <AccordionDetails
        sx={{
          py: 2,
          px: 0,
        }}
      >
        <Stack
          spacing={2}
          sx={{
            width: "100%",
            minWidth: 0,
          }}
        >
          {items.map((item, index) => (
            <OrderItemCard key={`${item.productId}-${index}`} item={item} />
          ))}

          {items.length === 0 && (
            <Stack
              spacing={1}
              sx={{
                alignItems: "center",
                py: 3,
                color: "text.secondary",
              }}
            >
              <ShoppingBag size={26} />

              <Typography variant="body2">No order items available.</Typography>
            </Stack>
          )}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
