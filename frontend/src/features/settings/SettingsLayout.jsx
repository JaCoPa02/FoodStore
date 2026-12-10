import { useCallback, useEffect, useRef, useState } from "react";

import { Box, Divider, Paper, Typography } from "@mui/material";

import { Navigate, NavLink, Outlet } from "react-router";
import { UserRound, ShieldCheck, Mail, Settings } from "lucide-react";

import { useAuth } from "../auth/context/AuthContext";

const settingsLinks = [
  {
    label: "Personal Information",
    description: "Your account details",
    path: "/settings/profile",
    icon: UserRound,
  },
  {
    label: "Password & Security",
    description: "Protect your account",
    path: "/settings/security",
    icon: ShieldCheck,
  },
  {
    label: "Email Address",
    description: "Manage your email",
    path: "/settings/email",
    icon: Mail,
  },
];

function SettingsNavigation({ compact = false }) {
  const navigationRef = useRef(null);

  const [scrollMetrics, setScrollMetrics] = useState({
    width: 100,
    left: 0,
  });

  const updateScrollMetrics = useCallback(() => {
    const element = navigationRef.current;

    if (!element || !compact) return;

    const { scrollWidth, clientWidth, scrollLeft } = element;

    if (scrollWidth <= 0 || clientWidth <= 0) return;

    const width = Math.min(100, (clientWidth / scrollWidth) * 100);
    const maxScroll = scrollWidth - clientWidth;

    const left = maxScroll > 0 ? (scrollLeft / maxScroll) * (100 - width) : 0;

    setScrollMetrics({
      width,
      left,
    });
  }, [compact]);

  useEffect(() => {
    if (!compact) return;

    const element = navigationRef.current;

    if (!element) return;

    updateScrollMetrics();

    const resizeObserver = new ResizeObserver(updateScrollMetrics);

    resizeObserver.observe(element);

    window.addEventListener("resize", updateScrollMetrics);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateScrollMetrics);
    };
  }, [compact, updateScrollMetrics]);

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {/* Navigation buttons */}
      <Box
        ref={navigationRef}
        component="nav"
        aria-label="Settings navigation"
        onScroll={updateScrollMetrics}
        sx={{
          display: "flex",
          flexDirection: compact ? "row" : "column",
          alignItems: "stretch",
          gap: compact ? 0.75 : 0.5,
          width: "100%",
          minWidth: 0,
          flexWrap: "nowrap",
          justifyContent: compact ? "space-evenly" : "none",
          overflowX: compact ? "auto" : "hidden",
          overflowY: "hidden",

          scrollBehavior: "smooth",
          scrollSnapType: compact ? "x mandatory" : "none",
          scrollPaddingInline: "4px",
          WebkitOverflowScrolling: "touch",

          // Hide native scrollbar because we render our own indicator.
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
        }}
      >
        {settingsLinks.map((item) => {
          const Icon = item.icon;

          return (
            <Box
              key={item.path}
              component={NavLink}
              to={item.path}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 1.25,

                flex: compact ? "0 0 auto" : "initial",

                width: compact ? { xs: 190, sm: 205, md: 215 } : "100%",
                minWidth: compact ? { xs: 190, sm: 205, md: 215 } : 0,
                boxSizing: "border-box",

                height: compact ? 48 : "auto",
                minHeight: compact ? 48 : "auto",

                px: 1.5,
                py: 1.1,

                borderRadius: "8px",
                color: "text.secondary",
                textDecoration: "none",
                scrollSnapAlign: "start",
                transition: "background-color 150ms ease",

                "&:hover": {
                  bgcolor: "action.hover",
                  color: "text.primary",
                },

                "&.active": {
                  bgcolor: "action.selected",
                  color: "primary.main",
                },

                "&.active .settings-description": {
                  color: "text.secondary",
                },
              }}
            >
              {/* Fixed-width icon column */}
              <Box
                sx={{
                  width: 18,
                  minWidth: 18,
                  height: 18,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Icon size={17} />
              </Box>

              {/* Label */}
              <Box
                sx={{
                  minWidth: 0,
                  flex: 1,
                }}
              >
                <Typography
                  variant="body2"
                  fontSize={12.5}
                  fontWeight={600}
                  sx={{
                    lineHeight: 1.4,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </Typography>

                {!compact && (
                  <Typography
                    className="settings-description"
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      display: "block",
                      fontSize: 10.5,
                    }}
                  >
                    {item.description}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        })}
      </Box>

      {/* Always-visible horizontal scrollbar indicator */}
      {compact && (
        <Box
          aria-hidden="true"
          sx={{
            position: "relative",
            width: "100%",
            height: 4,
            mt: 1,
            borderRadius: 10,
            bgcolor: "action.hover",
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: `${scrollMetrics.left}%`,
              width: `${scrollMetrics.width}%`,
              minWidth: "18%",
              borderRadius: 10,
              bgcolor: "text.secondary",
              opacity: 0.65,
              transition: "left 100ms linear, width 100ms linear",
            }}
          />
        </Box>
      )}
    </Box>
  );
}

export default function SettingsLayout() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minHeight: 0,
        maxWidth: 1240,
        mx: "auto",
        px: { xs: 1.5, sm: 2.5, md: 3, lg: 3 },
        py: { xs: 2, sm: 2.5, lg: 3 },

        overflowY: "auto",
        overflowX: "hidden",

        scrollbarWidth: "none",
        "&::-webkit-scrollbar": {
          display: "none",
        },
      }}
    >
      {/* Page heading */}
      <Box sx={{ mb: { xs: 2, sm: 2.5 } }}>
        <Typography
          variant="h5"
          fontWeight={750}
          sx={{
            fontSize: { xs: 20, sm: 22 },
          }}
        >
          Account Settings
        </Typography>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mt: 0.5,
            fontSize: { xs: 12, sm: 13 },
          }}
        >
          Manage your personal details and account preferences.
        </Typography>
      </Box>

      {/* Mobile and tablet navigation */}
      <Paper
        elevation={0}
        sx={{
          display: { xs: "block", lg: "none" },
          mb: 2,
          p: 1,
          border: 1,
          borderColor: "divider",
          borderRadius: "8px",
          overflow: "hidden",
        }}
      >
        <SettingsNavigation compact />
      </Paper>

      {/* Main layout */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "220px minmax(0, 1fr)",
          },
          gap: { xs: 0, lg: 2.5 },
          alignItems: "start",
        }}
      >
        {/* Desktop sidebar */}
        <Paper
          elevation={0}
          sx={{
            display: { xs: "none", lg: "block" },
            minWidth: 0,
            border: 1,
            borderColor: "divider",
            borderRadius: "8px",
            overflow: "hidden",
          }}
        >
          {/* Sidebar header */}
          <Box sx={{ p: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                  borderRadius: "8px",
                  bgcolor: "action.selected",
                  color: "primary.main",
                }}
              >
                <Settings size={18} />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Settings
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  Account management
                </Typography>
              </Box>
            </Box>
          </Box>

          <Divider />

          {/* Sidebar navigation */}
          <Box
            sx={{
              p: 1.25,
              maxHeight: "calc(100dvh - 280px)",
              overflowY: "auto",
              overflowX: "hidden",
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(128,128,128,0.45) transparent",

              "&::-webkit-scrollbar": {
                width: "4px",
              },
              "&::-webkit-scrollbar-track": {
                background: "transparent",
              },
              "&::-webkit-scrollbar-thumb": {
                backgroundColor: "rgba(128,128,128,0.45)",
                borderRadius: "10px",
              },
              "&::-webkit-scrollbar-button": {
                display: "none",
                width: 0,
                height: 0,
              },
            }}
          >
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{
                px: 1,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: 1,
              }}
            >
              Account
            </Typography>

            <Box sx={{ mt: 1 }}>
              <SettingsNavigation />
            </Box>
          </Box>

          <Divider />

          {/* Account information */}
          <Box sx={{ p: 1.75 }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
                mb: 0.5,
              }}
            >
              Signed in as
            </Typography>

            <Typography variant="body2" fontWeight={600} noWrap>
              {user?.fullName || user?.email || "Customer"}
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
                mt: 0.25,
                textTransform: "capitalize",
              }}
            >
              {user?.role?.toLowerCase() || "Customer"} account
            </Typography>
          </Box>
        </Paper>

        {/* Settings page content */}
        <Box
          component="main"
          sx={{
            minWidth: 0,
            width: "100%",
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
