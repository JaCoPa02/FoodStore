import { useContext, useState } from "react";
import { NavLink, useNavigate } from "react-router";

import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from "@mui/material";

import {
  UserRound,
  LogIn,
  UserPlus,
  LogOut,
  ShoppingBag,
  Sun,
  Moon,
  ChevronDown,
  Settings,
} from "lucide-react";

import { ThemeModeContext } from "../app/theme";
import { useAuth } from "../features/auth/context/AuthContext";

const navItems = [
  { label: "Home", shortLabel: "Home", to: "/", end: true },
  { label: "Products", shortLabel: "Products", to: "/products" },
  { label: "My Orders", shortLabel: "Orders", to: "/orders" },
];

const controlRadius = "8px";

export default function Navbar() {
  const { mode, toggleMode } = useContext(ThemeModeContext);
  const { user, isLoading, isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();

  const [profileAnchor, setProfileAnchor] = useState(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const profileMenuOpen = Boolean(profileAnchor);

  const handleProfileOpen = (event) => {
    setProfileAnchor(event.currentTarget);
  };

  const handleProfileClose = () => {
    setProfileAnchor(null);
  };

  const handleNavigate = (path) => {
    handleProfileClose();
    navigate(path);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    handleProfileClose();

    try {
      await signOut();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const menuItemSx = {
    minHeight: 42,
    mx: 0.75,
    px: 1.5,
    borderRadius: controlRadius,
    "&:hover": {
      bgcolor: "action.hover",
    },
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "background.paper",
        color: "text.primary",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            minHeight: { xs: 58, sm: 64, md: 68 },
            display: "flex",
            justifyContent: "space-between",
            gap: { xs: 0.5, sm: 1.5, md: 2 },
          }}
        >
          {/* BRAND */}
          <Typography
            component={NavLink}
            to="/"
            sx={{
              textDecoration: "none",
              color: "primary.main",
              fontSize: { xs: 20, sm: 23, md: 25 },
              fontWeight: 800,
              letterSpacing: "-1px",
              flexShrink: 0,
            }}
          >
            FoodStore
          </Typography>

          {/* CUSTOMER NAVIGATION ONLY */}
          <Box
            component="nav"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: { xs: 0.25, sm: 0.5, md: 0.75 },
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
                  minWidth: "auto",
                  px: { xs: 0.9, sm: 1.25, md: 1.75 },
                  py: 0.9,
                  borderRadius: controlRadius,
                  fontSize: { xs: 10.5, sm: 12, md: 13 },
                  fontWeight: 600,
                  color: "text.secondary",
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  transition: "background-color 150ms ease, color 150ms ease",
                  "&:hover": {
                    bgcolor: "action.hover",
                    color: "text.primary",
                  },
                  "&.active": {
                    bgcolor: "action.selected",
                    color: "primary.main",
                  },
                  "&:focus, &:focus-visible, &:active": {
                    bgcolor: "action.selected",
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{ display: { xs: "none", sm: "inline" } }}
                >
                  {item.label}
                </Box>

                <Box
                  component="span"
                  sx={{ display: { xs: "inline", sm: "none" } }}
                >
                  {item.shortLabel}
                </Box>
              </Button>
            ))}
          </Box>

          {/* PROFILE MENU */}
          <Box sx={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
            <Button
              onClick={handleProfileOpen}
              disabled={isLoading}
              color="inherit"
              endIcon={<ChevronDown size={15} />}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                minWidth: "auto",
                px: { xs: 0.5, sm: 1 },
                py: 0.6,
                borderRadius: controlRadius,
                textTransform: "none",
                color: "text.primary",
                "&:hover": {
                  bgcolor: "action.hover",
                },
              }}
            >
              <Avatar
                sx={{
                  width: 30,
                  height: 30,
                  bgcolor: isAuthenticated ? "primary.main" : "action.selected",
                  color: isAuthenticated
                    ? "primary.contrastText"
                    : "text.secondary",
                }}
              >
                {isAuthenticated ? (
                  <Typography fontSize={12} fontWeight={700}>
                    {user?.fullName?.charAt(0)?.toUpperCase()}
                  </Typography>
                ) : (
                  <UserRound size={17} />
                )}
              </Avatar>

              <Box
                sx={{
                  display: { xs: "none", sm: "flex" },
                  flexDirection: "column",
                  alignItems: "flex-start",
                  maxWidth: 125,
                }}
              >
                <Typography fontSize={11.5} fontWeight={700} noWrap>
                  {isLoading
                    ? "Loading..."
                    : isAuthenticated
                      ? user?.fullName
                      : "Guest"}
                </Typography>

                {!isLoading && (
                  <Typography fontSize={10} color="text.secondary" noWrap>
                    {isAuthenticated ? "My account" : "Order without account"}
                  </Typography>
                )}
              </Box>
            </Button>

            <Menu
              anchorEl={profileAnchor}
              open={profileMenuOpen}
              onClose={handleProfileClose}
              anchorOrigin={{
                vertical: "bottom",
                horizontal: "right",
              }}
              transformOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
              slotProps={{
                paper: {
                  sx: {
                    mt: 1,
                    width: 265,
                    borderRadius: controlRadius,
                    border: 1,
                    borderColor: "divider",
                    overflow: "hidden",
                  },
                },
              }}
            >
              {/* GUEST MENU */}
              {!isAuthenticated && (
                <>
                  <Box sx={{ px: 2, py: 2 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        mb: 1.5,
                      }}
                    >
                      <Avatar
                        sx={{
                          width: 40,
                          height: 40,
                          bgcolor: "action.selected",
                          color: "text.secondary",
                        }}
                      >
                        <UserRound size={20} />
                      </Avatar>

                      <Box>
                        <Typography fontWeight={700} fontSize={13}>
                          Welcome, Guest!
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          You're browsing as a guest
                        </Typography>
                      </Box>
                    </Box>

                    <Box
                      sx={{
                        p: 1.25,
                        borderRadius: controlRadius,
                        bgcolor: "action.hover",
                      }}
                    >
                      <Typography
                        color="success.main"
                        fontSize={11.5}
                        fontWeight={700}
                      >
                        <ShoppingBag
                          size={14}
                          style={{
                            display: "inline",
                            verticalAlign: "middle",
                            marginRight: 6,
                          }}
                        />
                        Guest checkout available
                      </Typography>
                    </Box>
                  </Box>

                  <Divider />

                  <MenuItem
                    onClick={() => handleNavigate("/products")}
                    sx={{ ...menuItemSx, mt: 1 }}
                  >
                    <ListItemIcon>
                      <ShoppingBag size={17} />
                    </ListItemIcon>

                    <ListItemText
                      primary="Continue shopping"
                      secondary="Browse our products"
                      slotProps={{
                        primary: {
                          sx: { fontSize: 12.5, fontWeight: 600 },
                        },
                        secondary: {
                          sx: { fontSize: 11 },
                        },
                      }}
                    />
                  </MenuItem>

                  <Divider sx={{ my: 1 }} />

                  <Box sx={{ px: 2, pb: 1.5 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mb: 1 }}
                    >
                      Already have an account?
                    </Typography>

                    <Button
                      fullWidth
                      variant="outlined"
                      size="small"
                      startIcon={<LogIn size={15} />}
                      onClick={() => handleNavigate("/login")}
                      sx={{
                        mb: 0.75,
                        borderRadius: controlRadius,
                        textTransform: "none",
                      }}
                    >
                      Sign in
                    </Button>

                    <Button
                      fullWidth
                      variant="text"
                      size="small"
                      startIcon={<UserPlus size={15} />}
                      onClick={() => handleNavigate("/register")}
                      sx={{
                        borderRadius: controlRadius,
                        textTransform: "none",
                      }}
                    >
                      Create an account
                    </Button>
                  </Box>
                </>
              )}

              {/* AUTHENTICATED MENU */}
              {isAuthenticated && (
                <>
                  <Box sx={{ px: 2, py: 1.75 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.25,
                      }}
                    >
                      <Avatar
                        sx={{
                          width: 40,
                          height: 40,
                          bgcolor: "primary.main",
                          fontWeight: 700,
                        }}
                      >
                        {user?.fullName?.charAt(0)?.toUpperCase()}
                      </Avatar>

                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={700} fontSize={13} noWrap>
                          {user?.fullName}
                        </Typography>

                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: "block",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {user?.email}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>

                  <Divider />
                </>
              )}

              <MenuItem
                onClick={() => handleNavigate("/settings/profile")}
                sx={{ ...menuItemSx, mt: 1 }}
              >
                <ListItemIcon>
                  <Settings size={17} />
                </ListItemIcon>

                <ListItemText
                  primary="My Account"
                  slotProps={{
                    primary: {
                      sx: { fontSize: 12.5, fontWeight: 600 },
                    },
                  }}
                />
              </MenuItem>

              <MenuItem onClick={toggleMode} sx={menuItemSx}>
                <ListItemIcon>
                  {mode === "light" ? <Moon size={17} /> : <Sun size={17} />}
                </ListItemIcon>

                <ListItemText
                  primary={mode === "light" ? "Dark mode" : "Light mode"}
                  slotProps={{
                    primary: {
                      sx: { fontSize: 12.5 },
                    },
                  }}
                />
              </MenuItem>

              {isAuthenticated && (
                <>
                  <Divider sx={{ my: 1 }} />

                  <MenuItem
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    sx={{
                      ...menuItemSx,
                      mb: 1,
                      color: "error.main",
                    }}
                  >
                    <ListItemIcon sx={{ color: "error.main" }}>
                      <LogOut size={17} />
                    </ListItemIcon>

                    <ListItemText
                      primary={isLoggingOut ? "Logging out..." : "Logout"}
                      slotProps={{
                        primary: {
                          sx: { fontSize: 12.5, fontWeight: 600 },
                        },
                      }}
                    />
                  </MenuItem>
                </>
              )}
            </Menu>
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
