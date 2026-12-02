import { useState } from "react";

import {
  Box,
  Button,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import { ShoppingBag, Trash2, Minus, Plus } from "lucide-react";

export default function OrderSummary({
  cart = [],
  subtotal = 0,
  formatPrice,
  onUpdateQuantity,
  onRemoveItem,
}) {
  const [showAll, setShowAll] = useState(false);

  const visibleItems = showAll ? cart : cart.slice(0, 4);
  const hiddenCount = Math.max(0, cart.length - visibleItems.length);

  const changeQuantity = (item, quantity) => {
    onUpdateQuantity?.(item, Math.max(1, Number(quantity) || 1));
  };

  const removeItem = (item) => {
    onRemoveItem?.(item);
  };

  // Compact layout for mobile and smaller screens.
  // Full table layout begins at the md breakpoint.
  const columns = {
    display: "grid",
    gridTemplateColumns: {
      xs: "minmax(0, 1fr) 76px 32px",
      md: "minmax(0, 1fr) 90px 112px minmax(90px, 110px) 36px",
    },
    columnGap: { xs: 1, sm: 1.5, md: 2 },
    alignItems: "center",
  };

  const headerTextSx = {
    fontSize: 11,
    fontWeight: 900,
    color: "background.paper",
    whiteSpace: "nowrap",
  };

  const quantityButtonSx = {
    width: 28,
    height: 28,
    border: "1px solid",
    borderColor: "divider",
    borderRadius: 1,
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Table header */}
      <Box
        sx={{
          ...columns,
          px: { xs: 1.25, sm: 2 },
          py: 1.5,
          borderRadius: 1,
          backgroundColor: "primary.main",
          border: "1px solid",
          borderColor: "divider",
          color: "background.paper",
          mb: 1,
        }}
      >
        <Typography sx={headerTextSx}>PRODUCT</Typography>

        <Typography
          sx={{
            ...headerTextSx,
            display: { xs: "none", md: "block" },
          }}
        >
          PRICE
        </Typography>

        <Typography
          sx={{
            ...headerTextSx,
            display: { xs: "none", md: "block" },
            textAlign: "center",
          }}
        >
          QTY
        </Typography>

        <Typography
          sx={{
            ...headerTextSx,
            textAlign: "left",
            ml: 3,
          }}
        >
          SUBTOTAL
        </Typography>

        {/* Reserved column for delete button */}
        <Box />
      </Box>

      <Stack spacing={1}>
        {visibleItems.map((item, index) => {
          const quantity = Number(item.quantity || 0);
          const price = Number(item.price || 0);

          const imageUrl =
            item.imageUrl ||
            item.image ||
            item.product?.imageUrl ||
            item.product?.image ||
            "";

          return (
            <Box
              key={item.cartItemId ?? item.id ?? index}
              sx={{
                ...columns,
                px: { xs: 1.25, sm: 2 },
                py: { xs: 1.25, sm: 1.5 },
                borderRadius: 1,
                backgroundColor: "background.paper",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              {/* Product column */}
              <Box
                sx={{
                  minWidth: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1, sm: 1.5 },
                }}
              >
                <Box
                  sx={{
                    flexShrink: 0,
                    width: { xs: 38, sm: 44, md: 48 },
                    height: { xs: 38, sm: 44, md: 48 },
                    borderRadius: 5,
                    overflow: "hidden",
                    display: "grid",
                    placeItems: "center",
                    backgroundColor: "action.hover",
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  {imageUrl ? (
                    <Box
                      component="img"
                      src={imageUrl}
                      alt={item.name || "Product"}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <ShoppingBag size={18} />
                  )}
                </Box>

                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    fontSize={13}
                    fontWeight={800}
                    sx={{
                      overflowWrap: "anywhere",
                      lineHeight: 1.4,
                    }}
                  >
                    {item.name}
                  </Typography>

                  {/* Compact quantity controls */}
                  <Box
                    sx={{
                      display: { xs: "flex", md: "none" },
                      alignItems: "center",
                      gap: 0.5,
                      mt: 0.75,
                    }}
                  >
                    <IconButton
                      size="small"
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() => changeQuantity(item, quantity - 1)}
                      sx={{
                        ...quantityButtonSx,
                        width: 26,
                        height: 26,
                      }}
                    >
                      <Minus size={13} />
                    </IconButton>

                    <Typography
                      sx={{
                        minWidth: 20,
                        textAlign: "center",
                        fontSize: 12,
                        fontWeight: 800,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {quantity}
                    </Typography>

                    <IconButton
                      size="small"
                      aria-label="Increase quantity"
                      onClick={() => changeQuantity(item, quantity + 1)}
                      sx={{
                        ...quantityButtonSx,
                        width: 26,
                        height: 26,
                      }}
                    >
                      <Plus size={13} />
                    </IconButton>
                  </Box>

                  {/* Price information on compact layout */}
                  <Typography
                    sx={{
                      display: { xs: "block", md: "none" },
                      mt: 0.5,
                      fontSize: 11,
                      color: "text.secondary",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {formatPrice(price)} × {quantity}
                  </Typography>

                  {item.type === "BUNDLE" && item.bundleItems?.length > 0 && (
                    <Stack spacing={0.25} mt={0.75}>
                      {item.bundleItems.map((bundleItem) => (
                        <Typography
                          key={bundleItem.id}
                          fontSize={11}
                          color="text.secondary"
                          sx={{ overflowWrap: "anywhere" }}
                        >
                          {Number(bundleItem.quantity || 0) * quantity} ×{" "}
                          {bundleItem.item?.name}
                        </Typography>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Box>

              {/* Price column - laptop/desktop */}
              <Typography
                sx={{
                  display: { xs: "none", md: "block" },
                  fontSize: 13,
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatPrice(price)}
              </Typography>

              {/* Quantity column - laptop/desktop */}
              <Box
                sx={{
                  display: { xs: "none", md: "flex" },
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                }}
              >
                <IconButton
                  size="small"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => changeQuantity(item, quantity - 1)}
                  sx={quantityButtonSx}
                >
                  <Minus size={14} />
                </IconButton>

                <Typography
                  sx={{
                    minWidth: 22,
                    textAlign: "center",
                    fontSize: 13,
                    fontWeight: 800,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {quantity}
                </Typography>

                <IconButton
                  size="small"
                  aria-label="Increase quantity"
                  onClick={() => changeQuantity(item, quantity + 1)}
                  sx={quantityButtonSx}
                >
                  <Plus size={14} />
                </IconButton>
              </Box>

              {/* Subtotal column */}
              <Typography
                sx={{
                  fontSize: { xs: 12, sm: 13 },
                  fontWeight: 900,
                  whiteSpace: "nowrap",
                  textAlign: "left",
                  ml: 3,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatPrice(price * quantity)}
              </Typography>

              {/* Delete action - always the last column */}
              <Tooltip title="Remove item">
                <IconButton
                  size="small"
                  aria-label={`Remove ${item.name || "item"}`}
                  onClick={() => removeItem(item)}
                  sx={{
                    width: 32,
                    height: 32,
                    justifySelf: "end",
                    color: "error.main",
                    borderRadius: 1,
                    "&:hover": {
                      backgroundColor: "action.hover",
                    },
                  }}
                >
                  <Trash2 size={16} />
                </IconButton>
              </Tooltip>
            </Box>
          );
        })}
      </Stack>

      {cart.length > 4 && (
        <Box sx={{ pt: 1 }}>
          <Button
            size="small"
            onClick={() => setShowAll((previous) => !previous)}
            sx={{
              fontSize: 12,
              fontWeight: 800,
              textTransform: "none",
            }}
          >
            {showAll
              ? "Show fewer items"
              : `Show ${hiddenCount} more item${hiddenCount === 1 ? "" : "s"}`}
          </Button>
        </Box>
      )}

      {/* Subtotal */}
      <Box
        sx={{
          mt: 1.5,
          p: 2,
          borderRadius: 1,
          backgroundColor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack
          direction="row"
          sx={{
              alignItems: "center",
              justifyContent: "space-between",
              px: 3,
          }}
          gap={2}
        >
          <Typography sx={{fontSize: 16, fontWeight: 800}}>
            Subtotal
          </Typography>

          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 900,
              color: "primary.main",
              whiteSpace: "nowrap",
              fontVariantNumeric: "tabular-nums",
              textAlign: "right",
            }}
          >
            {formatPrice(subtotal)}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}
