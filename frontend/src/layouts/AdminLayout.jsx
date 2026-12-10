import { useState } from "react";
import { NavLink, Outlet, useNavigate, useNavigation } from "react-router";

import PageLoading from "../components/PageLoading";

import {
  Avatar,
  Box,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  List as ListIcon,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../features/auth/context/AuthContext";

const navigationItems = [
  {
    label: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Users",
    path: "/admin/users",
    icon: Users,
  },
  {
    label: "Products",
    path: "/admin/products",
    icon: ShoppingBag,
  },
  {
    label: "Categories",
    path: "/admin/categories",
    icon: ListIcon,
  },
];

export default function AdminLayout() {
  const { user, isLoading, isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const isNavigating = navigation.state === "loading";
  const [loggingOut, setLoggingOut] = useState(false);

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

  if (isLoading) return null;
  if (!isAuthenticated) return null;

  const initials = (user?.fullName || "Admin")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Box
      sx={{
        display: "flex",
        width: "100%",
        height: "100dvh",
        minHeight: 0,
        overflow: "hidden",
        bgcolor: "background.default",
      }}
    >
      <Box
        component="aside"
        sx={{
          width: { xs: 68, sm: 240 },
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          bgcolor: "background.paper",
          borderRight: 1,
          borderColor: "divider",
        }}
      >
        <Box
          sx={{
            minHeight: 76,
            px: { xs: 1, sm: 2 },
            display: "flex",
            alignItems: "center",
            justifyContent: { xs: "center", sm: "flex-start" },
            gap: 1.25,
          }}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              flexShrink: 0,
              borderRadius: 1.75,
              bgcolor: "error.main",
              color: "error.contrastText",
              display: "grid",
              placeItems: "center",
            }}
          >
            <ShieldCheck size={21} />
          </Box>

          <Box sx={{ minWidth: 0, display: { xs: "none", sm: "block" } }}>
            <Typography variant="subtitle1" sx={{
              fontWeight: 850,
              lineHeight: 1.2
            }}>
              FoodStore
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Admin Portal
            </Typography>
          </Box>
        </Box>

        <Divider />

        <Box sx={{ px: { xs: 0.75, sm: 1.5 }, py: 2 }}>
          <Typography
            variant="overline"
            color="text.secondary"
            sx={{
              display: { xs: "none", sm: "block" },
              px: 1.25,
              mb: 1,
              fontWeight: 750,
              letterSpacing: 1.1,
            }}
          >
            WORKSPACE
          </Typography>

          <List disablePadding sx={{ display: "grid", gap: 0.5 }}>
            {navigationItems.map((item) => {
              const Icon = item.icon;

              return (
                <ListItemButton
                  key={item.path}
                  component={NavLink}
                  to={item.path}
                  sx={{
                    minHeight: 44,
                    px: { xs: 0, sm: 1.5 },
                    justifyContent: { xs: "center", sm: "flex-start" },
                    borderRadius: 1.5,
                    color: "text.secondary",
                    "&:hover": {
                      bgcolor: "action.hover",
                      color: "text.primary",
                    },
                    "&.active": {
                      bgcolor: "error.lighter",
                      color: "error.main",
                      "& .MuiListItemIcon-root": {
                        color: "error.main",
                      },
                    },
                  }}
                >
                  <Tooltip
                    title={item.label}
                    placement="right"
                    disableHoverListener={false}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: { xs: 0, sm: 38 },
                        justifyContent: "center",
                        color: "inherit",
                      }}
                    >
                      <Icon size={19} />
                    </ListItemIcon>
                  </Tooltip>

                  <ListItemText
                    primary={item.label}
                    sx={{ display: { xs: "none", sm: "block" }, primaryTypographyProps: {
                      fontSize: 13,
                      fontWeight: 650,
                    } }}
                    
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Box>

        <Box sx={{ flex: 1 }} />

        <Divider />

        <Box sx={{ p: { xs: 1, sm: 1.5 } }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              p: { xs: 0, sm: 1 },
              justifyContent: { xs: "center", sm: "flex-start" },
            }}
          >
            <Avatar
              sx={{
                width: 36,
                height: 36,
                bgcolor: "error.main",
                color: "error.contrastText",
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              {initials}
            </Avatar>

            <Box
              sx={{
                minWidth: 0,
                flex: 1,
                display: { xs: "none", sm: "block" },
              }}
            >
              <Typography variant="body2" noWrap sx={{
                fontWeight: 750
              }}>
                {user?.fullName || "Administrator"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Administrator
              </Typography>
            </Box>

            <Tooltip title="Sign out">
              <span>
                <IconButton
                  size="small"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  sx={{
                    display: { xs: "none", sm: "inline-flex" },
                    color: "text.secondary",
                    "&:hover": {
                      color: "error.main",
                      bgcolor: "action.hover",
                    },
                  }}
                >
                  <LogOut size={18} />
                </IconButton>
              </span>
            </Tooltip>
          </Box>

          <ListItemButton
            onClick={handleLogout}
            disabled={loggingOut}
            sx={{
              display: { xs: "flex", sm: "none" },
              justifyContent: "center",
              mt: 1,
              minHeight: 42,
              borderRadius: 1.5,
              color: "error.main",
            }}
          >
            <LogOut size={19} />
          </ListItemButton>
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Box
          component="header"
          sx={{
            minHeight: 76,
            px: { xs: 2, sm: 3 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            bgcolor: "background.paper",
            borderBottom: 1,
            borderColor: "divider",
          }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{
              fontWeight: 800
            }}>
              Administration
            </Typography>
            <Typography variant="caption" color="text.secondary">
              FoodStore management workspace
            </Typography>
          </Box>

          <Box
            sx={{
              px: 1.5,
              py: 0.75,
              borderRadius: 1.5,
              bgcolor: "action.hover",
              display: "flex",
              alignItems: "center",
              gap: 0.75,
            }}
          >
            <ShieldCheck size={15} />
            <Typography variant="caption" sx={{
              fontWeight: 700
            }}>
              Admin
            </Typography>
          </Box>
        </Box>

        <Box
          component="main"
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            px: { xs: 2, sm: 3, lg: 4 },
            py: { xs: 2, sm: 3 },
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          <PageLoading open={isNavigating} message="Loading page…" />
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
