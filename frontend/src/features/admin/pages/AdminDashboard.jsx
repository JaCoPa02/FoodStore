import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
  Avatar,
  Box,
  Button,
  CardContent,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  Users,
  UserRound,
  ShieldCheck,
  ShoppingBag,
  List,
  ArrowRight,
  UserPlus,
  Activity,
} from "lucide-react";

import { useAuth } from "../../../features/auth/context/AuthContext";
import { getAdminAccounts } from "../../../services/adminService";

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        minWidth: 0,
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        display: "flex",
        alignItems: "center",
        gap: 1.75,
        transition: "border-color 180ms ease, transform 180ms ease",
        "&:hover": {
          borderColor: `${color}.main`,
          transform: "translateY(-2px)",
        },
      }}
    >
      <Box
        sx={{
          width: 46,
          height: 46,
          flexShrink: 0,
          borderRadius: 2,
          bgcolor: `${color}.light`,
          color: `${color}.dark`,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Icon size={21} />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary" sx={{
          fontWeight: 500
        }}>
          {title}
        </Typography>

        <Typography
          variant="h4"
          sx={{ fontWeight: 800,lineHeight: 1.35, fontVariantNumeric: "tabular-nums" }}
        >
          {value}
        </Typography>

        {description && (
          <Typography variant="caption" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}

function getInitials(name) {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    getAdminAccounts()
      .then((data) => {
        if (mounted) {
          setAccounts(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message || "Unable to load accounts.");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const staffCount = accounts.filter(
    (account) => account.role === "STAFF",
  ).length;
  const chefCount = accounts.filter(
    (account) => account.role === "CHEF",
  ).length;
  const adminCount = accounts.filter(
    (account) => account.role === "ADMIN",
  ).length;
  const activeCount = accounts.filter((account) => account.enabled).length;
  const inactiveCount = accounts.length - activeCount;

  const quickActions = [
    {
      title: "User Management",
      description: "Manage staff and chef accounts",
      icon: Users,
      path: "/admin/users",
      color: "primary",
    },
    {
      title: "Product Management",
      description: "Manage your store products",
      icon: ShoppingBag,
      path: "/admin/products",
      color: "success",
    },
    {
      title: "Category Management",
      description: "Organize product categories",
      icon: List,
      path: "/admin/categories",
      color: "info",
    },
  ];

  return (
    <Box sx={{ maxWidth: 1440, mx: "auto", pb: 3 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          mb: 3,
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              letterSpacingL: -0.8,
            }}
          >
            Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Welcome back, {user?.fullName || "Admin"}. Here's your store
            overview.
          </Typography>
        </Box>

        <Chip
          icon={<Activity size={15} />}
          label="Admin Overview"
          color="error"
          variant="outlined"
          sx={{ fontWeight: 650, borderRadius: 1.5 }}
        />
      </Stack>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          mb: 3,
          borderRadius: 2.5,
          color: "#fff",
          background:
            "linear-gradient(115deg, #183C36 0%, #205C4E 55%, #1976D2 120%)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            width: 220,
            height: 220,
            borderRadius: "50%",
            bgcolor: "rgba(255,255,255,0.07)",
            right: -65,
            top: -115,
          }}
        />

        <Box sx={{ position: "relative", zIndex: 1, maxWidth: 620 }}>
          <Typography
            variant="overline"
            sx={{ opacity: 0.8, letterSpacing: 1.5 }}
          >
            FOODSTORE ADMINISTRATION
          </Typography>

          <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, mb: 1 }}>
            Manage your store with confidence.
          </Typography>

          <Typography
            variant="body2"
            sx={{ opacity: 0.85, maxWidth: 520, lineHeight: 1.7 }}
          >
            Keep your accounts, products, and categories organized from one
            central workspace.
          </Typography>

          <Button
            onClick={() => navigate("/admin/users")}
            variant="contained"
            endIcon={<ArrowRight size={17} />}
            sx={{
              mt: 2.5,
              bgcolor: "#fff",
              color: "#183C36",
              fontWeight: 700,
              borderRadius: 1.5,
              textTransform: "none",
              "&:hover": { bgcolor: "rgba(255,255,255,0.88)" },
            }}
          >
            Manage Accounts
          </Button>
        </Box>
      </Paper>

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
          }}
        >
          Account Overview
        </Typography>
        <Typography variant="body2" color="text.secondary">
          A summary of the accounts registered in FoodStore.
        </Typography>
      </Stack>

      {error && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2,
            border: 1,
            borderColor: "error.light",
            borderRadius: 2,
          }}
        >
          <Typography color="error.main" variant="body2">
            {error}
          </Typography>
        </Paper>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 4,
        }}
      >
        <StatCard
          title="Total Accounts"
          value={loading ? "—" : accounts.length}
          icon={Users}
          color="primary"
          description="All registered accounts"
        />
        <StatCard
          title="Staff Members"
          value={loading ? "—" : staffCount}
          icon={UserRound}
          color="info"
          description="Store staff accounts"
        />
        <StatCard
          title="Chefs"
          value={loading ? "—" : chefCount}
          icon={ShieldCheck}
          color="success"
          description="Kitchen accounts"
        />
        <StatCard
          title="Administrators"
          value={loading ? "—" : adminCount}
          icon={ShieldCheck}
          color="secondary"
          description="Admin accounts"
        />
        <StatCard
          title="Active Accounts"
          value={loading ? "—" : activeCount}
          icon={UserPlus}
          color="success"
          description="Enabled accounts"
        />
        <StatCard
          title="Inactive Accounts"
          value={loading ? "—" : inactiveCount}
          icon={UserRound}
          color="warning"
          description="Disabled accounts"
        />
      </Box>

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
          }}
        >
          Quick Actions
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Go directly to the section you want to manage.
        </Typography>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 4,
        }}
      >
        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <Paper
              key={action.path}
              elevation={0}
              onClick={() => navigate(action.path)}
              sx={{
                p: 2.25,
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                cursor: "pointer",
                transition: "all 180ms ease",
                "&:hover": {
                  borderColor: `${action.color}.main`,
                  transform: "translateY(-2px)",
                  boxShadow: 2,
                },
              }}
            >
              <Stack
                direction="row"
                sx={{ alignItems: "center" }}
                spacing={1.5}
              >
                <Box
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 1.75,
                    bgcolor: `${action.color}.light`,
                    color: `${action.color}.dark`,
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={21} />
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontWeight: 750,
                    }}
                  >
                    {action.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {action.description}
                  </Typography>
                </Box>

                <ArrowRight size={18} />
              </Stack>
            </Paper>
          );
        })}
      </Box>

      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack
            direction="row"
            spacing={2}
            sx={{
              mb: 2,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Recent Accounts
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Latest accounts returned by the admin service.
              </Typography>
            </Box>

            <Button
              size="small"
              onClick={() => navigate("/admin/users")}
              endIcon={<ArrowRight size={15} />}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              View all
            </Button>
          </Stack>

          {loading ? (
            <Box sx={{ display: "grid", placeItems: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : accounts.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 4 }}>
              <Users size={30} color="#9e9e9e" />
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                No accounts found.
              </Typography>
            </Box>
          ) : (
            <Stack
              divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}
            >
              {accounts.slice(0, 5).map((account) => (
                <Stack
                  key={account.id}
                  direction="row"
                  spacing={1.5}
                  sx={{ py: 1.5, alignItems: "center" }}
                >
                  <Avatar
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: "action.selected",
                      color: "text.primary",
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    {getInitials(account.fullName || account.email)}
                  </Avatar>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 750 , overflowWrap: "anywhere" }}
                    >
                      {account.fullName || account.email}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {account.email}
                    </Typography>
                  </Box>

                  <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{ flexShrink: 0, alignItems: "center" }}
                  >
                    <Chip
                      label={account.role}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 700 }}
                    />
                    <Chip
                      label={account.enabled ? "Active" : "Inactive"}
                      size="small"
                      color={account.enabled ? "success" : "default"}
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Paper>
    </Box>
  );
}
