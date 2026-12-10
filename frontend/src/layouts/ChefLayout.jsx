import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, useNavigation } from "react-router";

import PageLoading from "../components/PageLoading";

import {
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  ChefHat,
  LayoutDashboard,
  ClipboardList,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { useAuth } from "../features/auth/context/AuthContext";

const navigationItems = [
  {
    label: "Dashboard",
    path: "/chef/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Kitchen Queue",
    path: "/chef/queue",
    icon: ClipboardList,
  },
];

export default function ChefLayout() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  const isNavigating = navigation.state === "loading";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  if (isLoading || !isAuthenticated) return null;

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

  const sidebarWidth = collapsed ? 76 : 248;

  const renderNavigation = (mobile = false) =>
    navigationItems.map((item) => {
      const Icon = item.icon;
      const active =
        location.pathname === item.path ||
        (item.path !== "/chef/dashboard" &&
          location.pathname.startsWith(`${item.path}/`));

      return (
        <Tooltip
          key={item.path}
          title={collapsed && !mobile ? item.label : ""}
          placement="right"
        >
          <Box
            component={NavLink}
            to={item.path}
            onClick={() => setMobileOpen(false)}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed && !mobile ? "center" : "flex-start",
              gap: 1.5,
              minHeight: 46,
              px: collapsed && !mobile ? 1 : 1.5,
              mb: 0.75,
              borderRadius: "9px",
              textDecoration: "none",
              color: active ? "success.main" : "text.secondary",
              bgcolor: active ? "action.selected" : "transparent",
              fontWeight: active ? 700 : 500,
              transition: "background-color 150ms ease",
              "&:hover": {
                bgcolor: "action.hover",
                color: "text.primary",
              },
            }}
          >
            <Icon size={19} />

            {(!collapsed || mobile) && (
              <Typography
                variant="body2"
                noWrap
                sx={{
                  fontWeight: active ? 700 : 600,
                }}
              >
                {item.label}
              </Typography>
            )}
          </Box>
        </Tooltip>
      );
    });

  const sidebarContent = (mobile = false) => (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        p: 1.5,
      }}
    >
      <Stack
        direction="row"
        spacing={1.25}
        sx={{
          px: 0.5,
          py: 1.5,
          alignItems: "center",
          justifyContent: collapsed && !mobile ? "center" : "flex-start",
        }}
      >
        <Box
          sx={{
            width: 38,
            height: 38,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            bgcolor: "success.main",
            color: "success.contrastText",
            borderRadius: "10px",
          }}
        >
          <ChefHat size={21} />
        </Box>

        {(!collapsed || mobile) && (
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontWeight: 800,
                lineHeight: 1.2,
              }}
            >
              FoodStore
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Chef Workspace
            </Typography>
          </Box>
        )}
      </Stack>

      <Divider sx={{ my: 1.5 }} />

      {(!collapsed || mobile) && (
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ px: 1, mb: 1, fontWeight: 700 }}
        >
          WORKSPACE
        </Typography>
      )}

      <Box sx={{ flex: 1 }}>{renderNavigation(mobile)}</Box>

      <Divider sx={{ mb: 1.5 }} />

      <Stack
        direction="row"
        spacing={1.25}
        sx={{
          px: 0.5,
          alignItems: "center",
          py: 1,
          justifyContent: collapsed && !mobile ? "center" : "flex-start",
        }}
      >
        <Avatar
          sx={{
            width: 34,
            height: 34,
            bgcolor: "success.main",
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          {(user?.fullName || user?.name || "C").charAt(0).toUpperCase()}
        </Avatar>

        {(!collapsed || mobile) && (
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              variant="body2"
              noWrap
              sx={{
                fontWeight: 700,
              }}
            >
              {user?.fullName || user?.name || "Chef"}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              Kitchen Staff
            </Typography>
          </Box>
        )}
      </Stack>

      <Button
        fullWidth
        color="inherit"
        disabled={loggingOut}
        onClick={handleLogout}
        startIcon={<LogOut size={17} />}
        sx={{
          justifyContent: collapsed && !mobile ? "center" : "flex-start",
          minHeight: 42,
          px: collapsed && !mobile ? 1 : 1.5,
          borderRadius: "9px",
          color: "text.secondary",
          textTransform: "none",
          "& .MuiButton-startIcon": {
            mr: collapsed && !mobile ? 0 : 1,
          },
        }}
      >
        {(!collapsed || mobile) && "Sign out"}
      </Button>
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
      <Box
        component="aside"
        sx={{
          display: { xs: "none", md: "block" },
          width: sidebarWidth,
          flexShrink: 0,
          height: "100%",
          bgcolor: "background.paper",
          borderRight: 1,
          borderColor: "divider",
          transition: "width 180ms ease",
        }}
      >
        {sidebarContent()}
      </Box>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <Box
          onClick={() => setMobileOpen(false)}
          sx={{
            display: { xs: "block", md: "none" },
            position: "fixed",
            inset: 0,
            zIndex: 1300,
            bgcolor: "rgba(0,0,0,0.45)",
          }}
        >
          <Box
            onClick={(event) => event.stopPropagation()}
            sx={{
              width: 270,
              height: "100%",
              bgcolor: "background.paper",
              boxShadow: 8,
            }}
          >
            {sidebarContent(true)}
          </Box>
        </Box>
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
        {/* Header */}
        <Box
          component="header"
          sx={{
            minHeight: 68,
            px: { xs: 2, md: 3 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.5}>
            <IconButton
              onClick={() => {
                if (window.innerWidth < 900) {
                  setMobileOpen(true);
                } else {
                  setCollapsed((prev) => !prev);
                }
              }}
              sx={{ borderRadius: "8px" }}
              disableRipple
            >
              <Box sx={{ display: { xs: "block", md: "none" } }}>
                <Menu size={20} />
              </Box>

              <Box sx={{ display: { xs: "none", md: "block" } }}>
                {collapsed ? (
                  <PanelLeftOpen size={20} />
                ) : (
                  <PanelLeftClose size={20} />
                )}
              </Box>
            </IconButton>

            <Box>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 800,
                }}
              >
                Chef Workspace
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: { xs: "none", sm: "block" } }}
              >
                Manage food preparation and kitchen orders
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1}>
            <Avatar
              sx={{
                width: 32,
                height: 32,
                bgcolor: "success.main",
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {(user?.fullName || user?.name || "C").charAt(0).toUpperCase()}
            </Avatar>

            <Box sx={{ display: { xs: "none", sm: "block" } }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                }}
              >
                {user?.fullName || user?.name || "Chef"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Chef
              </Typography>
            </Box>
          </Stack>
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
          <Box sx={{ width: "100%", maxWidth: 1440, mx: "auto" }}>
            <PageLoading open={isNavigating} message="Loading page…" />
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
