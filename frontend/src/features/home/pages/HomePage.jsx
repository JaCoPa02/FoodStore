import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";

import { Link as RouterLink } from "react-router";

import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";

// FOOD CATEGORIES
const categories = [
  {
    name: "Burgers",
    description: "Juicy and freshly made",
    emoji: "🍔",
    color: "#FFF0DF",
    darkColor: "#29231D",
  },
  {
    name: "Pizza",
    description: "Cheesy favorites",
    emoji: "🍕",
    color: "#FFE8E4",
    darkColor: "#2A2024",
  },
  {
    name: "Rice Meals",
    description: "Your everyday comfort",
    emoji: "🍛",
    color: "#FFF3CC",
    darkColor: "#29271D",
  },
  {
    name: "Drinks",
    description: "Cool and refreshing",
    emoji: "🥤",
    color: "#E5F3FF",
    darkColor: "#1D2935",
  },
];

// POPULAR PRODUCTS
const popularItems = [
  {
    name: "Classic Burger",
    description: "Beef patty, fresh lettuce, and our signature sauce.",
    price: "₱149",
    emoji: "🍔",
    color: "#FFF0DF",
    darkColor: "#29231D",
  },
  {
    name: "Cheesy Pizza",
    description: "A delicious combination of cheese and tomato.",
    price: "₱249",
    emoji: "🍕",
    color: "#FFE8E4",
    darkColor: "#2A2024",
  },
  {
    name: "Chicken Rice Meal",
    description: "Crispy chicken served with flavorful rice.",
    price: "₱129",
    emoji: "🍗",
    color: "#FFF3CC",
    darkColor: "#29271D",
  },
];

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

// HOME PAGE
export default function HomePage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  return (
    <Box
      sx={{
        width: "100%",
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        overflowX: "hidden",
        color: "text.primary",

        // Prevent the page from stretching too wide
        maxWidth: "1440px",
        mx: "auto",

        // Responsive horizontal spacing
        px: {
          xs: 2,
          sm: 3,
          md: 4,
          lg: 5,
          xl: 6,
        },

        // Responsive vertical spacing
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
          backgroundColor: isDark ? "#14243A" : "#E5F0FF",

          borderRadius: {
            xs: 1,
            sm: 1.5,
            md: 2,
          },

          overflow: "hidden",

          mb: {
            xs: 4,
            sm: 5,
            md: 6,
          },

          transition: "background-color 250ms ease",
        }}
      >
        <Container
          maxWidth={false}
          disableGutters
          sx={{
            width: "100%",
          }}
        >
          <Box
            sx={{
              display: "grid",

              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: "minmax(0, 1.05fr) minmax(0, 0.95fr)",
              },

              gap: {
                xs: 3,
                sm: 4,
                md: 5,
                lg: 6,
              },

              py: {
                xs: 3,
                sm: 4,
                md: 5,
                lg: 6,
              },

              px: {
                xs: 2,
                sm: 3,
                md: 4,
                lg: 5,
              },
            }}
          >
            {/* HERO TEXT */}
            <Box sx={{ minWidth: 0 }}>
              <Chip
                icon={<UtensilsCrossed size={16} />}
                label="Freshly made. Made for you."
                sx={{
                  mb: {
                    xs: 2,
                    sm: 3,
                  },
                  backgroundColor: "background.paper",
                  color: "primary.main",
                  fontWeight: 700,
                  borderRadius: 2,
                  maxWidth: "100%",
                }}
              />

              <Typography
                variant="h1"
                sx={{
                  fontSize: {
                    xs: 34,
                    sm: 44,
                    md: 50,
                    lg: 58,
                    xl: 64,
                  },

                  lineHeight: 1.08,
                  fontWeight: 800,
                  letterSpacing: {
                    xs: "-1px",
                    sm: "-1.3px",
                    lg: "-2px",
                  },
                  color: "text.primary",
                  mb: {
                    xs: 2,
                    sm: 2.5,
                  },
                }}
              >
                Good food.
                <br />
                Great moments.
              </Typography>

              <Typography
                sx={{
                  maxWidth: 500,

                  fontSize: {
                    xs: 15,
                    sm: 16,
                    md: 18,
                  },

                  lineHeight: 1.8,
                  color: "text.secondary",
                  mb: {
                    xs: 2.5,
                    sm: 3.5,
                  },
                }}
              >
                Order your favorites online, enjoy dine-in or takeout, and let
                us take care of the rest.
              </Typography>

              <Stack
                direction={{
                  xs: "column",
                  sm: "row",
                }}
                spacing={1.5}
                sx={{
                  alignItems: {
                    xs: "stretch",
                    sm: "center",
                  },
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
                    px: {
                      xs: 2.5,
                      sm: 3,
                    },
                    py: 1.5,
                    borderRadius: 3,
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
                    px: {
                      xs: 2.5,
                      sm: 3,
                    },
                    py: 1.5,
                    borderRadius: 3,
                    whiteSpace: "nowrap",
                    borderWidth: 1.5,

                    "&:hover": {
                      borderWidth: 1.5,
                    },
                  }}
                >
                  Order Now
                </Button>
              </Stack>

              <Stack
                direction="row"
                spacing={1.5}
                sx={{
                  alignItems: "center",
                  mt: {
                    xs: 2.5,
                    sm: 3.5,
                  },
                  flexWrap: "wrap",
                }}
              >
                <Typography
                  sx={{
                    color: "#F59E0B",
                    fontSize: 18,
                    letterSpacing: 2,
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

            {/* HERO IMAGE */}
            <Box
              sx={{
                position: "relative",
                minWidth: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",

                px: {
                  xs: 0,
                  md: 1,
                },
              }}
            >
              <Box
                component="img"
                src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1000&q=85"
                alt="Freshly prepared burgers"
                sx={{
                  display: "block",
                  width: "100%",
                  maxWidth: {
                    xs: "100%",
                    sm: 520,
                  },

                  height: {
                    xs: 210,
                    sm: 280,
                    md: 300,
                    lg: 350,
                    xl: 390,
                  },

                  objectFit: "cover",
                  borderRadius: {
                    xs: 2.5,
                    sm: 4,
                    md: 5,
                  },
                  boxShadow: "0 20px 50px rgba(30, 64, 120, 0.18)",
                }}
              />

              {/* IMAGE FLOATING CARD */}
              <Paper
                elevation={0}
                sx={{
                  position: "absolute",

                  left: {
                    xs: 8,
                    sm: 12,
                    md: -18,
                  },

                  bottom: {
                    xs: 8,
                    sm: 12,
                    md: 20,
                  },

                  p: {
                    xs: 1.25,
                    sm: 1.5,
                  },
                  borderRadius: 3,

                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,

                  backgroundColor: "background.paper",
                  color: "text.primary",

                  maxWidth: "calc(100% - 16px)",
                }}
              >
                <Box
                  sx={{
                    width: {
                      xs: 36,
                      sm: 42,
                    },
                    height: {
                      xs: 36,
                      sm: 42,
                    },
                    flexShrink: 0,
                    borderRadius: 2.5,

                    backgroundColor: isDark ? "#183326" : "#E8F5E9",

                    display: "grid",
                    placeItems: "center",
                    color: "secondary.main",
                  }}
                >
                  <CheckCircle2 size={22} />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography fontWeight={700} fontSize={14}>
                    Freshly prepared
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    fontSize={13}
                  >
                    Made when you order
                  </Typography>
                </Box>
              </Paper>
            </Box>
          </Box>
        </Container>
      </Box>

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
              lg: "repeat(3, minmax(0, 1fr))",
            },

            gap: {
              xs: 1.25,
              sm: 2,
              md: 2.5,
            },
          }}
        >
          {orderingOptions.map((option) => {
            const Icon = option.icon;

            return (
              <Paper
                key={option.title}
                elevation={0}
                sx={{
                  p: {
                    xs: 1.5,
                    sm: 2,
                    md: 2.5,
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

                  backgroundColor: "background.paper",
                  color: "text.primary",
                  minWidth: 0,

                  transition: "background-color 250ms ease",
                }}
              >
                <Box
                  sx={{
                    width: {
                      xs: 40,
                      sm: 48,
                    },
                    height: {
                      xs: 40,
                      sm: 48,
                    },
                    flexShrink: 0,
                    borderRadius: 3,

                    backgroundColor: isDark ? "#172C45" : "#EAF3FF",

                    color: "primary.main",

                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon size={23} />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    fontWeight={800}
                    sx={{
                      mb: 0.5,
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
                      lineHeight: 1.6,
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
        <SectionHeading
          eyebrow="WHAT ARE YOU CRAVING?"
          title="Explore our menu"
        />

        <Box
          sx={{
            display: "grid",

            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(2, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },

            gap: {
              xs: 1.5,
              sm: 2,
              md: 2.5,
            },
          }}
        >
          {categories.map((category) => (
            <Paper
              key={category.name}
              component={RouterLink}
              to="/products"
              elevation={0}
              sx={{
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

                borderRadius: 2,

                backgroundColor: isDark ? category.darkColor : category.color,

                textDecoration: "none",
                color: "text.primary",

                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",

                transition: "transform 180ms ease, background-color 250ms ease",

                "&:hover": {
                  transform: "translateY(-4px)",
                },
              }}
            >
              <Typography
                sx={{
                  fontSize: {
                    xs: 38,
                    sm: 44,
                    md: 50,
                  },
                  lineHeight: 1,
                }}
              >
                {category.emoji}
              </Typography>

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
                  {category.description}
                </Typography>
              </Box>
            </Paper>
          ))}
        </Box>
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
              key={item.name}
              elevation={0}
              sx={{
                overflow: "hidden",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,

                display: "flex",
                flexDirection: "column",
                height: "100%",
                minWidth: 0,

                backgroundColor: "background.paper",
                color: "text.primary",

                transition: "background-color 250ms ease",
              }}
            >
              {/* PRODUCT IMAGE AREA */}
              <Box
                sx={{
                  height: {
                    xs: 160,
                    sm: 180,
                    md: 190,
                    lg: 210,
                  },

                  flexShrink: 0,

                  backgroundColor: isDark ? item.darkColor : item.color,

                  display: "grid",
                  placeItems: "center",

                  transition: "background-color 250ms ease",
                }}
              >
                <Typography
                  sx={{
                    fontSize: {
                      xs: 76,
                      sm: 82,
                      md: 88,
                    },
                    lineHeight: 1,
                  }}
                >
                  {item.emoji}
                </Typography>
              </Box>

              {/* PRODUCT DETAILS */}
              <Box
                sx={{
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
                  }}
                >
                  {item.name}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    mt: 1,
                    mb: 2.5,
                    lineHeight: 1.7,
                    minHeight: {
                      xs: "auto",
                      sm: 48,
                    },
                  }}
                >
                  {item.description}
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
                    }}
                  >
                    {item.price}
                  </Typography>

                  <Button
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
                    }}
                  >
                    Add to order
                  </Button>
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>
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
