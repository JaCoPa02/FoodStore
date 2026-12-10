import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import {
  Alert,
  Box,
  Button,
  CardContent,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import {
  ArrowLeft,
  ChefHat,
  CheckCircle2,
  Clock3,
  RefreshCw,
} from "lucide-react";

import OrderItemsAccordion from "../../../features/orders/components/order-items/OrderItemsAccordion";
import OrderMetadata from "../../../features/orders/components/OrderMetadata";
import OrderStatusProgress from "../../../features/orders/components/OrderStatusProgress";
import StatusChip from "../../../features/orders/components/StatusChip";

import { useAuth } from "../../../features/auth/context/AuthContext";

import {
  getKitchenOrder,
  startPreparation,
  markReady,
} from "../../../services/chefService";

import { connectWebSocket, subscribe } from "../../../services/websocketService";

import {
  formatPrice,
  formatDate,
} from "../../../features/orders/utils/orderFormatters";

import sanitizeError from "../../../utils/sanitizeError";

export default function KitchenOrderDetailsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const wsConnectedRef = useRef(false);

  const loadOrder = useCallback(
    async (refresh = false) => {
      const id = Number(orderId);

      if (!Number.isInteger(id) || id <= 0) {
        setError("Invalid order ID.");
        setLoading(false);
        return;
      }

      if (refresh) setRefreshing(true);

      setError("");

      try {
        const data = await getKitchenOrder(id);
        setOrder(data);
      } catch (err) {
        setError(sanitizeError(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [orderId],
  );

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  // WebSocket: subscribe to chef order status changes so this details page
  // updates live when staff confirms/cancels or the order status changes.
  useEffect(() => {
    const id = Number(orderId);
    if (!id || wsConnectedRef.current) {
      return;
    }

    connectWebSocket();
    wsConnectedRef.current = true;

    const unsubscribe = subscribe("/topic/chef/orders", (event) => {
      if (
        event.id === id ||
        event.orderCode === order?.orderCode
      ) {
        setOrder((current) =>
          current
            ? { ...current, status: event.orderStatus, preparedByChef: event.preparedByChef }
            : current,
        );
      }
    });

    return () => {
      unsubscribe();
      wsConnectedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, order?.orderCode]);

  const handleAction = async (action) => {
    if (!order || busy) return;

    setError("");
    setBusy(true);

    const chefEmail = user?.email || "";
    const id = Number(orderId);

    try {
      if (action === "start") {
        await startPreparation(id, chefEmail);
      } else if (action === "ready") {
        await markReady(id, chefEmail);
      }

      await loadOrder(true);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy(false);
    }
  };

  const canStart = order?.status === "CONFIRMED";
  const canReady = order?.status === "PREPARING";

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: 300,
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!order) {
    return (
      <Box sx={{ py: 2 }}>
        <Button
          startIcon={<ArrowLeft size={17} />}
          onClick={() => navigate("/chef/queue")}
          sx={{ mb: 2, textTransform: "none" }}
        >
          Back to Kitchen Queue
        </Button>

        <Alert severity="error" sx={{ borderRadius: "9px" }}>
          {error || "Order not found."}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ py: 1 }}>
      {/* Page heading */}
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
          <Button
            size="small"
            startIcon={<ArrowLeft size={16} />}
            onClick={() => navigate("/chef/queue")}
            sx={{
              mb: 1,
              px: 0,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Back to Kitchen Queue
          </Button>

          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
            }}
          >
            Order Details
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Review order information and update its preparation status.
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
          onClick={() => loadOrder(true)}
          sx={{
            alignSelf: { xs: "flex-start", sm: "center" },
            borderRadius: "9px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Refresh
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{ mb: 2, borderRadius: "9px" }}
        >
          {error}
        </Alert>
      )}

      {/* Order identity panel */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 2.5,
          border: 1,
          borderColor: "divider",
          borderRadius: "12px",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{
                fontWeight: 700,
              }}
            >
              ORDER REFERENCE
            </Typography>

            <Typography
              variant="h5"
              sx={{ overflowWrap: "anywhere", fontWeight: 800 }}
            >
              {order.orderCode}
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Placed on {formatDate(order.createdAt)}
            </Typography>
          </Box>

          <StatusChip status={order.status} />
        </Stack>

        <Divider sx={{ my: 2 }} />

        <OrderStatusProgress status={order.status} />
      </Paper>

      {/* Main content */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1.7fr) minmax(280px, 0.8fr)",
          },
          gap: 2.5,
          alignItems: "start",
        }}
      >
        {/* Order information */}
        <Stack spacing={2.5}>
          <Paper
            elevation={0}
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 800 }}>
                Customer Information
              </Typography>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "1fr 1fr",
                  },
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Customer Name
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    {order.customerName || "—"}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Contact Number
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    {order.contactNumber || "—"}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ mb: 2, alignItems: "center" }}
              >
                <ChefHat size={19} />
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 800,
                  }}
                >
                  Items to Prepare
                </Typography>
              </Stack>

              <OrderItemsAccordion items={order.items || []} />

              <Divider sx={{ my: 2 }} />

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Order Total
                </Typography>

                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 800,
                  }}
                >
                  {formatPrice(order.total)}
                </Typography>
              </Stack>
            </CardContent>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: "12px",
            }}
          >
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 800 }}>
                Order Information
              </Typography>

              <OrderMetadata order={order} />
            </CardContent>
          </Paper>
        </Stack>

        {/* Kitchen actions */}
        <Stack spacing={2.5}>
          <Paper
            elevation={0}
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack
                direction="row"
                spacing={1}
                sx={{ mb: 1, alignItems: "center" }}
              >
                <ChefHat size={19} />
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 800,
                  }}
                >
                  Kitchen Actions
                </Typography>
              </Stack>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2.5 }}
              >
                Update the order when its preparation status changes.
              </Typography>

              {canStart && (
                <Stack spacing={1.5}>
                  <Box
                    sx={{
                      p: 1.5,
                      bgcolor: "action.hover",
                      borderRadius: "9px",
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: "center",
                      }}
                    >
                      <Clock3 size={18} />
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                        }}
                      >
                        Waiting for preparation
                      </Typography>
                    </Stack>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.5 }}
                    >
                      Start preparing this order when the kitchen is ready.
                    </Typography>
                  </Box>

                  <Button
                    fullWidth
                    variant="contained"
                    disabled={busy}
                    onClick={() => handleAction("start")}
                    startIcon={
                      busy ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <ChefHat size={17} />
                      )
                    }
                    sx={{
                      minHeight: 45,
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Start Preparation
                  </Button>
                </Stack>
              )}

              {canReady && (
                <Stack spacing={1.5}>
                  <Box
                    sx={{
                      p: 1.5,
                      bgcolor: "action.hover",
                      borderRadius: "9px",
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: "center",
                      }}
                    >
                      <ChefHat size={18} />
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                        }}
                      >
                        Order is being prepared
                      </Typography>
                    </Stack>

                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.5 }}
                    >
                      Mark this order as ready once all items are prepared.
                    </Typography>
                  </Box>

                  <Button
                    fullWidth
                    variant="contained"
                    color="success"
                    disabled={busy}
                    onClick={() => handleAction("ready")}
                    startIcon={
                      busy ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <CheckCircle2 size={17} />
                      )
                    }
                    sx={{
                      minHeight: 45,
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Mark Ready
                  </Button>
                </Stack>
              )}

              {!canStart && !canReady && (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: "9px",
                    bgcolor: "action.hover",
                    textAlign: "center",
                  }}
                >
                  <CheckCircle2
                    size={24}
                    style={{ marginBottom: 8, opacity: 0.65 }}
                  />

                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 700,
                    }}
                  >
                    No kitchen action available
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mt: 0.5 }}
                  >
                    This order is currently {order.status?.toLowerCase()}.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2,
              border: 1,
              borderColor: "divider",
              borderRadius: "12px",
            }}
          >
            <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 800 }}>
              Kitchen Reminder
            </Typography>

            <Typography variant="body2" color="text.secondary">
              Only mark an order as ready after all items have been prepared.
              The staff team will handle the next customer handoff steps.
            </Typography>
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
