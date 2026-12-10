import { useRef } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";

import { Link as RouterLink } from "react-router";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";

import useProducts from "../../products/hooks/useProducts";

// ORDERING OPTIONS
const orderingOptions = [
  {
    title: "Dine In",
    description: "Enjoy your meal at our restaurant.",
    icon: UtensilsCrossed,
  },
  {
    title: "Take Out",
    description: "Order online and pick up your food.",
    icon: ShoppingBag,
  },
  {
    title: "Pay Your Way",
    description: "Pay online or settle at the cashier.",
    icon: CreditCard,
  },
];

// ORDERING STEPS
const orderingSteps = [
  {
    number: "01",
    title: "Choose your food",
    description: "Explore our menu and add your favorite meals to your cart.",
    icon: ShoppingBag,
  },
  {
    number: "02",
    title: "Choose how to order",
    description: "Select dine-in or takeout, then choose your payment method.",
    icon: UtensilsCrossed,
  },
  {
    number: "03",
    title: "Get in the queue",
    description: "Pay online to enter the main queue, or pay at the cashier.",
    icon: Clock3,
  },
];

// CATEGORY COLORS
const categoryColors = [
  { light: "#FFF0DF", dark: "#29231D" },
  { light: "#FFE8E4", dark: "#2A2024" },
  { light: "#FFF3CC", dark: "#29271D" },
  { light: "#E5F3FF", dark: "#1D2935" },
];

// SECTION HEADING
function SectionHeading({ eyebrow, title, buttonText = "View all products" }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: {
          xs: "column",
          sm: "row",
        },
        alignItems: {
          xs: "flex-start",
          sm: "center",
        },
        justifyContent: "space-between",
        gap: 2,
        mb: {
          xs: 2.5,
          sm: 3,
        },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="overline"
          sx={{
            color: "primary.main",
            fontWeight: 800,
            letterSpacing: 1.2,
            lineHeight: 1.5,
          }}
        >
          {eyebrow}
        </Typography>

        <Typography
          variant="h3"
          sx={{
            mt: 0.5,
            fontSize: {
              xs: 28,
              sm: 32,
              md: 36,
              lg: 40,
            },
            fontWeight: 800,
            letterSpacing: {
              xs: "-1px",
              md: "-1.5px",
            },
            lineHeight: 1.15,
            color: "text.primary",
          }}
        >
          {title}
        </Typography>
      </Box>

      <Button
        component={RouterLink}
        to="/products"
        variant="outlined"
        color="primary"
        endIcon={<ArrowUpRight size={18} />}
        sx={{
          flexShrink: 0,
          borderRadius: 3,
          px: {
            xs: 2,
            sm: 2.5,
          },
          py: 1.2,
          minHeight: 44,
          borderWidth: 1.5,
          whiteSpace: "nowrap",

          "&:hover": {
            borderWidth: 1.5,
            backgroundColor: "action.hover",
          },
        }}
      >
        {buttonText}
      </Button>
    </Box>
  );
}

// PRICE FORMATTER
function formatPrice(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

// HOME PAGE
export default function HomePage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const { products, categories, loading, error } = useProducts();

  const categoryScrollRef = useRef(null);

  // Only show available products on the homepage.
  const availableProducts = products.filter(
    (product) => product.available !== false,
  );

  // Use the first available product with an image for the hero.
  const heroProduct =
    availableProducts.find((product) => product.image || product.imageUrl) ||
    availableProducts[0];

  // Show up to three available products.
  const popularItems = availableProducts.slice(0, 3);

  // Scroll category carousel.
  const scrollCategories = (direction) => {
    if (!categoryScrollRef.current) return;

    categoryScrollRef.current.scrollBy({
      left: direction * categoryScrollRef.current.clientWidth * 0.75,
      behavior: "smooth",
    });
  };

  // More than four categories use a horizontal carousel.
  const useCategoryCarousel = categories.length > 4;

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        overflowY: "auto",
        overflowX: "hidden",
        color: "text.primary",
        boxSizing: "border-box",
        px: {
          xs: 2,
          sm: 3,
          md: 4,
          lg: 5,
          xl: 30,
        },
        pt: {
          xs: 2,
          sm: 3,
          md: 4,
          lg: 5,
        },
        pb: {
          xs: 2,
          sm: 3,
          md: 4,
          lg: 5,
        },
        overscrollBehaviorY: "contain",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": {
          display: "none",
        },
      }}
    >
      {/* HERO SECTION */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          mb: { xs: 4, sm: 5, md: 6 },
          borderRadius: { xs: 2, sm: 3, md: 4 },
          background: isDark
            ? "linear-gradient(135deg, #14243A 0%, #101A2B 100%)"
            : "linear-gradient(135deg, #EAF3FF 0%, #F5F8FF 100%)",
          transition: "background 250ms ease",
        }}
      >
        <Box
          sx={{
            position: "relative",
            zIndex: 1,
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "minmax(0, 1.05fr) minmax(0, 0.95fr)",
            },
            alignItems: "center",
            gap: { xs: 3, sm: 4, md: 3, lg: 5 },
            px: { xs: 2, sm: 3, md: 4, lg: 6 },
            py: { xs: 3.5, sm: 4, md: 5, lg: 6 },
          }}
        >
          {/* HERO TEXT */}
          <Box sx={{ minWidth: 0, maxWidth: 600 }}>
            <Chip
              icon={<UtensilsCrossed size={15} />}
              label="Freshly made. Made for you."
              sx={{
                mb: { xs: 2, sm: 2.5 },
                height: { xs: 30, sm: 32 },
                maxWidth: "100%",
                backgroundColor: "background.paper",
                color: "primary.main",
                fontWeight: 700,
                borderRadius: 2,
                "& .MuiChip-icon": { color: "primary.main" },
                "& .MuiChip-label": {
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                },
              }}
            />

            <Typography
              variant="h1"
              sx={{
                fontSize: {
                  xs: "clamp(2rem, 8vw, 2.5rem)",
                  sm: "clamp(2.5rem, 5vw, 3rem)",
                  md: "clamp(2.6rem, 4vw, 3.25rem)",
                  lg: "clamp(3.25rem, 4.2vw, 4rem)",
                },
                lineHeight: 1.08,
                fontWeight: 900,
                letterSpacing: { xs: "-1.5px", md: "-2.5px" },
                color: "text.primary",
                mb: 2,
              }}
            >
              Good food.
              <br />
              <Box component="span" sx={{ color: "primary.main" }}>
                Great moments.
              </Box>
            </Typography>

            <Typography
              sx={{
                maxWidth: 470,
                fontSize: { xs: 14, sm: 15, md: 16 },
                lineHeight: 1.8,
                color: "text.secondary",
                mb: { xs: 2.5, sm: 3 },
              }}
            >
              Order your favorites online, enjoy dine-in or takeout, and let us
              take care of the rest.
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{
                alignItems: { xs: "stretch", sm: "center" },
                width: { xs: "100%", sm: "auto" },
              }}
            >
              <Button
                component={RouterLink}
                to="/products"
                variant="contained"
                color="primary"
                size="large"
                endIcon={<ArrowRight size={18} />}
                sx={{
                  px: 3,
                  py: 1.4,
                  borderRadius: 2,
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                Explore Our Menu
              </Button>

              <Button
                component={RouterLink}
                to="/products"
                variant="outlined"
                color="secondary"
                size="large"
                sx={{
                  px: 3,
                  py: 1.4,
                  borderRadius: 2,
                  fontWeight: 700,
                  borderWidth: 1.5,
                  whiteSpace: "nowrap",
                  "&:hover": { borderWidth: 1.5 },
                }}
              >
                Order Now
              </Button>
            </Stack>

            <Stack
              direction="row"
              spacing={1.25}
              sx={{
                alignItems: "center",
                mt: { xs: 2.5, sm: 3 },
                flexWrap: "wrap",
              }}
            >
              <Typography
                sx={{
                  color: "#F59E0B",
                  fontSize: 17,
                  letterSpacing: 1.5,
                  whiteSpace: "nowrap",
                }}
              >
                ★★★★★
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Good food, happy customers
              </Typography>
            </Stack>
          </Box>

          {/* HERO IMAGE AREA */}
          <Box
            sx={{
              position: "relative",
              width: "100%",
              minWidth: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              px: { xs: 0, sm: 1, md: 0 },
              pt: { xs: 1, sm: 2, md: 0 },
              pb: { xs: 1, sm: 2, md: 0 },
            }}
          >
            {/* IMAGE CONTAINER */}
            <Box
              sx={{
                position: "relative",
                width: "100%",
                maxWidth: { xs: 420, md: 460, lg: 500 },
                aspectRatio: {
                  xs: "1 / 1",
                  sm: "5 / 4",
                  md: "4 / 3",
                },
                display: "grid",
                placeItems: "center",
                borderRadius: { xs: 3, sm: 4 },
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.045)"
                  : "rgba(255,255,255,0.65)",
                border: "1px solid",
                borderColor: isDark
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(255,255,255,0.9)",
              }}
            >
              {/* MAIN DECORATIVE CIRCLE */}
              <Box
                sx={{
                  position: "absolute",
                  width: "70%",
                  aspectRatio: "1 / 1",
                  borderRadius: "50%",
                  backgroundColor: isDark ? "#1D3552" : "#D6E8FF",
                  opacity: 0.65,
                  pointerEvents: "none",
                }}
              />

              {/* OUTER DASHED CIRCLE */}
              <Box
                sx={{
                  position: "absolute",
                  width: "85%",
                  aspectRatio: "1 / 1",
                  borderRadius: "50%",
                  border: "1px dashed",
                  borderColor: isDark
                    ? "rgba(255,255,255,0.18)"
                    : "rgba(25,118,210,0.25)",
                  pointerEvents: "none",
                }}
              />

              {/* PRODUCT IMAGE */}
              {loading ? (
                <CircularProgress sx={{ position: "relative", zIndex: 1 }} />
              ) : heroProduct?.image || heroProduct?.imageUrl ? (
                <Box
                  component="img"
                  src={heroProduct.image || heroProduct.imageUrl}
                  alt={heroProduct.name || "Featured food"}
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    display: "block",
                    width: "100%",
                    height: "100%",
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                    objectPosition: "center",
                    boxSizing: "border-box",
                    p: {
                      xs: 2.5,
                      sm: 3,
                      md: 3.5,
                      lg: 4,
                    },
                    filter: "drop-shadow(0 16px 18px rgba(0,0,0,0.16))",
                  }}
                />
              ) : (
                <Stack
                  spacing={1}
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    alignItems: "center",
                    color: "text.secondary",
                  }}
                >
                  <UtensilsCrossed size={42} />
                  <Typography variant="body2">
                    Explore our delicious menu
                  </Typography>
                </Stack>
              )}
            </Box>

            {/* FLOATING FEATURED PRODUCT CARD */}
            {!loading && heroProduct && (
              <Paper
                elevation={0}
                sx={{
                  position: "absolute",
                  left: { xs: 8, sm: 16, md: 8, lg: 16 },
                  bottom: { xs: 8, sm: 16, md: 12, lg: 18 },
                  zIndex: 3,

                  display: "flex",
                  alignItems: "center",
                  gap: { xs: 1, sm: 1.5 },

                  width: {
                    xs: "calc(100% - 16px)",
                    sm: "auto",
                  },
                  maxWidth: {
                    xs: 280,
                    sm: 310,
                    md: 290,
                    lg: 320,
                  },
                  minWidth: 0,

                  p: { xs: 1, sm: 1.25 },
                  borderRadius: { xs: 2.5, sm: 3 },
                  boxSizing: "border-box",

                  backgroundColor: isDark
                    ? "rgba(17, 28, 44, 0.94)"
                    : "rgba(255, 255, 255, 0.96)",

                  border: "1px solid",
                  borderColor: isDark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(25,118,210,0.12)",

                  boxShadow: "0 12px 32px rgba(0,0,0,0.16)",
                  backdropFilter: "blur(12px)",
                }}
              >
                {/* PRODUCT THUMBNAIL */}
                <Box
                  sx={{
                    width: { xs: 46, sm: 54 },
                    height: { xs: 46, sm: 54 },
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    overflow: "hidden",
                    borderRadius: { xs: 2, sm: 2.5 },
                    background: isDark
                      ? "linear-gradient(135deg, #263D58, #172A40)"
                      : "linear-gradient(135deg, #E5F1FF, #F3F8FF)",
                  }}
                >
                  {heroProduct.image || heroProduct.imageUrl ? (
                    <Box
                      component="img"
                      src={heroProduct.image || heroProduct.imageUrl}
                      alt={heroProduct.name || "Featured product"}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        p: 0.5,
                      }}
                    />
                  ) : (
                    <UtensilsCrossed
                      size={22}
                      color={isDark ? "#90CAF9" : "#1976D2"}
                    />
                  )}
                </Box>

                {/* PRODUCT DETAILS */}
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: 0.4,
                  }}
                >
                  {/* FEATURED LABEL */}
                  <Stack direction="row" spacing={0.5} sx={{alignItems: "center"}}>
                    <Box
                      sx={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        backgroundColor: "success.main",
                        flexShrink: 0,
                      }}
                    />

                    <Typography
                      sx={{
                        fontSize: { xs: 9, sm: 10 },
                        fontWeight: 800,
                        color: "success.main",
                        letterSpacing: 0.8,
                        textTransform: "uppercase",
                        lineHeight: 1.2,
                      }}
                    >
                      Featured choice
                    </Typography>
                  </Stack>

                  {/* PRODUCT NAME */}
                  <Typography
                    sx={{
                      fontSize: { xs: 12, sm: 14 },
                      fontWeight: 800,
                      color: "text.primary",
                      lineHeight: 1.3,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {heroProduct.name}
                  </Typography>

                  {/* SUBTITLE */}
                  <Typography
                    sx={{
                      fontSize: { xs: 10, sm: 11 },
                      color: "text.secondary",
                      lineHeight: 1.3,
                    }}
                  >
                    Freshly prepared for you
                  </Typography>
                </Box>

                {/* VERIFIED ICON */}
                <Box
                  sx={{
                    width: { xs: 28, sm: 32 },
                    height: { xs: 28, sm: 32 },
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    color: "success.main",
                    backgroundColor: isDark
                      ? "rgba(46,125,50,0.18)"
                      : "rgba(46,125,50,0.10)",
                  }}
                >
                  <CheckCircle2 size={18} />
                </Box>
              </Paper>
            )}
          </Box>
        </Box>

        {/* BACKGROUND DECORATION */}
        <Box
          sx={{
            position: "absolute",
            top: { xs: -65, sm: -80, md: -100 },
            right: { xs: -65, sm: -80, md: -100 },
            width: { xs: 160, sm: 210, md: 260 },
            height: { xs: 160, sm: 210, md: 260 },
            borderRadius: "50%",
            backgroundColor: isDark
              ? "rgba(25,118,210,0.08)"
              : "rgba(25,118,210,0.06)",
            pointerEvents: "none",
          }}
        />
      </Box>

      {/* API ERROR */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* ORDERING OPTIONS */}
      <Box
        sx={{
          mb: {
            xs: 5,
            sm: 6,
            md: 7,
          },
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: {
              xs: 1.25,
              sm: 2,
              md: 2.5,
            },
          }}
        >
          {orderingOptions.map((option, index) => {
            const Icon = option.icon;

            return (
              <Paper
                key={option.title}
                elevation={0}
                sx={{
                  position: "relative",
                  overflow: "hidden",
                  p: {
                    xs: 1.75,
                    sm: 2.25,
                    md: 2.75,
                  },
                  minHeight: {
                    xs: 145,
                    sm: 160,
                    md: 175,
                  },
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                  display: "flex",
                  flexDirection: {
                    xs: "column",
                    sm: "row",
                  },
                  alignItems: {
                    xs: "flex-start",
                    sm: "center",
                  },
                  gap: {
                    xs: 1.5,
                    sm: 2,
                  },
                  background: isDark
                    ? "linear-gradient(135deg, #111B2B 0%, #151D2C 55%, #17263A 100%)"
                    : "linear-gradient(135deg, #FFFFFF 0%, #F7FAFF 55%, #EEF5FF 100%)",
                  color: "text.primary",
                  minWidth: 0,
                  transition: "all 250ms ease",
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    top: -35,
                    right: -25,
                    width: 115,
                    height: 115,
                    borderRadius: "50%",
                    backgroundColor: "primary.main",
                    opacity: isDark ? 0.09 : 0.06,
                    transition: "transform 300ms ease",
                  },
                  "&:hover": {
                    borderColor: "primary.main",
                    transform: "translateY(-4px)",
                    boxShadow: isDark
                      ? "0 10px 25px rgba(0, 0, 0, 0.22)"
                      : "0 10px 25px rgba(25, 118, 210, 0.10)",
                    "&::before": {
                      transform: "scale(1.25)",
                    },
                    "& .ordering-option-icon": {
                      transform: "scale(1.08) rotate(-5deg)",
                      backgroundColor: "primary.main",
                      color: "#FFFFFF",
                    },
                  },
                }}
              >
                <Box
                  className="ordering-option-icon"
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    width: {
                      xs: 42,
                      sm: 50,
                    },
                    height: {
                      xs: 42,
                      sm: 50,
                    },
                    flexShrink: 0,
                    borderRadius: 2.5,
                    backgroundColor: isDark ? "#172C45" : "#E3EFFF",
                    color: "primary.main",
                    display: "grid",
                    placeItems: "center",
                    transition: "all 250ms ease",
                  }}
                >
                  <Icon size={24} />
                </Box>

                <Box
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    minWidth: 0,
                  }}
                >
                  <Typography
                    fontWeight={800}
                    sx={{
                      mb: 0.75,
                      fontSize: {
                        xs: 14,
                        sm: 16,
                      },
                    }}
                  >
                    {option.title}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      lineHeight: 1.65,
                      fontSize: {
                        xs: 12,
                        sm: 13,
                        md: 14,
                      },
                    }}
                  >
                    {option.description}
                  </Typography>
                </Box>
              </Paper>
            );
          })}
        </Box>
      </Box>

      {/* CATEGORIES */}
      <Box
        sx={{
          mb: {
            xs: 5,
            sm: 6,
            md: 8,
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: {
              xs: "column",
              sm: "row",
            },
            alignItems: {
              xs: "flex-start",
              sm: "center",
            },
            justifyContent: "space-between",
            gap: 2,
            mb: {
              xs: 2.5,
              sm: 3,
            },
          }}
        >
          <Box>
            <Typography
              variant="overline"
              sx={{
                color: "primary.main",
                fontWeight: 800,
                letterSpacing: 1.2,
              }}
            >
              WHAT ARE YOU CRAVING?
            </Typography>

            <Typography
              variant="h3"
              sx={{
                mt: 0.5,
                fontSize: {
                  xs: 28,
                  sm: 32,
                  md: 36,
                  lg: 40,
                },
                fontWeight: 800,
                letterSpacing: {
                  xs: "-1px",
                  md: "-1.5px",
                },
                lineHeight: 1.15,
              }}
            >
              Explore our menu
            </Typography>
          </Box>

          <Button
            component={RouterLink}
            to="/products"
            variant="outlined"
            color="primary"
            endIcon={<ArrowUpRight size={18} />}
            sx={{
              flexShrink: 0,
              borderRadius: 3,
              px: {
                xs: 2,
                sm: 2.5,
              },
              py: 1.2,
              minHeight: 44,
              borderWidth: 1.5,
              whiteSpace: "nowrap",
            }}
          >
            View all products
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : categories.length === 0 ? (
          <Typography color="text.secondary">
            No categories available yet.
          </Typography>
        ) : useCategoryCarousel ? (
          <Box
            sx={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            {/* LEFT ARROW */}
            <IconButton
              aria-label="Scroll categories left"
              onClick={() => scrollCategories(-1)}
              sx={{
                flexShrink: 0,
                width: 40,
                height: 40,
                border: 1,
                borderColor: "divider",
                backgroundColor: "background.paper",
                color: "text.primary",
                "&:hover": {
                  backgroundColor: "action.hover",
                },
              }}
            >
              <ArrowLeft size={20} />
            </IconButton>

            {/* CATEGORY CAROUSEL */}
            <Box
              ref={categoryScrollRef}
              sx={{
                display: "flex",
                flex: 1,
                minWidth: 0,
                gap: {
                  xs: 1.5,
                  sm: 2,
                  md: 2.5,
                },
                overflowX: "auto",
                scrollBehavior: "smooth",
                scrollSnapType: "x mandatory",
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": {
                  display: "none",
                },
              }}
            >
              {categories.map((category, index) => {
                const colors = categoryColors[index % categoryColors.length];

                return (
                  <Paper
                    key={category.id ?? category.name}
                    component={RouterLink}
                    to="/products"
                    elevation={0}
                    sx={{
                      flex: {
                        xs: "0 0 78%",
                        sm: "0 0 42%",
                        md: "0 0 calc((100% - 2 * 20px) / 3)",
                        lg: "0 0 calc((100% - 2 * 20px) / 3)",
                      },
                      minWidth: 0,
                      minHeight: {
                        xs: 155,
                        sm: 170,
                        md: 190,
                      },
                      p: {
                        xs: 1.75,
                        sm: 2,
                        md: 2.5,
                      },
                      borderRadius: 2,
                      backgroundColor: isDark ? colors.dark : colors.light,
                      textDecoration: "none",
                      color: "text.primary",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      scrollSnapAlign: "start",
                      transition:
                        "transform 180ms ease, background-color 250ms ease",
                      "&:hover": {
                        transform: "translateY(-4px)",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        width: 46,
                        height: 46,
                        borderRadius: 3,
                        display: "grid",
                        placeItems: "center",
                        backgroundColor: isDark
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(255,255,255,0.65)",
                        color: "primary.main",
                      }}
                    >
                      <UtensilsCrossed size={24} />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="h6"
                        fontWeight={800}
                        sx={{
                          fontSize: {
                            xs: 15,
                            sm: 16,
                            md: 18,
                          },
                        }}
                      >
                        {category.name}
                      </Typography>

                      <Typography
                        variant="body2"
                        sx={{
                          mt: 0.5,
                          color: "text.secondary",
                          fontSize: {
                            xs: 12,
                            sm: 13,
                          },
                        }}
                      >
                        Explore our menu
                      </Typography>
                    </Box>
                  </Paper>
                );
              })}
            </Box>

            {/* RIGHT ARROW */}
            <IconButton
              aria-label="Scroll categories right"
              onClick={() => scrollCategories(1)}
              sx={{
                flexShrink: 0,
                width: 40,
                height: 40,
                border: 1,
                borderColor: "divider",
                backgroundColor: "background.paper",
                color: "text.primary",
                "&:hover": {
                  backgroundColor: "action.hover",
                },
              }}
            >
              <ArrowRight size={20} />
            </IconButton>
          </Box>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                sm:
                  categories.length === 3
                    ? "repeat(3, minmax(0, 1fr))"
                    : "repeat(4, minmax(0, 1fr))",
                md:
                  categories.length === 3
                    ? "repeat(3, minmax(0, 1fr))"
                    : "repeat(4, minmax(0, 1fr))",
              },
              gap: {
                xs: 1.5,
                sm: 2,
                md: 2.5,
              },
            }}
          >
            {categories.map((category, index) => {
              const colors = categoryColors[index % categoryColors.length];

              return (
                <Paper
                  key={category.id ?? category.name}
                  component={RouterLink}
                  to="/products"
                  elevation={0}
                  sx={{
                    position: "relative",
                    overflow: "hidden",
                    p: {
                      xs: 1.75,
                      sm: 2,
                      md: 2.5,
                    },
                    minHeight: {
                      xs: 155,
                      sm: 170,
                      md: 190,
                    },
                    borderRadius: 1,
                    background: (theme) =>
                      `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                    textDecoration: "none",
                    color: "background.paper",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    isolation: "isolate",
                    transition: "transform 180ms ease, box-shadow 180ms ease",

                    "&::before": {
                      content: '""',
                      position: "absolute",
                      width: 150,
                      height: 150,
                      borderRadius: "50%",
                      right: -55,
                      top: -65,
                      backgroundColor: "rgba(255,255,255,0.10)",
                      zIndex: -1,
                    },

                    "&::after": {
                      content: '""',
                      position: "absolute",
                      width: 100,
                      height: 100,
                      borderRadius: "50%",
                      right: 25,
                      bottom: -65,
                      backgroundColor: "rgba(255,255,255,0.07)",
                      zIndex: -1,
                    },

                    "&:hover": {
                      transform: "translateY(-5px)",
                      boxShadow: "0 12px 25px rgba(0,0,0,0.15)",

                      "& .category-icon": {
                        transform: "rotate(-8deg) scale(1.08)",
                      },

                      "& .category-arrow": {
                        transform: "translateX(4px)",
                      },
                    },
                  }}
                >
                  {/* CATEGORY ICON */}
                  <Box
                    className="category-icon"
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: 3,
                      display: "grid",
                      placeItems: "center",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      color: "primary.main",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                      transition: "transform 180ms ease",
                    }}
                  >
                    <UtensilsCrossed size={24} />
                  </Box>

                  {/* CATEGORY DETAILS */}
                  <Box
                    sx={{
                      position: "relative",
                      zIndex: 1,
                      minWidth: 0,
                      pr: 4,
                    }}
                  >
                    <Typography
                      variant="h6"
                      fontWeight={800}
                      sx={{
                        fontSize: {
                          xs: 15,
                          sm: 16,
                          md: 18,
                        },
                        lineHeight: 1.3,
                        color: "#FFFFFF",
                      }}
                    >
                      {category.name}
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{
                        mt: 0.5,
                        color: "rgba(255,255,255,0.75)",
                        fontSize: {
                          xs: 12,
                          sm: 13,
                        },
                      }}
                    >
                      Explore our menu
                    </Typography>
                  </Box>

                  {/* ARROW */}
                  <Box
                    className="category-arrow"
                    sx={{
                      position: "absolute",
                      right: {
                        xs: 12,
                        sm: 16,
                      },
                      bottom: {
                        xs: 12,
                        sm: 16,
                      },
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      display: "grid",
                      placeItems: "center",
                      backgroundColor: "rgba(255,255,255,0.18)",
                      color: "#FFFFFF",
                      transition: "transform 180ms ease",
                    }}
                  >
                    <ArrowRight size={17} />
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </Box>

      {/* POPULAR PRODUCTS */}
      <Box
        sx={{
          mb: {
            xs: 5,
            sm: 6,
            md: 8,
          },
        }}
      >
        <SectionHeading
          eyebrow="CUSTOMER FAVORITES"
          title="Popular picks"
          buttonText="See full menu"
        />

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
            <CircularProgress />
          </Box>
        ) : popularItems.length === 0 ? (
          <Typography color="text.secondary">
            No available products to display yet.
          </Typography>
        ) : (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 1fr))",
                lg: "repeat(3, minmax(0, 1fr))",
              },
              gap: {
                xs: 2,
                sm: 2.5,
                lg: 3,
              },
              alignItems: "stretch",
            }}
          >
            {popularItems.map((item) => (
              <Paper
                key={item.id}
                elevation={0}
                sx={{
                  position: "relative",
                  overflow: "hidden",
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  minWidth: 0,
                  background: isDark
                    ? "linear-gradient(145deg, #111827 0%, #151D2C 100%)"
                    : "linear-gradient(145deg, #FFFFFF 0%, #F7FAFF 100%)",
                  color: "text.primary",
                  transition:
                    "transform 250ms ease, box-shadow 250ms ease, border-color 250ms ease",
                  "&:hover": {
                    transform: "translateY(-5px)",
                    borderColor: "primary.main",
                    boxShadow: isDark
                      ? "0 12px 28px rgba(0,0,0,0.25)"
                      : "0 12px 28px rgba(25,118,210,0.12)",
                    "& .popular-item-image": {
                      transform: "scale(1.08)",
                    },
                    "& .popular-item-button": {
                      boxShadow: "0 4px 12px rgba(25,118,210,0.25)",
                    },
                  },
                }}
              >
                {/* PRODUCT IMAGE */}
                <Box
                  sx={{
                    position: "relative",
                    height: {
                      xs: 175,
                      sm: 175,
                      md: 185,
                      lg: 200,
                    },
                    flexShrink: 0,
                    background: isDark
                      ? "linear-gradient(135deg, #1B293D 0%, #172235 100%)"
                      : "linear-gradient(135deg, #EEF5FF 0%, #F8FAFF 100%)",
                    display: "grid",
                    placeItems: "center",
                    overflow: "hidden",
                    "&::before": {
                      content: '""',
                      position: "absolute",
                      width: 130,
                      height: 130,
                      borderRadius: "50%",
                      backgroundColor: "primary.main",
                      opacity: isDark ? 0.09 : 0.07,
                      top: -65,
                      right: -35,
                    },
                    "&::after": {
                      content: '""',
                      position: "absolute",
                      width: 90,
                      height: 90,
                      borderRadius: "50%",
                      backgroundColor: "primary.main",
                      opacity: isDark ? 0.06 : 0.04,
                      bottom: -55,
                      left: -25,
                    },
                  }}
                >
                  {item.image || item.imageUrl ? (
                    <Box
                      className="popular-item-image"
                      component="img"
                      src={item.image || item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      sx={{
                        position: "relative",
                        zIndex: 1,
                        width: "60%",
                        height: "60%",
                        objectFit: "contain",
                        display: "block",
                        transition: "transform 350ms ease",
                      }}
                    />
                  ) : (
                    <UtensilsCrossed
                      size={32}
                      color={theme.palette.text.secondary}
                    />
                  )}
                </Box>

                {/* PRODUCT DETAILS */}
                <Box
                  sx={{
                    position: "relative",
                    p: {
                      xs: 2,
                      sm: 2.5,
                      md: 3,
                    },
                    display: "flex",
                    flexDirection: "column",
                    flexGrow: 1,
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="h6"
                    fontWeight={800}
                    sx={{
                      fontSize: {
                        xs: 17,
                        sm: 18,
                      },
                      lineHeight: 1.4,
                    }}
                  >
                    {item.name}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      mt: 1,
                      mb: 1,
                      lineHeight: 1.7,
                      minHeight: {
                        xs: "auto",
                        sm: 48,
                      },
                    }}
                  >
                    {item.description || "Freshly prepared and ready to enjoy."}
                  </Typography>

                  {/* PRICE AND BUTTON */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: {
                        xs: "flex-start",
                        sm: "center",
                      },
                      flexDirection: {
                        xs: "column",
                        sm: "row",
                      },
                      justifyContent: "space-between",
                      width: "100%",
                      gap: 1.5,
                      mt: "auto",
                    }}
                  >
                    <Typography
                      variant="h6"
                      color="primary"
                      fontWeight={800}
                      sx={{
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                        letterSpacing: "-0.3px",
                      }}
                    >
                      {formatPrice(item.price)}
                    </Typography>

                    <Button
                      className="popular-item-button"
                      component={RouterLink}
                      to="/products"
                      variant="contained"
                      color="primary"
                      size="small"
                      endIcon={<ArrowRight size={16} />}
                      sx={{
                        borderRadius: 2.5,
                        px: 2,
                        py: 1,
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                        width: {
                          xs: "100%",
                          sm: "auto",
                        },
                        transition:
                          "box-shadow 250ms ease, transform 250ms ease",
                      }}
                    >
                      Add to order
                    </Button>
                  </Box>
                </Box>
              </Paper>
            ))}
          </Box>
        )}
      </Box>

      {/* HOW IT WORKS */}
      <Box
        sx={{
          mb: {
            xs: 5,
            sm: 6,
            md: 8,
          },
        }}
      >
        <Box
          sx={{
            textAlign: "center",
            maxWidth: 650,
            mx: "auto",
            mb: {
              xs: 3,
              sm: 4,
            },
            px: {
              xs: 0.5,
              sm: 2,
            },
          }}
        >
          <Typography
            variant="overline"
            color="primary"
            fontWeight={800}
            letterSpacing={1.2}
          >
            SIMPLE AND CONVENIENT
          </Typography>

          <Typography
            variant="h3"
            fontWeight={800}
            sx={{
              fontSize: {
                xs: 28,
                sm: 34,
                md: 40,
              },
              letterSpacing: {
                xs: "-1px",
                md: "-1.5px",
              },
              mt: 0.5,
              mb: 1.5,
            }}
          >
            Your food, your way
          </Typography>

          <Typography
            color="text.secondary"
            sx={{
              lineHeight: 1.8,
              fontSize: {
                xs: 14,
                sm: 16,
              },
            }}
          >
            Order ahead, choose how you want to enjoy your food, and follow your
            order as it moves through the queue.
          </Typography>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: {
              xs: 2,
              sm: 2.5,
            },
          }}
        >
          {orderingSteps.map((step) => {
            const Icon = step.icon;

            return (
              <Paper
                key={step.number}
                elevation={0}
                sx={{
                  p: {
                    xs: 2.5,
                    sm: 3,
                  },
                  borderRadius: 1,
                  border: 1,
                  borderColor: "divider",
                  backgroundColor: "background.paper",
                  color: "text.primary",
                  transition: "background-color 250ms ease",
                }}
              >
                <Stack
                  direction="row"
                  sx={{
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 3,
                  }}
                >
                  <Typography color="primary" fontWeight={800} fontSize={18}>
                    {step.number}
                  </Typography>

                  <Icon size={27} color={theme.palette.primary.main} />
                </Stack>

                <Typography variant="h6" fontWeight={800} mb={1}>
                  {step.title}
                </Typography>

                <Typography
                  color="text.secondary"
                  sx={{
                    lineHeight: 1.8,
                  }}
                >
                  {step.description}
                </Typography>
              </Paper>
            );
          })}
        </Box>
      </Box>

      {/* DINE-IN CTA */}
      <Paper
        elevation={0}
        sx={{
          mb: {
            xs: 3,
            md: 5,
          },
          p: {
            xs: 2.5,
            sm: 3.5,
            md: 5,
          },
          borderRadius: 2,
          backgroundColor: "#173B70",
          color: "#FFFFFF",
          display: "flex",
          flexDirection: {
            xs: "column",
            lg: "row",
          },
          alignItems: {
            xs: "flex-start",
            lg: "center",
          },
          justifyContent: "space-between",
          gap: {
            xs: 2.5,
            md: 3,
          },
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: "center",
            }}
            mb={2}
          >
            <CalendarDays size={20} color="#9CC7FF" />

            <Typography color="#B8D7FF" fontWeight={800}>
              DINE IN WITH US
            </Typography>
          </Stack>

          <Typography
            variant="h3"
            fontWeight={800}
            sx={{
              fontSize: {
                xs: 28,
                sm: 34,
                md: 42,
              },
              letterSpacing: "-1px",
              mb: 1.5,
            }}
          >
            Save a seat.
            <br />
            Enjoy every bite.
          </Typography>

          <Typography
            sx={{
              color: "#D2E2F8",
              maxWidth: 500,
              lineHeight: 1.8,
              fontSize: {
                xs: 14,
                sm: 16,
              },
            }}
          >
            Planning to dine in? Choose your preferred table reservation option
            when placing your order.
          </Typography>
        </Box>

        <Button
          component={RouterLink}
          to="/products"
          variant="contained"
          color="secondary"
          size="large"
          endIcon={<ArrowRight size={18} />}
          sx={{
            px: 3.5,
            py: 1.7,
            borderRadius: 3,
            whiteSpace: "nowrap",
            flexShrink: 0,
            width: {
              xs: "100%",
              sm: "auto",
            },
          }}
        >
          Start Your Order
        </Button>
      </Paper>
    </Box>
  );
}
