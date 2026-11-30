import {
  AppBar,
  Badge,
  Box,
  Button,
  Container,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import { NavLink } from "react-router";

import { ShoppingCart, Sun, Moon } from "lucide-react";

import { useContext } from "react";
import { ThemeModeContext } from "../app/theme";

const navItems = [
  {
    label: "Home",
    shortLabel: "Home",
    to: "/",
    end: true,
  },
  {
    label: "Products",
    shortLabel: "Products",
    to: "/products",
  },
  {
    label: "My Orders",
    shortLabel: "Orders",
    to: "/orders",
  },
];

export default function Navbar() {
  const theme = useTheme();

  const isSmallLaptop = useMediaQuery(theme.breakpoints.between("md", "lg"));

  const cartCount = 0;

  const { mode, toggleMode } = useContext(ThemeModeContext);

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: "background.paper",
        color: "text.primary",
        borderBottom: "1px solid",
        borderColor: "divider",
        transition: "background-color 250ms ease, border-color 250ms ease",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            minHeight: {
              xs: 60,
              sm: 68,
              md: 72,
            },

            display: "flex",
            justifyContent: "space-between",
            gap: {
              xs: 0.5,
              sm: 1,
              md: 2,
            },
          }}
        >
          {/* BRAND */}
          <Typography
            component={NavLink}
            to="/"
            sx={{
              textDecoration: "none",
              color: "primary.main",

              fontSize: {
                xs: 20,
                sm: 23,
                md: 25,
              },

              fontWeight: 800,
              letterSpacing: "-1px",
              flexShrink: 0,
            }}
          >
            FoodStore
          </Typography>

          {/* NAVIGATION */}
          <Box
            component="nav"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: {
                xs: 0,
                sm: 0.5,
                md: 1,
              },
              minWidth: 0,
            }}
          >
            {navItems.map((item) => (
              <Button
                key={item.to}
                component={NavLink}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? "active" : "")}
                color="inherit"
                disableRipple
                sx={{
                  position: "relative",
                  minWidth: "auto",

                  px: {
                    xs: 0.75,
                    sm: 1.25,
                    md: 2,
                  },

                  py: 1.2,
                  borderRadius: 5,

                  fontSize: {
                    xs: 10.5,
                    sm: 12,
                    md: 14,
                  },

                  fontWeight: 700,
                  color: "text.secondary",
                  backgroundColor: "transparent",
                  whiteSpace: "nowrap",

                  "&:hover": {
                    color: "primary.main",
                    backgroundColor: "transparent",
                  },

                  "&::after": {
                    content: '""',
                    position: "absolute",
                    left: "50%",
                    bottom: 0,
                    width: "0%",
                    height: "3px",
                    borderRadius: "3px",
                    backgroundColor: "primary.main",
                    transform: "translateX(-50%)",
                    transition: "width 250ms ease",
                  },

                  "&.active": {
                    color: "primary.main",
                    backgroundColor: "transparent",
                  },

                  "&.active::after": {
                    width: "100%",
                  },

                  "&:focus, &:focus-visible, &:active": {
                    backgroundColor: "transparent",
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: {
                      xs: "none",
                      sm: "inline",
                    },
                  }}
                >
                  {item.label}
                </Box>

                <Box
                  component="span"
                  sx={{
                    display: {
                      xs: "inline",
                      sm: "none",
                    },
                  }}
                >
                  {item.shortLabel}
                </Box>
              </Button>
            ))}

          </Box>

          {/* THEME TOGGLE */}
          <Tooltip
            title={
              mode === "light" ? "Switch to dark mode" : "Switch to light mode"
            }
          >
            <IconButton
              onClick={toggleMode}
              aria-label="Toggle color theme"
              disableRipple
              size="small"
              sx={{
                flexShrink: 0,
                color: "text.primary",
                backgroundColor: "transparent",

                "&:hover": {
                  backgroundColor: "action.hover",
                },

                "&:active": {
                  backgroundColor: "transparent",
                },
              }}
            >
              {mode === "light" ? <Moon size={20} /> : <Sun size={20} />}
            </IconButton>
          </Tooltip>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
