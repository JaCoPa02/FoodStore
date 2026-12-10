import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  ArrowRight,
  ArrowUpDown,
  ClipboardList,
  Clock3,
  ChefHat,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../../../features/auth/context/AuthContext";
import { getKitchenQueue, getKitchenOrder } from "../../../services/chefService";

import { connectWebSocket, subscribe } from "../../../services/websocketService";

import StatusChip from "../../../features/orders/components/StatusChip";

import {
  formatPrice,
  formatDate,
} from "../../../features/orders/utils/orderFormatters";

import sanitizeError from "../../../utils/sanitizeError";

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.25,
        border: 1,
        borderColor: "divider",
        borderRadius: "12px",
        minWidth: 0,
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600}}>
          {title}
        </Typography>

        <Box
          sx={{
            width: 38,
            height: 38,
            display: "grid",
            placeItems: "center",
            borderRadius: "10px",
            bgcolor: "action.hover",
            color: "success.main",
          }}
        >
          <Icon size={19} />
        </Box>
      </Stack>

      <Typography
        variant="h4"
        sx={{ mt: 1.5, lineHeight: 1.1, fontWeight: 800 }}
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
    </Paper>
  );
}

export default function ChefDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Sort direction for the queue preview (oldest first by default).
  const [sortDirection, setSortDirection] = useState("asc");

  const wsConnectedRef = useRef(false);
  const queueRef = useRef(queue);

  queueRef.current = queue;

  const loadQueue = async (refresh = false) => {
    if (refresh) setRefreshing(true);

    setError("");

    try {
      const data = await getKitchenQueue({
        page: 0,
        size: 10,
        sort: sortDirection,
      });
      // Backend returns { content, page, size, totalElements, totalPages, ... }.
      const orders = Array.isArray(data) ? data : data.content ?? [];
      setQueue(orders);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, [sortDirection]);

  // WebSocket: subscribe to chef order confirmations so new confirmed orders
  // appear in the dashboard preview without refreshing.
  useEffect(() => {
    if (wsConnectedRef.current) {
      return;
    }

    connectWebSocket();
    wsConnectedRef.current = true;

    const unsubscribe = subscribe("/topic/chef/orders", async (event) => {
      // Update the status of any existing order that this event refers to.
      setQueue((prev) => {
        const exists = prev.some(
          (o) => o.id === event.id || o.orderCode === event.orderCode,
        );
        if (!exists) {
          return prev;
        }

        return prev.map((o) =>
          o.id === event.id || o.orderCode === event.orderCode
            ? {
                ...o,
                status: event.orderStatus,
                preparedByChef: event.preparedByChef,
              }
            : o
        );
      });

      // For brand-new confirmed orders, fetch the full details.
      const alreadyKnown = queueRef.current.some(
        (o) => o.id === event.id || o.orderCode === event.orderCode,
      );
      if (!alreadyKnown) {
        try {
          const fullOrder = await getKitchenOrder(event.id);
          setQueue((prev) => {
            const alreadyAdded = prev.some(
              (o) => o.id === event.id || o.orderCode === event.orderCode,
            );
            if (alreadyAdded) {
              return prev;
            }
            return [...prev, fullOrder];
          });
        } catch (err) {
          console.error("Unable to fetch new order details:", err);
        }
      }
    });

    return () => {
      unsubscribe();
      wsConnectedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmed = queue.filter(
    (order) => order.status === "CONFIRMED",
  ).length;

  const preparing = queue.filter(
    (order) => order.status === "PREPARING",
  ).length;

  const ready = queue.filter((order) => order.status === "READY").length;

  const recentOrders = [...queue]
    .sort(
      (a, b) =>
        sortDirection === "asc"
          ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 5);

  return (
    <Box sx={{ py: 1 }}>
      {/* Heading */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          mb: 3,
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Kitchen Dashboard
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Welcome back, {user?.fullName || user?.name || "Chef"}. Here's
            what's happening in the kitchen.
          </Typography>
        </Box>

        <Button
          variant="outlined"
          startIcon={
            refreshing ? (
              <CircularProgress size={15} />
            ) : (
              <RefreshCw size={16} />
            )
          }
          disabled={refreshing}
          onClick={() => loadQueue(true)}
          sx={{
            alignSelf: { xs: "flex-start", sm: "center" },
            borderRadius: "9px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Refresh
        </Button>

        <Tooltip title="Sort oldest ↔ newest">
          <span>
            <IconButton
              onClick={() =>
                setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
              }
              color="primary"
              sx={{ border: 1, borderColor: "divider", borderRadius: "9px" }}
            >
              <ArrowUpDown size={18} />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{ mb: 2, borderRadius: "9px" }}
          action={
            <Button
              size="small"
              color="inherit"
              onClick={() => loadQueue(true)}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Welcome panel */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          mb: 3,
          borderRadius: "12px",
          color: "#FFFFFF",
          background:
            "linear-gradient(115deg, #174B38 0%, #236B4B 58%, #32865B 100%)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            width: 190,
            height: 190,
            borderRadius: "50%",
            bgcolor: "rgba(255,255,255,0.07)",
            right: -45,
            top: -85,
          }}
        />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            position: "relative",
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ maxWidth: 560 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ mb: 1, alignItems: "center" }}
            >
              <ChefHat size={19} />
              <Typography
                variant="overline"
                sx={{ letterSpacing: 1.2, fontWeight: 700 }}
              >
                KITCHEN WORKSPACE
              </Typography>
            </Stack>

            <Typography variant="h5" sx={{ mb: 0.75, fontWeight: 800 }}>
              Keep the kitchen moving.
            </Typography>

            <Typography
              variant="body2"
              sx={{ color: "rgba(255,255,255,0.82)", maxWidth: 480 }}
            >
              Review incoming orders, prepare each item, and update orders when
              they're ready.
            </Typography>
          </Box>

          <Button
            variant="contained"
            endIcon={<ArrowRight size={17} />}
            onClick={() => navigate("/chef/queue")}
            sx={{
              flexShrink: 0,
              bgcolor: "#FFFFFF",
              color: "#174B38",
              borderRadius: "9px",
              textTransform: "none",
              fontWeight: 700,
              "&:hover": {
                bgcolor: "rgba(255,255,255,0.9)",
              },
            }}
          >
            Open Kitchen Queue
          </Button>
        </Stack>
      </Paper>

      {/* Statistics */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <StatCard
          title="In Queue"
          value={loading ? "—" : queue.length}
          icon={ClipboardList}
          description="Orders currently assigned to the kitchen"
        />

        <StatCard
          title="Confirmed"
          value={loading ? "—" : confirmed}
          icon={Clock3}
          description="Waiting to be prepared"
        />

        <StatCard
          title="Preparing"
          value={loading ? "—" : preparing}
          icon={ChefHat}
          description="Currently being prepared"
        />

        <StatCard
          title="Ready"
          value={loading ? "—" : ready}
          icon={CheckCircle2}
          description="Preparation completed"
        />
      </Box>

      {/* Queue preview */}
      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        <CardContent
          sx={{ p: { xs: 2, sm: 2.5 }, "&:last-child": { pb: 2.5 } }}
        >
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
                Current Kitchen Queue
              </Typography>
              <Typography variant="body2" color="text.secondary">
                The oldest orders appear first.
              </Typography>
            </Box>

            <Button
              endIcon={<ArrowRight size={16} />}
              onClick={() => navigate("/chef/queue")}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              View all
            </Button>
          </Stack>

          {loading ? (
            <Box sx={{ py: 5, display: "grid", placeItems: "center" }}>
              <CircularProgress size={28} />
            </Box>
          ) : recentOrders.length === 0 ? (
            <Box
              sx={{
                py: 5,
                textAlign: "center",
                border: 1,
                borderColor: "divider",
                borderStyle: "dashed",
                borderRadius: "10px",
              }}
            >
              <ClipboardList
                size={30}
                style={{ opacity: 0.45, marginBottom: 10 }}
              />

              <Typography sx={{ fontWeight: 700 }}>
                Kitchen queue is clear
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                New confirmed orders will appear here.
              </Typography>
            </Box>
          ) : (
            <Stack
              divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}
            >
              {recentOrders.map((order) => (
                <Box
                  key={order.id}
                  sx={{
                    py: 1.75,
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr) auto",
                      sm: "minmax(0, 1.5fr) minmax(110px, 0.8fr) auto auto",
                    },
                    alignItems: "center",
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      sx={{ fontWeight: 700 }}
                      noWrap
                    >
                      {order.orderCode}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {order.customerName || "Customer"} ·{" "}
                      {formatDate(order.createdAt)}
                    </Typography>
                  </Box>

                  <Box sx={{ display: { xs: "none", sm: "block" } }}>
                    <StatusChip status={order.status} />
                  </Box>

                  <Typography
                    variant="subtitle2"
                    sx={{ textAlign: "right", fontWeight: 800 }}
                  >
                    {formatPrice(order.total)}
                  </Typography>

                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => navigate(`/chef/orders/${order.id}`)}
                    sx={{
                      gridColumn: { xs: "1 / -1", sm: "auto" },
                      borderRadius: "8px",
                      textTransform: "none",
                    }}
                  >
                    Details
                  </Button>

                  <Box
                    sx={{
                      display: { xs: "block", sm: "none" },
                      gridColumn: "1 / -1",
                    }}
                  >
                    <StatusChip status={order.status} />
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </CardContent>
      </Paper>
    </Box>
  );
}
