import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  ShoppingBag,
  ShoppingCart,
  ClipboardList,
  ChefHat,
  CheckCircle2,
  Plus,
  ArrowRight,
  PackageCheck,
  ScanLine,
  RefreshCw,
  ArrowUpDown,
} from "lucide-react";

import { useAuth } from "../../../features/auth/context/AuthContext";
import { getStaffOrders } from "../../../services/staffService";

import {
  connectWebSocket,
  subscribe,
} from "../../../services/websocketService";

import {
  STATUS_LABELS,
  STATUS_COLORS,
} from "../../../features/orders/constants/orderStatus";

import {
  formatPrice,
  formatDate,
} from "../../../features/orders/utils/orderFormatters";

import sanitizeError from "../../../utils/sanitizeError";

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 2.25 },
        height: "100%",
        border: 1,
        borderColor: "divider",
        borderRadius: "12px",
        transition: "border-color 0.2s ease, transform 0.2s ease",
        "&:hover": {
          borderColor: `${color}.main`,
          transform: "translateY(-2px)",
        },
      }}
    >
      <Stack spacing={2}>
        <Box
          sx={{
            width: 42,
            height: 42,
            display: "grid",
            placeItems: "center",
            borderRadius: "10px",
            bgcolor: `${color}.main`,
            color: `${color}.contrastText`,
          }}
        >
          <Icon size={20} />
        </Box>

        <Box>
          <Typography variant="body2" color="text.secondary" fontWeight={500}>
            {title}
          </Typography>

          <Typography
            variant="h4"
            fontWeight={800}
            sx={{ mt: 0.5, lineHeight: 1.2 }}
          >
            {value}
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 0.75 }}
          >
            {description}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

function QuickAction({ title, description, icon: Icon, onClick }) {
  return (
    <Button
      onClick={onClick}
      variant="outlined"
      color="inherit"
      fullWidth
      sx={{
        p: 2,
        minHeight: 100,
        borderColor: "divider",
        borderRadius: "12px",
        textTransform: "none",
        justifyContent: "flex-start",
        textAlign: "left",
        "&:hover": {
          borderColor: "primary.main",
          bgcolor: "action.hover",
        },
      }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", width: "100%" }}
      >
        <Box
          sx={{
            width: 42,
            height: 42,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: "10px",
            bgcolor: "action.hover",
            color: "primary.main",
          }}
        >
          <Icon size={20} />
        </Box>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="body2" fontWeight={700} color="text.primary">
            {title}
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 0.25 }}
          >
            {description}
          </Typography>
        </Box>

        <ArrowRight size={17} />
      </Stack>
    </Button>
  );
}

function SectionHeader({ title, description, action }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1}
      sx={{
        mb: 2,
        alignItems: { xs: "flex-start", sm: "center" },
        justifyContent: "space-between",
      }}
    >
      <Box>
        <Typography variant="h6" fontWeight={800}>
          {title}
        </Typography>

        {description && (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>

      {action}
    </Stack>
  );
}

function RecentOrderCard({ order, navigate }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.75, sm: 2 },
        border: 1,
        borderColor: "divider",
        borderRadius: "12px",
        transition: "all 0.2s ease",
        "&:hover": {
          borderColor: "primary.main",
          bgcolor: "action.hover",
        },
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
        }}
      >
        {/* Order information */}
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ flex: 1, minWidth: 0, alignItems: "center" }}
        >
          <Box
            sx={{
              width: 46,
              height: 46,
              flexShrink: 0,
              display: "grid",
              placeItems: "center",
              borderRadius: "10px",
              bgcolor: "action.hover",
              color: "primary.main",
            }}
          >
            <ShoppingBag size={21} />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="body2"
              fontWeight={800}
              sx={{ overflowWrap: "anywhere" }}
            >
              {order.orderCode}
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                mt: 0.35,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {order.customerName || "Customer"}
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mt: 0.25 }}
            >
              {formatDate(order.createdAt)}
            </Typography>
          </Box>
        </Stack>

        {/* Status and total */}
        <Stack
          direction="row"
          spacing={{ xs: 1, sm: 3 }}
          sx={{
            alignItems: "center",
            justifyContent: { xs: "space-between", sm: "flex-end" },
          }}
        >
          <Box>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5 }}
            >
              Order status
            </Typography>

            <Chip
              label={STATUS_LABELS[order.status] || order.status}
              color={STATUS_COLORS[order.status] || "default"}
              size="small"
              sx={{
                fontWeight: 700,
                borderRadius: "7px",
              }}
            />
          </Box>

          <Box sx={{ textAlign: { xs: "right", sm: "left" } }}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mb: 0.5 }}
            >
              Order total
            </Typography>

            <Typography
              variant="body1"
              fontWeight={800}
              sx={{ whiteSpace: "nowrap" }}
            >
              {formatPrice(order.total)}
            </Typography>
          </Box>
        </Stack>

        {/* View details */}
        <Button
          variant="outlined"
          size="small"
          endIcon={<ArrowRight size={15} />}
          onClick={() => navigate(`/staff/orders/${order.id}`)}
          sx={{
            minHeight: 36,
            px: 1.75,
            borderRadius: "8px",
            textTransform: "none",
            fontWeight: 700,
            flexShrink: 0,
            alignSelf: { xs: "stretch", sm: "center" },
          }}
        >
          View Details
        </Button>
      </Stack>
    </Paper>
  );
}

export default function StaffDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Sort direction for the recent-orders list (newest first by default).
  const [sortDirection, setSortDirection] = useState("desc");

  // showLoader is false for WebSocket updates so the dashboard
  // refreshes quietly without replacing its content with a loader.
  const loadOrders = useCallback(
    async (showLoader = true) => {
      if (showLoader) {
        setLoading(true);
      }

      setError("");

      try {
        const data = await getStaffOrders({
          page: 0,
          size: 10,
          sort: sortDirection,
        });
        // Backend returns { content, page, size, totalElements, totalPages, ... }.
        const content = Array.isArray(data) ? data : (data.content ?? []);
        setOrders(content);
      } catch (err) {
        setError(sanitizeError(err));
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [sortDirection],
  );

  // Initial dashboard data.
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Refresh the complete order list after every Staff order event.
  // This also catches status changes made by Chefs.
  useEffect(() => {
    connectWebSocket();

    const unsubscribe = subscribe("/topic/staff/orders", () => {
      loadOrders(false);
    });

    return unsubscribe;
  }, [loadOrders]);

  const counts = {
    PENDING: orders.filter((order) => order.status === "PENDING").length,
    CONFIRMED: orders.filter((order) => order.status === "CONFIRMED").length,
    PREPARING: orders.filter((order) => order.status === "PREPARING").length,
    READY: orders.filter((order) => order.status === "READY").length,
  };

  const stats = [
    {
      title: "Total Orders",
      value: orders.length,
      description: "All recorded orders",
      icon: ShoppingBag,
      color: "primary",
    },
    {
      title: "Pending",
      value: counts.PENDING,
      description: "Waiting for confirmation",
      icon: ShoppingCart,
      color: "warning",
    },
    {
      title: "Confirmed",
      value: counts.CONFIRMED,
      description: "Accepted orders",
      icon: ClipboardList,
      color: "info",
    },
    {
      title: "Preparing",
      value: counts.PREPARING,
      description: "Being prepared in the kitchen",
      icon: ChefHat,
      color: "secondary",
    },
    {
      title: "Ready",
      value: counts.READY,
      description: "Waiting for customer pickup",
      icon: CheckCircle2,
      color: "success",
    },
  ];

  const quickActions = [
    {
      title: "All Orders",
      description: "Review and manage customer orders",
      icon: ClipboardList,
      onClick: () => navigate("/staff/orders"),
    },
    {
      title: "Create Counter Order",
      description: "Place an order for a walk-in customer",
      icon: Plus,
      onClick: () => navigate("/staff/orders/create"),
    },
    {
      title: "Pickup Verification",
      description: "Verify a customer's pickup code",
      icon: ScanLine,
      onClick: () => navigate("/staff/pickup-verification"),
    },
    {
      title: "Product Management",
      description: "Manage products and availability",
      icon: PackageCheck,
      onClick: () => navigate("/staff/products"),
    },
  ];

  const recentOrders = [...orders]
    .sort((a, b) =>
      sortDirection === "desc"
        ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    )
    .slice(0, 6);

  const today = new Intl.DateTimeFormat("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <Box sx={{ width: "100%", minWidth: 0, py: { xs: 2, sm: 3 } }}>
      {/* Page header */}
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
            fontWeight={800}
            sx={{ fontSize: { xs: "1.5rem", sm: "1.8rem" } }}
          >
            Welcome back, {user?.fullName?.split(" ")[0] || "Staff"}!
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Here's what's happening with your store today.
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 1 }}
          >
            {today}
          </Typography>
        </Box>

        <Box direction={{ xs: "row" }}>
          <Button
            variant="contained"
            startIcon={<Plus size={18} />}
            onClick={() => navigate("/staff/orders/create")}
            sx={{
              minHeight: 44,
              px: 2.5,
              borderRadius: "10px",
              textTransform: "none",
              fontWeight: 700,
              width: { xs: "100%", sm: "auto" },
              mr: 1,
            }}
          >
            Create Counter Order
          </Button>

          <Tooltip title="Sort newest ↔ oldest">
            <span>
              <IconButton
                onClick={() =>
                  setSortDirection((prev) => (prev === "desc" ? "asc" : "desc"))
                }
                color="primary"
                sx={{ border: 1, borderColor: "divider", borderRadius: "10px" }}
              >
                <ArrowUpDown size={18} />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: "10px" }}
          action={
            <Button color="inherit" size="small" onClick={() => loadOrders()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Order statistics */}
      <SectionHeader
        title="Order Overview"
        description="A quick summary of your store's order activity."
      />

      {loading ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            border: 1,
            borderColor: "divider",
            borderRadius: "12px",
            display: "grid",
            placeItems: "center",
          }}
        >
          <CircularProgress size={28} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Loading order statistics...
          </Typography>
        </Paper>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(3, minmax(0, 1fr))",
              xl: "repeat(5, minmax(0, 1fr))",
            },
            gap: { xs: 1.5, sm: 2 },
            mb: 4,
          }}
        >
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </Box>
      )}

      {/* Quick actions */}
      <Box sx={{ mb: 4 }}>
        <SectionHeader
          title="Quick Actions"
          description="Shortcuts to your daily tasks."
        />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(4, minmax(0, 1fr))",
            },
            gap: 1.5,
          }}
        >
          {quickActions.map((action) => (
            <QuickAction key={action.title} {...action} />
          ))}
        </Box>
      </Box>

      {/* Recent orders */}
      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: "14px",
          overflow: "hidden",
        }}
      >
        <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
          <SectionHeader
            title="Recent Orders"
            description="Keep track of the latest orders received by your store."
            action={
              <Button
                variant="text"
                endIcon={<ArrowRight size={16} />}
                onClick={() => navigate("/staff/orders")}
                sx={{
                  textTransform: "none",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                View All Orders
              </Button>
            }
          />

          {loading ? (
            <Box
              sx={{
                py: 6,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <CircularProgress size={28} />

              <Typography variant="body2" color="text.secondary">
                Loading recent orders...
              </Typography>
            </Box>
          ) : recentOrders.length === 0 ? (
            <Box
              sx={{
                py: 6,
                px: 2,
                textAlign: "center",
                border: 1,
                borderStyle: "dashed",
                borderColor: "divider",
                borderRadius: "12px",
              }}
            >
              <Box
                sx={{
                  width: 54,
                  height: 54,
                  mx: "auto",
                  mb: 1.5,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "14px",
                  bgcolor: "action.hover",
                  color: "text.secondary",
                }}
              >
                <ShoppingBag size={25} />
              </Box>

              <Typography fontWeight={750}>No recent orders</Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                New customer orders will appear here.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.5}>
              {recentOrders.map((order) => (
                <RecentOrderCard
                  key={order.id}
                  order={order}
                  navigate={navigate}
                />
              ))}
            </Stack>
          )}
        </Box>

        <Box
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: 1.5,
            bgcolor: "action.hover",
            borderTop: 1,
            borderColor: "divider",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Showing {recentOrders.length} of {orders.length} orders
          </Typography>

          <Button
            size="small"
            startIcon={<RefreshCw size={14} />}
            onClick={() => loadOrders()}
            disabled={loading}
            sx={{
              textTransform: "none",
              fontWeight: 700,
            }}
          >
            Refresh
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
