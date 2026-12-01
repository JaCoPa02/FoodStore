import {
  Box,
  Button,
  Paper,
  Typography,
  Chip,
  Rating,
  useTheme,
} from "@mui/material";

import { Plus, Star } from "lucide-react";
import { useState } from "react";

export default function ProductCard({ product, onAddToCart }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const [imageError, setImageError] = useState(false);

  const rating = Math.min(5, Math.max(0, Number(product.rating) || 0));

  const productImage = product.imageUrl || product.image;

  const productEmoji =
    product.emoji || (product.type === "BUNDLE" ? "🍔🍟🥤" : "🍽️");

  const showImage = productImage && !imageError;

  return (
    <Paper
      elevation={0}
      sx={{
        height: "100%",
        minWidth: 0,
        overflow: "hidden",

        display: "flex",
        flexDirection: "column",

        borderRadius: 1,

        backgroundColor: "background.paper",
        color: "text.primary",

        transition: "transform 200ms ease, box-shadow 200ms ease",

        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: isDark
            ? "0 14px 30px rgba(0,0,0,0.25)"
            : "0 14px 30px rgba(0,0,0,0.08)",

          "& .product-circle": {
            animation: "spinCircle 5s linear infinite",
          },

          "& .product-image": {
            transform: "translate(-50%, -50%) scale(1.08)",
          },
        },

        "@keyframes spinCircle": {
          from: {
            transform: "translate(-50%, -50%) rotate(0deg)",
          },
          to: {
            transform: "translate(-50%, -50%) rotate(360deg)",
          },
        },
      }}
    >
      <Box
        sx={{
          position: "relative",

          flex: "6 0 0",
          minHeight: 0,
          minWidth: 0,

          overflow: "hidden",

          transition: "background-color 250ms ease",
        }}
      >
        {/* Decorative circle */}
        <Box
          className="product-circle"
          sx={{
            position: "absolute",

            width: 190,
            height: 190,

            borderRadius: "50%",

            top: "50%",
            left: "50%",

            background: isDark
              ? "radial-gradient(circle, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.025) 65%, transparent 100%)"
              : "radial-gradient(circle, rgba(0,0,0,0.055) 0%, rgba(0,0,0,0.015) 65%, transparent 100%)",

            border: "1px solid",
            borderColor: isDark
              ? "rgba(255,255,255,0.06)"
              : "rgba(0,0,0,0.035)",

            transform: "translate(-50%, -50%)",
            transformOrigin: "center",
          }}
        />

        {/* Category badge */}
        <Chip
          icon={
            <Box
              component="span"
              sx={{
                width: 5,
                height: 5,
                borderRadius: "50%",
                backgroundColor: isDark ? "#90CAF9" : "#1976D2",
                ml: "10px !important",
              }}
            />
          }
          label={
            typeof product.category === "object"
              ? product.category?.name || "Uncategorized"
              : product.category || "Uncategorized"
          }
          size="small"
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 2,

            height: 27,
            maxWidth: "calc(100% - 24px)",

            borderRadius: 1,

            color: isDark ? "#E8EAF0" : "#334155",

            backgroundColor: isDark
              ? "rgba(35,35,35,0.72)"
              : "rgba(255,255,255,0.78)",

            border: "1px solid",
            borderColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.06)",

            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",

            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 0.2,

            "& .MuiChip-label": {
              px: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
            },

            "& .MuiChip-icon": {
              mr: 0.5,
            },
          }}
        />

        {/* Product image or not-found emoji */}
        <Box
          className="product-image"
          sx={{
            position: "absolute",
            zIndex: 1,

            top: "50%",
            left: "50%",

            width: 180,
            height: 180,

            display: "grid",
            placeItems: "center",

            transform: "translate(-50%, -50%)",
            transformOrigin: "center",

            transition: "transform 350ms cubic-bezier(0.2, 0.8, 0.2, 1)",

            pointerEvents: "none",
          }}
        >
          {showImage ? (
            <Box
              component="img"
              src={productImage}
              alt={product.name}
              onError={() => setImageError(true)}
              sx={{
                width: "100%",
                height: "100%",

                objectFit: "contain",
                objectPosition: "center",

                display: "block",

                backgroundColor: "transparent",

                border: 0,
                outline: 0,

                filter: "drop-shadow(0 12px 8px rgba(0,0,0,0.18))",
              }}
            />
          ) : (
            <Typography
              component="span"
              sx={{
                fontSize: 76,
                lineHeight: 1,
                userSelect: "none",
              }}
            >
              🚫
            </Typography>
          )}
        </Box>

        {/* Unavailable overlay */}
        {!product.available && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              zIndex: 3,

              display: "grid",
              placeItems: "center",

              backgroundColor: "rgba(0,0,0,0.42)",
            }}
          >
            <Chip
              label="Currently unavailable"
              size="small"
              sx={{
                color: "#fff",
                fontWeight: 700,
                backgroundColor: "rgba(0,0,0,0.65)",
              }}
            />
          </Box>
        )}
      </Box>

      {/* Product details */}
      <Box
        sx={{
          flex: "4 0 0",
          minHeight: 0,
          minWidth: 0,

          p: 2,

          display: "flex",
          flexDirection: "column",

          transition: "background-color 250ms ease",
        }}
      >
        {/* Product name */}
        <Typography
          sx={{
            fontSize: 16,
            fontWeight: 800,
            lineHeight: 1.35,

            color: isDark ? "#FFFFFF" : "#102B4C",

            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",

            flexShrink: 0,
          }}
        >
          {product.name}
        </Typography>

        {/* Description */}
        <Box
          sx={{
            mt: 1,
            mb: 1.25,

            flex: 1,
            minHeight: 0,
            minWidth: 0,

            overflowY: "auto",
            overflowX: "hidden",

            scrollbarWidth: "none",

            "&::-webkit-scrollbar": {
              display: "none",
            },

            overscrollBehavior: "contain",
          }}
        >
          <Typography
            sx={{
              fontSize: 12,
              lineHeight: 1.6,

              color: isDark ? "#B8D9F8" : "#426789",

              overflowWrap: "anywhere",
            }}
          >
            {product.description}
          </Typography>
        </Box>

        {/* Product rating */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.75,

            mb: 1,

            flexShrink: 0,
          }}
        >
          <Rating
            value={rating}
            max={5}
            precision={0.5}
            readOnly
            size="small"
            icon={<Star size={15} fill="#F5A623" color="#F5A623" />}
            emptyIcon={
              <Star size={15} color={isDark ? "#7890A8" : "#A9B8C8"} />
            }
            sx={{
              fontSize: 15,
              "& .MuiRating-icon": {
                mr: "1px",
              },
            }}
          />

          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 700,

              color: isDark ? "#D6E5F5" : "#426789",

              fontVariantNumeric: "tabular-nums",
            }}
          >
            {product.rating != null ? rating.toFixed(1) : "New"}
          </Typography>
        </Box>

        {/* Price and add to order */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,

            mt: "auto",
            minWidth: 0,
            flexShrink: 0,
          }}
        >
          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: -0.5,
              whiteSpace: "nowrap",
              flexShrink: 0,

              color: isDark ? "#FFFFFF" : "#102B4C",
            }}
          >
            ₱{Number(product.price || 0).toFixed(2)}
          </Typography>

          <Button
            variant="contained"
            disabled={!product.available}
            onClick={() => onAddToCart(product)}
            startIcon={<Plus size={15} />}
            sx={{
              minWidth: 0,
              px: 1.5,
              height: 36,

              borderRadius: 1,

              fontSize: 11,
              fontWeight: 800,
              textTransform: "none",
              whiteSpace: "nowrap",

              boxShadow: "none",

              "&:hover": {
                boxShadow: "none",
              },

              "&.Mui-disabled": {
                backgroundColor: "action.disabledBackground",
                color: "text.disabled",
              },
            }}
          >
            {product.available ? "Add to order" : "Unavailable"}
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}
