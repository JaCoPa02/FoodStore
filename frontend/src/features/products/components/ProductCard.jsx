import { Box, Button, Paper, Typography, Chip, useTheme } from "@mui/material";

import { Plus, Star } from "lucide-react";
import { memo, useState } from "react";

export default memo(function ProductCard({ product, onAddToCart }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const primary = theme.palette.primary.main;

  const [imageError, setImageError] = useState(false);

  const rating = Math.min(5, Math.max(0, Number(product.rating) || 0));
  const productImage = product.imageUrl || product.image;
  const showImage = productImage && !imageError;

  const category =
    typeof product.category === "object"
      ? product.category?.name || "Uncategorized"
      : product.category || "Uncategorized";

  return (
    <Paper
      elevation={0}
      sx={{
        height: 500,
        minWidth: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        borderRadius: 1,
        backgroundColor: "background.paper",
        color: "text.primary",
        border: "1px solid",
        borderColor: "divider",
        transition: "transform 300ms ease, box-shadow 300ms ease",

        "&:hover": {
          boxShadow: isDark
            ? "0 12px 30px rgba(0, 0, 0, 0.35)"
            : "0 12px 30px rgba(0, 0, 0, 0.12)",

          "& .product-image": {
            transform: "translate(-50%, -50%) scale(1.06) rotate(-2deg)",
          },
        },
      }}
    >
      {/* PRODUCT IMAGE SECTION */}
      <Box
        sx={{
          position: "relative",
          flex: "0 0 70%",
          minHeight: 0,
          minWidth: 0,
          overflow: "hidden",
          isolation: "isolate",
          background: `linear-gradient(145deg, ${primary} 0%, ${primary} 65%, #102B49 130%)`,
        }}
      >
        {/* BACKGROUND DECORATIVE GLOW */}
        <Box
          sx={{
            position: "absolute",
            width: { xs: 210, sm: 250, md: 290 },
            height: { xs: 210, sm: 250, md: 290 },
            borderRadius: "50%",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background:
              "radial-gradient(circle, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.06) 55%, transparent 72%)",
            pointerEvents: "none",
          }}
        />

        {/* DECORATIVE OUTER RING */}
        <Box
          sx={{
            position: "absolute",
            width: { xs: 230, sm: 280, md: 320 },
            aspectRatio: "1",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            border: "1px solid rgba(255,255,255,0.16)",
            pointerEvents: "none",
          }}
        />

        {/* SECOND DECORATIVE RING */}
        <Box
          sx={{
            position: "absolute",
            width: { xs: 175, sm: 215, md: 245 },
            aspectRatio: "1",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            border: "1px dashed rgba(255,255,255,0.22)",
            pointerEvents: "none",
          }}
        />

        {/* DECORATIVE CORNER CIRCLES */}
        <Box
          sx={{
            position: "absolute",
            top: -35,
            right: -35,
            width: { xs: 95, sm: 125 },
            height: { xs: 95, sm: 125 },
            borderRadius: "50%",
            backgroundColor: "rgba(255,255,255,0.07)",
            pointerEvents: "none",
          }}
        />

        <Box
          sx={{
            position: "absolute",
            bottom: -45,
            left: -35,
            width: { xs: 110, sm: 150 },
            height: { xs: 110, sm: 150 },
            borderRadius: "50%",
            backgroundColor: "rgba(255,255,255,0.06)",
            pointerEvents: "none",
          }}
        />

        {/* TOP BADGES */}
        <Box
          sx={{
            position: "absolute",
            top: { xs: 10, sm: 14 },
            left: { xs: 10, sm: 14 },
            right: { xs: 10, sm: 14 },
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          {/* CATEGORY BADGE */}
          <Chip
            label={category}
            size="small"
            sx={{
              height: { xs: 26, sm: 30 },
              maxWidth: "65%",
              borderRadius: 1.5,
              color: "#FFFFFF",
              backgroundColor: "rgba(0,0,0,0.20)",
              border: "1px solid rgba(255,255,255,0.28)",
              backdropFilter: "blur(12px)",
              fontSize: { xs: 9, sm: 10 },
              fontWeight: 800,
              letterSpacing: 0.4,
              "& .MuiChip-label": {
                px: { xs: 1, sm: 1.25 },
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              },
            }}
          />

          {/* RATING BADGE */}
          <Box
            sx={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              gap: 0.65,
              px: { xs: 1, sm: 1.25 },
              py: { xs: 0.65, sm: 0.8 },
              borderRadius: 1.5,
              backgroundColor: "rgba(0,0,0,0.20)",
              border: "1px solid rgba(255,255,255,0.28)",
              backdropFilter: "blur(12px)",
            }}
          >
            <Star size={13} fill="#FFD166" color="#FFD166" />

            <Typography
              sx={{
                fontSize: { xs: 10, sm: 11 },
                fontWeight: 800,
                color: "#FFFFFF",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {product.rating != null ? rating.toFixed(1) : "New"}
            </Typography>
          </Box>
        </Box>

        {/* PRODUCT IMAGE */}
        <Box
          className="product-image"
          sx={{
            position: "absolute",
            zIndex: 1,
            top: "51%",
            left: "50%",
            width: { xs: "76%", sm: "72%", md: "70%" },
            height: { xs: "76%", sm: "76%", md: "78%" },
            maxWidth: { xs: 220, sm: 250, md: 270 },
            maxHeight: 270,
            display: "grid",
            placeItems: "center",
            transform: "translate(-50%, -50%)",
            transition: "transform 350ms ease",
            pointerEvents: "none",
          }}
        >
          {showImage ? (
            <Box
              component="img"
              src={productImage}
              alt={product.name}
              loading="lazy"
              decoding="async"
              onError={() => setImageError(true)}
              sx={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                objectPosition: "center",
                display: "block",
                filter: "drop-shadow(0 18px 14px rgba(0,0,0,0.30))",
              }}
            />
          ) : (
            <Typography
              component="span"
              sx={{
                fontSize: { xs: 60, sm: 70, md: 80 },
                lineHeight: 1,
                userSelect: "none",
                filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.15))",
              }}
            >
              🚫
            </Typography>
          )}
        </Box>

        {/* BOTTOM PRODUCT LABEL */}
        <Box
          sx={{
            position: "absolute",
            left: { xs: 10, sm: 14 },
            right: { xs: 10, sm: 14 },
            bottom: { xs: 10, sm: 14 },
            zIndex: 2,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              px: { xs: 1.25, sm: 1.75 },
              py: { xs: 0.65, sm: 0.8 },
              borderRadius: 10,
              backgroundColor: "rgba(0,0,0,0.20)",
              border: "1px solid rgba(255,255,255,0.18)",
              backdropFilter: "blur(10px)",
              maxWidth: "100%",
            }}
          >
            <Box
              sx={{
                width: 6,
                height: 6,
                flexShrink: 0,
                borderRadius: "50%",
                backgroundColor: "#8EF0A0",
                boxShadow: "0 0 8px rgba(142,240,160,0.8)",
              }}
            />

            <Typography
              sx={{
                color: "#FFFFFF",
                fontSize: { xs: 9, sm: 10 },
                fontWeight: 700,
                letterSpacing: 0.6,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              MADE FRESH FOR YOU
            </Typography>
          </Box>
        </Box>

        {/* UNAVAILABLE OVERLAY */}
        {!product.available && (
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              zIndex: 4,
              display: "grid",
              placeItems: "center",
              backgroundColor: "rgba(5,10,18,0.62)",
              backdropFilter: "blur(5px)",
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 1,
                px: 2,
                py: 2,
                borderRadius: 3,
                backgroundColor: "rgba(0,0,0,0.35)",
                border: "1px solid rgba(255,255,255,0.20)",
                textAlign: "center",
              }}
            >
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "50%",
                  backgroundColor: "rgba(255,255,255,0.12)",
                  color: "#FFFFFF",
                  fontSize: 21,
                  fontWeight: 800,
                }}
              >
                !
              </Box>

              <Typography
                sx={{
                  color: "#FFFFFF",
                  fontSize: { xs: 12, sm: 13 },
                  fontWeight: 800,
                }}
              >
                Currently unavailable
              </Typography>

              <Typography
                sx={{
                  color: "rgba(255,255,255,0.75)",
                  fontSize: 10,
                }}
              >
                Please check back later
              </Typography>
            </Box>
          </Box>
        )}
      </Box>

      {/* Product details */}
      <Box
        sx={{
          flex: "0 0 30%",
          minHeight: 0,
          minWidth: 0,
          p: 2,
          display: "flex",
          flexDirection: "column",
          backgroundColor: "background.paper",
        }}
      >
        <Typography
          sx={{
            fontSize: 16,
            fontWeight: 800,
            lineHeight: 1.35,
            color: "text.primary",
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
            mt: 0.75,
            mb: 1,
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
              color: "text.secondary",
              overflowWrap: "anywhere",
            }}
          >
            {product.description || "No description available."}
          </Typography>
        </Box>

        {/* Price and add button */}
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
              color: "text.primary",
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
});
