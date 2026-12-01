import { Box, Button, Divider, IconButton, Typography } from "@mui/material";

import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ShoppingBag,
} from "lucide-react";

import { useState } from "react";

function CartItemImage({ item }) {
  const [imageError, setImageError] = useState(false);

  const image = item.imageUrl || item.image;
  const showImage = image && !imageError;

  return (
    <Box
      sx={{
        width: 68,
        height: 68,
        flexShrink: 0,

        display: "grid",
        placeItems: "center",

        overflow: "hidden",

        borderRadius: 1.25,

        backgroundColor: "action.hover",
      }}
    >
      {showImage ? (
        <Box
          component="img"
          src={image}
          alt={item.name}
          onError={() => setImageError(true)}
          sx={{
            width: "100%",
            height: "100%",

            objectFit: "contain",
            objectPosition: "center",

            display: "block",

            backgroundColor: "transparent",
          }}
        />
      ) : (
        <Typography
          component="span"
          sx={{
            fontSize: 32,
            lineHeight: 1,
          }}
        >
          🚫
        </Typography>
      )}
    </Box>
  );
}

function BundleContents({ bundleItems = [] }) {
  if (!bundleItems.length) {
    return null;
  }

  return (
    <Box
      sx={{
        mt: 1.25,
        p: 1.25,

        borderRadius: 1,

        backgroundColor: "action.hover",
      }}
    >
      <Typography
        sx={{
          mb: 0.75,

          fontSize: 10,
          fontWeight: 800,
          color: "text.secondary",

          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        Bundle includes
      </Typography>

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
        }}
      >
        {bundleItems.map((bundleItem) => (
          <Box
            key={bundleItem.id}
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 0.75,
              minWidth: 0,
            }}
          >
            <Typography
              sx={{
                flexShrink: 0,

                fontSize: 11,
                fontWeight: 800,
                color: "primary.main",

                fontVariantNumeric: "tabular-nums",
              }}
            >
              {bundleItem.quantity}×
            </Typography>

            <Typography
              sx={{
                minWidth: 0,

                fontSize: 11,
                lineHeight: 1.5,
                color: "text.secondary",

                overflowWrap: "anywhere",
              }}
            >
              {bundleItem.item?.name || "Product"}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function CartPanel({
  cart = [],
  onIncrease,
  onDecrease,
  onRemove,
  subtotal = 0,
  onCheckout,
}) {
  const totalItems = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const formatPrice = (price) => `₱${Number(price || 0).toFixed(2)}`;

  const getCartItemId = (item) => item.cartItemId ?? item.id;

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,

        display: "flex",
        flexDirection: "column",

        overflow: "hidden",
      }}
    >
      {/* CART HEADER */}
      <Box
        sx={{
          flexShrink: 0,

          display: "flex",
          alignItems: "center",
          gap: 1.25,

          pb: 1.75,
        }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            flexShrink: 0,

            display: "grid",
            placeItems: "center",

            borderRadius: 1,

            color: "primary.main",
            backgroundColor: "action.selected",
          }}
        >
          <ShoppingCart size={20} />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 800,
              lineHeight: 1.3,
            }}
          >
            Your Cart
          </Typography>

          <Typography
            sx={{
              mt: 0.25,
              fontSize: 11,
              color: "text.secondary",
            }}
          >
            {totalItems} {totalItems === 1 ? "item" : "items"} in your order
          </Typography>
        </Box>

        <Box
          sx={{
            minWidth: 30,
            height: 30,
            px: 1,

            display: "grid",
            placeItems: "center",

            borderRadius: 1,

            backgroundColor: "action.hover",
          }}
        >
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {totalItems}
          </Typography>
        </Box>
      </Box>

      <Divider />

      {/* SCROLLABLE CART ITEMS */}
      <Box
        sx={{
          flex: "1 1 0",
          minHeight: 0,
          minWidth: 0,

          overflowY: "auto",
          overflowX: "hidden",

          display: "flex",
          flexDirection: "column",
          gap: 1.5,

          py: 1.75,
          pr: 0.25,

          overscrollBehavior: "contain",

          scrollbarWidth: "none",
          msOverflowStyle: "none",

          "&::-webkit-scrollbar": {
            display: "none",
            width: 0,
            height: 0,
          },
        }}
      >
        {cart.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              minHeight: 220,

              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",

              textAlign: "center",
              px: 2,

              color: "text.secondary",
            }}
          >
            <Box
              sx={{
                width: 76,
                height: 76,
                flexShrink: 0,

                display: "grid",
                placeItems: "center",

                borderRadius: "50%",

                backgroundColor: "action.hover",
                color: "text.disabled",

                mb: 2,
              }}
            >
              <ShoppingBag size={32} strokeWidth={1.5} />
            </Box>

            <Typography
              sx={{
                fontSize: 14,
                fontWeight: 800,
                color: "text.primary",
              }}
            >
              Your cart is empty
            </Typography>

            <Typography
              sx={{
                mt: 0.75,
                fontSize: 11,
                lineHeight: 1.6,
                color: "text.secondary",
              }}
            >
              Add something delicious
              <br />
              to get started.
            </Typography>
          </Box>
        ) : (
          cart.map((item) => {
            const cartItemId = getCartItemId(item);

            const itemTotal =
              Number(item.price || 0) * Number(item.quantity || 0);

            const isBundle = item.type === "BUNDLE";

            return (
              <Box
                key={cartItemId}
                sx={{
                  width: "100%",
                  minWidth: 0,
                  flexShrink: 0,

                  display: "flex",
                  flexDirection: "column",
                  gap: 1.25,

                  p: 1.5,

                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 1.5,

                  backgroundColor: "background.paper",

                  transition:
                    "border-color 160ms ease, background-color 160ms ease",

                  "&:hover": {
                    borderColor: "action.disabled",
                    backgroundColor: "action.hover",
                  },
                }}
              >
                {/* PRODUCT INFORMATION */}
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,

                    minWidth: 0,
                  }}
                >
                  <CartItemImage item={item} />

                  <Box
                    sx={{
                      flex: 1,
                      minWidth: 0,
                    }}
                  >
                    <Typography
                      title={item.name}
                      sx={{
                        fontSize: 13,
                        fontWeight: 800,
                        lineHeight: 1.45,

                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",

                        overflow: "hidden",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {item.name}
                    </Typography>

                    <Typography
                      sx={{
                        mt: 0.75,

                        fontSize: 12,
                        fontWeight: 600,
                        color: "text.secondary",

                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatPrice(item.price)} each
                    </Typography>

                    {isBundle && (
                      <Typography
                        sx={{
                          mt: 0.5,

                          fontSize: 10,
                          fontWeight: 800,
                          color: "primary.main",

                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Bundle
                      </Typography>
                    )}
                  </Box>
                </Box>

                {/* BUNDLE CONTENTS */}
                {isBundle && <BundleContents bundleItems={item.bundleItems} />}

                <Divider />

                {/* QUANTITY AND ITEM TOTAL */}
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,

                    minWidth: 0,
                  }}
                >
                  {/* QUANTITY CONTROLS */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,

                      p: 0.5,

                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 1,
                    }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => onDecrease(cartItemId)}
                      aria-label={`Decrease ${item.name} quantity`}
                      sx={{
                        width: 28,
                        height: 28,

                        borderRadius: 1,

                        color: "text.secondary",

                        "&:hover": {
                          color: "primary.main",
                          backgroundColor: "action.hover",
                        },
                      }}
                    >
                      <Minus size={14} />
                    </IconButton>

                    <Typography
                      sx={{
                        minWidth: 22,

                        textAlign: "center",

                        fontSize: 12,
                        fontWeight: 800,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {item.quantity}
                    </Typography>

                    <IconButton
                      size="small"
                      onClick={() => onIncrease(cartItemId)}
                      aria-label={`Increase ${item.name} quantity`}
                      sx={{
                        width: 28,
                        height: 28,

                        borderRadius: 1,

                        color: "text.secondary",

                        "&:hover": {
                          color: "primary.main",
                          backgroundColor: "action.hover",
                        },
                      }}
                    >
                      <Plus size={14} />
                    </IconButton>
                  </Box>

                  {/* ITEM TOTAL */}
                  <Box
                    sx={{
                      minWidth: 0,

                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-end",
                      gap: 0.25,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 10,
                        color: "text.secondary",
                      }}
                    >
                      Item total
                    </Typography>

                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 800,
                        color: "primary.main",
                        whiteSpace: "nowrap",

                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatPrice(itemTotal)}
                    </Typography>
                  </Box>
                </Box>

                {/* REMOVE ITEM */}
                <Button
                  fullWidth
                  size="small"
                  onClick={() => onRemove(cartItemId)}
                  startIcon={<Trash2 size={13} />}
                  sx={{
                    minHeight: 30,

                    justifyContent: "flex-start",

                    px: 0.5,

                    borderRadius: 1,

                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: "none",

                    color: "text.secondary",

                    "&:hover": {
                      color: "error.main",
                      backgroundColor: "action.hover",
                    },
                  }}
                >
                  Remove item
                </Button>
              </Box>
            );
          })
        )}
      </Box>

      {/* FIXED CHECKOUT SUMMARY */}
      <Box
        sx={{
          flexShrink: 0,
          minWidth: 0,

          pt: 1.25,
        }}
      >
        <Box
          sx={{
            p: 1.5,

            border: "1px solid",
            borderColor: "divider",
            borderRadius: 1.5,

            backgroundColor: "background.paper",
          }}
        >
          {/* SUBTOTAL */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,

              mb: 1.5,
            }}
          >
            <Typography
              sx={{
                fontSize: 13,
                fontWeight: 600,
                color: "text.secondary",
              }}
            >
              Subtotal
            </Typography>

            <Typography
              sx={{
                fontSize: 18,
                fontWeight: 800,
                color: "text.primary",
                whiteSpace: "nowrap",

                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatPrice(subtotal)}
            </Typography>
          </Box>

          {/* CHECKOUT BUTTON */}
          <Button
            fullWidth
            variant="contained"
            disabled={cart.length === 0}
            onClick={onCheckout}
            endIcon={<ArrowRight size={16} />}
            sx={{
              height: 42,

              borderRadius: 1,

              fontSize: 13,
              fontWeight: 800,
              textTransform: "none",

              boxShadow: "none",

              "&:hover": {
                boxShadow: "none",
              },
            }}
          >
            Checkout
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
