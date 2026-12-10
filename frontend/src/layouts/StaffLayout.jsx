import { useState } from "react";
import {
  Box,
  Button,
  Divider,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import { NavLink, Outlet, useNavigate, useLocation, useNavigation } from "react-router";

import PageLoading from "../components/PageLoading";

import {
  LayoutDashboard,
  ClipboardList,
  Package,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Store,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../features/auth/context/AuthContext";

const navigationItems = [
  {
    label: "Dashboard",
    path: "/staff/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Orders",
    path: "/staff/orders",
    icon: ClipboardList,
  },
  {
    label: "Products",
    path: "/staff/products",
    icon: Package,
  },
];

export default function StaffLayout() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  const isNavigating = navigation.state === "loading";

  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (isLoading) return null;

  if (!isAuthenticated) {
    return null;
  }

  const sidebarWidth = isSmallScreen ? 240 : collapsed ? 76 : 250;

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await signOut();
      navigate("/", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (path) => {
    if (path === "/staff/dashboard") {
      return location.pathname === path;
    }

    return location.pathname.startsWith(path);
  };

  const renderNavigation = () => (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
      }}
    >
      {/* Brand */}
      <Box
        sx={{
          minHeight: 76,
          px: collapsed && !isSmallScreen ? 1.5 : 2.5,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        <Box
          sx={{
            width: 38,
            height: 38,
            flexShrink: 0,
            borderRadius: "10px",
            bgcolor: "primary.main",
            color: "primary.contrastText",
            display: "grid",
            placeItems: "center",
          }}
        >
          <Store size={21} />
        </Box>

        {(!collapsed || isSmallScreen) && (
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: 15,
              }}
            >
              FoodStore
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block" }}
            >
              Staff Portal
            </Typography>
          </Box>
        )}
      </Box>

      <Divider />

      {/* Navigation */}
      <Box sx={{ px: 1.5, pt: 2, flex: 1 }}>
        {(!collapsed || isSmallScreen) && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              px: 1.25,
              mb: 1,
              display: "block",
              letterSpacing: 0.7,
              textTransform: "uppercase",
              fontWeight: 700
            }}
          >
            Workspace
          </Typography>
        )}

        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            const showLabel = !collapsed || isSmallScreen;

            return (
              <Tooltip
                key={item.path}
                title={showLabel ? "" : item.label}
                placement="right"
                arrow
              >
                <Box
                  component={NavLink}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  sx={{
                    minHeight: 44,
                    px: showLabel ? 1.5 : 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: showLabel ? "flex-start" : "center",
                    gap: 1.5,
                    borderRadius: "9px",
                    textDecoration: "none",
                    color: active ? "primary.main" : "text.secondary",
                    bgcolor: active ? "action.selected" : "transparent",
                    fontWeight: active ? 700 : 500,
                    transition: "background-color 150ms ease",
                    "&:hover": {
                      bgcolor: active ? "action.selected" : "action.hover",
                      color: active ? "primary.main" : "text.primary",
                    },
                  }}
                >
                  <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />

                  {showLabel && (
                    <Typography
                      variant="body2"
                      sx={{ flex: 1, fontWeight: active ? 700 : 600 }}
                    >
                      {item.label}
                    </Typography>
                  )}

                  {active && showLabel && <ChevronRight size={16} />}
                </Box>
              </Tooltip>
            );
          })}
        </Box>
      </Box>

      {/* Sidebar footer */}
      <Box sx={{ p: 1.5 }}>
        <Divider sx={{ mb: 1.5 }} />

        <Tooltip
          title={collapsed && !isSmallScreen ? "Sign out" : ""}
          placement="right"
          arrow
        >
          <Button
            fullWidth
            color="error"
            disabled={loggingOut}
            onClick={handleLogout}
            startIcon={showLogoutIcon(collapsed, isSmallScreen)}
            sx={{
              minHeight: 42,
              justifyContent:
                collapsed && !isSmallScreen ? "center" : "flex-start",
              px: collapsed && !isSmallScreen ? 0 : 1.5,
              borderRadius: "9px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            {(!collapsed || isSmallScreen) && (
              <Typography variant="body2" sx={{
                fontWeight: 600
              }}>
                {loggingOut ? "Signing out..." : "Sign out"}
              </Typography>
            )}
          </Button>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box
      sx={{
        display: "flex",
        width: "100%",
        height: "100dvh",
        overflow: "hidden",
        bgcolor: "background.default",
      }}
    >
      {/* Desktop sidebar */}
      {!isSmallScreen && (
        <Box
          component="aside"
          sx={{
            width: sidebarWidth,
            flexShrink: 0,
            height: "100%",
            bgcolor: "background.paper",
            borderRight: 1,
            borderColor: "divider",
            transition: "width 180ms ease",
            overflow: "hidden",
          }}
        >
          {renderNavigation()}
        </Box>
      )}

      {/* Mobile sidebar */}
      {isSmallScreen && mobileOpen && (
        <>
          <Box
            onClick={() => setMobileOpen(false)}
            sx={{
              position: "fixed",
              inset: 0,
              zIndex: 1200,
              bgcolor: "rgba(0, 0, 0, 0.45)",
            }}
          />

          <Box
            component="aside"
            sx={{
              position: "fixed",
              top: 0,
              bottom: 0,
              left: 0,
              zIndex: 1201,
              width: 240,
              bgcolor: "background.paper",
              borderRight: 1,
              borderColor: "divider",
              boxShadow: 8,
            }}
          >
            {renderNavigation()}
          </Box>
        </>
      )}

      {/* Main workspace */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minWidth: 0,
          height: "100%",
          overflow: "hidden",
        }}
      >
        {/* Top header */}
        <Box
          component="header"
          sx={{
            height: 64,
            flexShrink: 0,
            px: { xs: 1.5, sm: 2.5, md: 3 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <StackHeader
            isSmallScreen={isSmallScreen}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            setMobileOpen={setMobileOpen}
            currentLabel={
              navigationItems.find((item) => isActive(item.path))?.label ||
              "Staff Workspace"
            }
          />

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.25,
              minWidth: 0,
            }}
          >
            <Box sx={{ textAlign: "right", minWidth: 0 }}>
              <Typography
                variant="body2"
                noWrap
                sx={{ maxWidth: { xs: 120, sm: 200 }, fontWeight: 700 }}
              >
                {user?.fullName || user?.name || "Staff Member"}
              </Typography>

              <Typography variant="caption" color="text.secondary" noWrap>
                Staff Account
              </Typography>
            </Box>

            <Box
              sx={{
                width: 36,
                height: 36,
                flexShrink: 0,
                borderRadius: "50%",
                bgcolor: "primary.main",
                color: "primary.contrastText",
                display: "grid",
                placeItems: "center",
                fontWeight: 800,
                fontSize: 14,
              }}
            >
              {(user?.fullName || user?.name || "S").charAt(0).toUpperCase()}
            </Box>
          </Box>
        </Box>

        {/* Page content */}
        <Box
          component="main"
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            p: { xs: 2, sm: 2.5, md: 3 },
            "&::-webkit-scrollbar": {
              display: "none",
            },
            scrollbarWidth: "none",
          }}
        >
          <Box sx={{ width: "100%", maxWidth: 1600, mx: "auto" }}>
            <PageLoading open={isNavigating} message="Loading page…" />
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function StackHeader({
  isSmallScreen,
  collapsed,
  setCollapsed,
  setMobileOpen,
  currentLabel,
}) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      {isSmallScreen ? (
        <IconButton
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          sx={{ borderRadius: "8px" }}
        >
          <Menu size={20} />
        </IconButton>
      ) : (
        <Tooltip
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          arrow
        >
          <IconButton
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            sx={{ borderRadius: "8px" }}
          >
            {collapsed ? (
              <PanelLeftOpen size={19} />
            ) : (
              <PanelLeftClose size={19} />
            )}
          </IconButton>
        </Tooltip>
      )}

      <Typography
        variant="body2"
        sx={{
          fontWeight: 700,
        }}
      >
        {currentLabel}
      </Typography>
    </Box>
  );
}

function showLogoutIcon(collapsed, isSmallScreen) {
  return <LogOut size={17} />;
}
