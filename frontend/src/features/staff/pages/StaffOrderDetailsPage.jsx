import { useCallback, useEffect, useState } from "react";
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
  ClipboardList,
  CalendarDays,
  UserRound,
  Phone,
  CreditCard,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  ScanLine,
} from "lucide-react";

import OrderItemsAccordion from "../../../features/orders/components/order-items/OrderItemsAccordion";
import OrderMetadata from "../../../features/orders/components/OrderMetadata";
import OrderStatusProgress from "../../../features/orders/components/OrderStatusProgress";
import StatusChip from "../../../features/orders/components/StatusChip";

import { useAuth } from "../../../features/auth/context/AuthContext";

import {
  getStaffOrder,
  confirmOrder,
  cancelOrder,
} from "../../../services/staffService";

import {
  connectWebSocket,
  subscribe,
} from "../../../services/websocketService";

import {
  formatPrice,
  formatDate,
} from "../../../features/orders/utils/orderFormatters";

import sanitizeError from "../../../utils/sanitizeError";

function DetailItem({ icon: Icon, label, value }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
      <Box
        sx={{
          width: 38,
          height: 38,
          flexShrink: 0,
          display: "grid",
          placeItems: "center",
          borderRadius: "9px",
          bgcolor: "action.hover",
          color: "primary.main",
        }}
      >
        <Icon size={18} />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>

        <Typography
          variant="body2"
          fontWeight={700}
          sx={{ mt: 0.25, overflowWrap: "anywhere" }}
        >
          {value || "—"}
        </Typography>
      </Box>
    </Stack>
  );
}

function SectionTitle({ title, description }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="h6" fontWeight={800}>
        {title}
      </Typography>

      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
          {description}
        </Typography>
      )}
    </Box>
  );
}

export default function StaffOrderDetailsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { orderId } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Load the complete order from the backend.
  const loadOrder = useCallback(
    async (showLoader = false) => {
      const id = Number(orderId);

      if (!id) {
        setOrder(null);
        setError("Invalid order ID.");
        setLoading(false);
        return;
      }

      if (showLoader) {
        setLoading(true);
      }

      try {
        const fullOrder = await getStaffOrder(id);
        setOrder(fullOrder);
        setError("");
      } catch (err) {
        setError(sanitizeError(err));
      } finally {
        if (showLoader) {
          setLoading(false);
        }
      }
    },
    [orderId],
  );

  // Initial order load.
  useEffect(() => {
    loadOrder(true);
  }, [loadOrder]);

  // Refresh the complete order whenever Staff receives an update.
  // This ensures items, customer details, total, and metadata stay current.
  useEffect(() => {
    const id = Number(orderId);

    if (!id) return;

    connectWebSocket();

    const unsubscribe = subscribe("/topic/staff/orders", (event) => {
      if (Number(event.id) === id) {
        loadOrder(false);
      }
    });

    return unsubscribe;
  }, [orderId, loadOrder]);

  const handleAction = async (action) => {
    if (!order) return;

    if (action === "pickup") {
      navigate(
        `/staff/pickup-verification?orderCode=${encodeURIComponent(
          order.orderCode,
        )}`,
      );
      return;
    }

    setError("");
    setBusy(true);

    const staffEmail = user?.email || "";
    const id = Number(orderId);

    try {
      if (action === "confirm") {
        await confirmOrder(id, staffEmail);
      } else if (action === "cancel") {
        await cancelOrder(
          id,
          staffEmail,
          "Cancelled by staff from order details.",
        );
      }

      await loadOrder(false);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy(false);
    }
  };

  const canConfirm = order?.status === "PENDING";

  const canCancel =
    order?.status === "PENDING" || order?.status === "CONFIRMED";

  const canPickup = order?.status === "READY";

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: 300,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <CircularProgress size={30} />

        <Typography variant="body2" color="text.secondary">
          Loading order details...
        </Typography>
      </Box>
    );
  }

  if (!order) {
    return (
      <Box sx={{ py: 5, textAlign: "center" }}>
        <Box
          sx={{
            width: 58,
            height: 58,
            mx: "auto",
            mb: 2,
            display: "grid",
            placeItems: "center",
            borderRadius: "14px",
            bgcolor: "action.hover",
            color: "text.secondary",
          }}
        >
          <ClipboardList size={26} />
        </Box>

        <Typography variant="h6" fontWeight={800}>
          Order not found
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {error || "We couldn't find this order."}
        </Typography>

        <Button
          variant="contained"
          startIcon={<ArrowLeft size={17} />}
          onClick={() => navigate("/staff/orders")}
          sx={{ mt: 2, borderRadius: "9px", textTransform: "none" }}
        >
          Back to Orders
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0, py: { xs: 2, sm: 3 } }}>
      {/* Page header */}
      <Stack spacing={2} sx={{ mb: 3 }}>
        <Button
          variant="text"
          color="inherit"
          startIcon={<ArrowLeft size={17} />}
          onClick={() => navigate("/staff/orders")}
          sx={{
            alignSelf: "flex-start",
            px: 0,
            textTransform: "none",
            fontWeight: 700,
          }}
        >
          Back to All Orders
        </Button>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2.5 },
            border: 1,
            borderColor: "divider",
            borderRadius: "14px",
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
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ minWidth: 0, alignItems: "center" }}
            >
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  flexShrink: 0,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "12px",
                  bgcolor: "action.hover",
                  color: "primary.main",
                }}
              >
                <ShoppingBag size={23} />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="h5"
                  fontWeight={800}
                  sx={{
                    fontSize: { xs: "1.2rem", sm: "1.5rem" },
                    overflowWrap: "anywhere",
                  }}
                >
                  {order.orderCode}
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Order details and management
                </Typography>
              </Box>
            </Stack>

            <StatusChip status={order.status} />
          </Stack>
        </Paper>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
          {error}
        </Alert>
      )}

      {/* Main content */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: "minmax(0, 1fr) 320px",
          },
          gap: 2.5,
          alignItems: "start",
        }}
      >
        {/* Main order information */}
        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          {/* Customer information */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
            }}
          >
            <SectionTitle
              title="Customer Information"
              description="Contact details associated with this order."
            />

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 2.5,
              }}
            >
              <DetailItem
                icon={UserRound}
                label="Customer Name"
                value={order.customerName}
              />

              <DetailItem
                icon={Phone}
                label="Contact Number"
                value={order.contactNumber}
              />
            </Box>
          </Paper>

          {/* Order timeline */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
            }}
          >
            <SectionTitle
              title="Order Progress"
              description="Current progress through the order workflow."
            />

            <OrderStatusProgress status={order.status} />

            <Divider sx={{ my: 2 }} />

            <DetailItem
              icon={CalendarDays}
              label="Order Placed"
              value={formatDate(order.createdAt)}
            />
          </Paper>

          {/* Order items */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
              minWidth: 0,
            }}
          >
            <SectionTitle
              title="Order Items"
              description="Products and bundles included in this order."
            />

            <OrderItemsAccordion items={order.items || []} />
          </Paper>

          {/* Order metadata */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
            }}
          >
            <SectionTitle
              title="Order Information"
              description="Additional details about this transaction."
            />

            <OrderMetadata order={order} />
          </Paper>

          {/* Order total */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
            }}
          >
            <Stack
              direction="row"
              spacing={2}
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography variant="body2" color="text.secondary">
                  Total Amount
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  Final order total
                </Typography>
              </Box>

              <Typography
                variant="h5"
                fontWeight={800}
                color="primary.main"
                sx={{ whiteSpace: "nowrap" }}
              >
                {formatPrice(order.total)}
              </Typography>
            </Stack>
          </Paper>
        </Stack>

        {/* Actions sidebar */}
        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 2.5 },
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
            }}
          >
            <SectionTitle
              title="Order Actions"
              description="Available actions for this order."
            />

            <Stack spacing={1.5}>
              {canConfirm && (
                <Button
                  fullWidth
                  variant="contained"
                  disabled={busy}
                  loading={busy}
                  startIcon={<CheckCircle2 size={17} />}
                  onClick={() => handleAction("confirm")}
                  sx={{
                    minHeight: 44,
                    borderRadius: "9px",
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  Confirm Order
                </Button>
              )}

              {canCancel && (
                <Button
                  fullWidth
                  variant="outlined"
                  color="error"
                  disabled={busy}
                  loading={busy}
                  startIcon={<XCircle size={17} />}
                  onClick={() => handleAction("cancel")}
                  sx={{
                    minHeight: 44,
                    borderRadius: "9px",
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  Cancel Order
                </Button>
              )}

              {canPickup && (
                <Button
                  fullWidth
                  variant="contained"
                  color="success"
                  startIcon={<ScanLine size={17} />}
                  onClick={() => handleAction("pickup")}
                  sx={{
                    minHeight: 44,
                    borderRadius: "9px",
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  Verify Customer Pickup
                </Button>
              )}

              {!canConfirm && !canCancel && !canPickup && (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: "10px",
                    bgcolor: "action.hover",
                    textAlign: "center",
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No actions are available for this order's current status.
                  </Typography>
                </Box>
              )}
            </Stack>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              border: 1,
              borderColor: "divider",
              borderRadius: "14px",
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  display: "grid",
                  placeItems: "center",
                  borderRadius: "10px",
                  bgcolor: "action.hover",
                  color: "primary.main",
                }}
              >
                <CreditCard size={18} />
              </Box>

              <Typography fontWeight={750}>Payment Summary</Typography>
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Order Total
              </Typography>

              <Typography variant="body2" fontWeight={800}>
                {formatPrice(order.total)}
              </Typography>
            </Stack>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", mt: 1 }}
            >
              Refer to the order information for payment method and other
              transaction details.
            </Typography>
          </Paper>
        </Stack>
      </Box>
    </Box>
  );
}
