import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Clock3,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  Utensils,
  X,
} from "lucide-react";

import { getGuestOrders, trackOrder } from "../../../services/orderService";

const ORDER_STEPS = ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"];

const STATUS_LABELS = {
  PENDING: "Order Placed",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready for Pickup",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STATUS_COLORS = {
  PENDING: "warning",
  CONFIRMED: "info",
  PREPARING: "info",
  READY: "success",
  COMPLETED: "success",
  CANCELLED: "error",
};

const formatPrice = (value) =>
  new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const formatLabel = (value) => {
  if (!value) return "—";

  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

function StatusChip({ status }) {
  return (
    <Chip
      label={STATUS_LABELS[status] || formatLabel(status)}
      color={STATUS_COLORS[status] || "default"}
      size="small"
      sx={{
        fontWeight: 700,
        borderRadius: 1.5,
        maxWidth: "100%",
      }}
    />
  );
}

function OrderStatusProgress({ status }) {
  if (status === "CANCELLED") {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        This order has been cancelled.
      </Alert>
    );
  }

  const currentIndex = ORDER_STEPS.indexOf(status);

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 700 }}>
        Order Progress
      </Typography>

      <Stack
        direction="row"
        spacing={0.5}
        sx={{
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        {ORDER_STEPS.map((step, index) => {
          const completed = currentIndex >= index;
          const active = currentIndex === index;

          return (
            <Box
              key={step}
              sx={{
                flex: 1,
                minWidth: 0,
                textAlign: "center",
              }}
            >
              <Box
                sx={{
                  height: 7,
                  borderRadius: 5,
                  mb: 1,
                  bgcolor: completed
                    ? "success.main"
                    : "action.disabledBackground",
                }}
              />

              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  lineHeight: 1.3,
                  fontSize: { xs: 8, sm: 10, md: 11 },
                  fontWeight: active ? 800 : 500,
                  color: completed ? "text.primary" : "text.disabled",
                  overflowWrap: "anywhere",
                }}
              >
                {STATUS_LABELS[step]}
              </Typography>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}

function ProductImage({ item }) {
  return (
    <Box
      sx={{
        width: { xs: 48, sm: 56 },
        height: { xs: 48, sm: 56 },
        flexShrink: 0,
        borderRadius: 1.5,
        overflow: "hidden",
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {item.imageUrl ? (
        <Box
          component="img"
          src={item.imageUrl}
          alt={item.productName}
          sx={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "contain",
            objectPosition: "center",
          }}
        />
      ) : (
        <Package size={22} color="gray" />
      )}
    </Box>
  );
}

function BundleContents({ components = [] }) {
  if (!components.length) return null;

  return (
    <Box
      sx={{
        width: "100%",
        p: 1,
        borderRadius: 1,
        bgcolor: "action.hover",
        border: 1,
        borderColor: "divider",
      }}
    >
      <Stack
        direction="row"
        spacing={0.5}
        sx={{
          alignItems: "center",
          mb: 0.5,
        }}
      >
        <Package size={13} />

        <Typography
          variant="caption"
          sx={{
            fontWeight: 800,
            fontSize: "0.68rem",
            color: "text.secondary",
            letterSpacing: 0.4,
            textTransform: "uppercase",
          }}
        >
          Bundle includes
        </Typography>
      </Stack>

      <Stack spacing={0.5}>
        {components.map((component, index) => (
          <Stack
            key={`${component.productId}-${index}`}
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              minWidth: 0,
            }}
          >
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: "center",
                minWidth: 0,
                flex: 1,
              }}
            >
              <Box
                sx={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  bgcolor: "primary.main",
                  flexShrink: 0,
                }}
              />

              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  color: "text.primary",
                  lineHeight: 1.4,
                  overflowWrap: "anywhere",
                }}
              >
                {component.productName}
              </Typography>
            </Stack>

            <Chip
              label={`× ${component.quantityPerBundle}`}
              size="small"
              variant="outlined"
              color="primary"
              sx={{
                height: 21,
                flexShrink: 0,
                fontSize: "0.7rem",
                fontWeight: 800,
                "& .MuiChip-label": {
                  px: 0.75,
                },
              }}
            />
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

function OrderItemDetails({ item }) {
  const isBundle = item.components?.length > 0;

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: "center",
        minWidth: 0,
        width: "100%",
      }}
    >
      <ProductImage item={item} />

      <Stack
        spacing={isBundle ? 0.75 : 0}
        sx={{
          minWidth: 0,
          flex: 1,
          alignItems: isBundle ? "flex-start" : "center",
          justifyContent: "center",
          textAlign: isBundle ? "left" : "center",
        }}
      >
        <Typography
          variant="body2"
          sx={{
            width: "100%",
            fontWeight: 800,
            lineHeight: 1.4,
            color: "text.primary",
            overflowWrap: "anywhere",
            textAlign: "left",
          }}
        >
          {item.productName}
        </Typography>

        {isBundle && <BundleContents components={item.components} />}
      </Stack>
    </Stack>
  );
}

function OrderItemMobileCard({ item }) {
  return (
    <Box
      sx={{
        p: 1.5,
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
      }}
    >
      <OrderItemDetails item={item} />

      <Divider sx={{ my: 1.5 }} />

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 1,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mb: 0.5 }}
          >
            Quantity
          </Typography>

          <Chip
            label={item.quantity}
            size="small"
            sx={{
              height: 25,
              minWidth: 32,
              fontWeight: 800,
              bgcolor: "action.selected",
              color: "text.primary",
              borderRadius: 1.5,
            }}
          />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mb: 0.5 }}
          >
            Unit Price
          </Typography>

          <Typography
            variant="body2"
            sx={{
              fontSize: "0.78rem",
              color: "text.secondary",
              fontWeight: 600,
              overflowWrap: "anywhere",
            }}
          >
            {formatPrice(item.unitPrice)}
          </Typography>
        </Box>

        <Box sx={{ minWidth: 0, textAlign: "right" }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mb: 0.5 }}
          >
            Subtotal
          </Typography>

          <Typography
            variant="body2"
            sx={{
              fontSize: "0.8rem",
              fontWeight: 800,
              overflowWrap: "anywhere",
            }}
          >
            {formatPrice(item.lineTotal)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

function OrderItemsTable({ items = [] }) {
  return (
    <Stack
      spacing={1}
      sx={{
        width: "100%",
        minWidth: 0,
      }}
    >
      {items.map((item, index) => (
        <OrderItemMobileCard key={`${item.productId}-${index}`} item={item} />
      ))}

      {items.length === 0 && (
        <Stack
          spacing={1}
          sx={{
            alignItems: "center",
            py: 3,
            color: "text.secondary",
          }}
        >
          <ShoppingBag size={26} />
          <Typography variant="body2">No order items available.</Typography>
        </Stack>
      )}
    </Stack>
  );
}

function OrderMetadata({ order, itemCount }) {
  const metadata = [
    {
      label: "Order Type",
      value: (
        <>
          {formatLabel(order.orderType)}
          {order.orderType === "DINE_IN" && order.tableNumber
            ? ` · Table ${order.tableNumber}`
            : ""}
        </>
      ),
      icon:
        order.orderType === "DINE_IN" ? (
          <Utensils size={17} />
        ) : (
          <ShoppingBag size={17} />
        ),
    },
    {
      label: "Payment Method",
      value: formatLabel(order.paymentMethod),
      icon: <Package size={17} />,
    },
    {
      label: "Items",
      value: `${itemCount} item(s)`,
      icon: <ShoppingBag size={17} />,
    },
  ];

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          md: "repeat(3, minmax(0, 1fr))",
        },
        gap: { xs: 1.75, sm: 2, md: 3 },
        width: "100%",
      }}
    >
      {metadata.map((item) => (
        <Stack
          key={item.label}
          direction="row"
          spacing={1.25}
          sx={{
            alignItems: "center",
            minWidth: 0,
            justifySelf: { xs: "stretch", sm: "center" },
            width: { xs: "100%", sm: "auto" },
          }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: 1.5,
              bgcolor: "action.hover",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "text.secondary",
            }}
          >
            {item.icon}
          </Box>

          <Box
            sx={{
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
                lineHeight: 1.3,
                mb: 0.4,
              }}
            >
              {item.label}
            </Typography>

            <Typography
              variant="body2"
              sx={{
                lineHeight: 1.4,
                fontWeight: 700,
                overflowWrap: "anywhere",
              }}
            >
              {item.value}
            </Typography>
          </Box>
        </Stack>
      ))}
    </Box>
  );
}

function OrderCard({ order }) {
  const itemCount =
    order.items?.reduce(
      (total, item) => total + Number(item.quantity || 0),
      0,
    ) || 0;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 1,
        overflow: "hidden",
        width: "100%",
        minWidth: 0,
        flexShrink: 0,
      }}
    >
      <Box sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "stretch", sm: "center" },
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                flexWrap: "wrap",
                rowGap: 1,
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  overflowWrap: "anywhere",
                  fontWeight: 800,
                }}
              >
                {order.orderCode}
              </Typography>

              <StatusChip status={order.status} />
            </Stack>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: "flex",
                alignItems: "center",
                mt: 0.5,
              }}
            >
              <Clock3
                size={12}
                style={{
                  flexShrink: 0,
                  marginRight: 5,
                }}
              />
              {formatDate(order.createdAt)}
            </Typography>
          </Box>

          <Box
            sx={{
              textAlign: { xs: "left", sm: "right" },
              flexShrink: 0,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Order Total
            </Typography>

            <Typography
              variant="h6"
              sx={{
                lineHeight: 1.3,
                fontWeight: 700,
              }}
            >
              {formatPrice(order.total)}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: { xs: 1.5, sm: 2 } }} />

        <OrderMetadata order={order} itemCount={itemCount} />
      </Box>

      <Divider />

      <Box sx={{ p: { xs: 1.25, sm: 1.5, md: 2 } }}>
        <Typography
          variant="subtitle2"
          sx={{
            px: 1,
            pb: 1,
            fontWeight: 800,
          }}
        >
          Order Items
        </Typography>

        <OrderItemsTable items={order.items || []} />
      </Box>
    </Paper>
  );
}

function TrackOrderDialog({ open, onClose }) {
  const [orderCode, setOrderCode] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => {
    setOrderCode("");
    setTrackedOrder(null);
    setError("");
    onClose();
  };

  const handleTrackOrder = async (event) => {
    event.preventDefault();

    if (!orderCode.trim()) {
      setError("Please enter your order code.");
      return;
    }

    setLoading(true);
    setError("");
    setTrackedOrder(null);

    try {
      const result = await trackOrder(orderCode.trim());
      setTrackedOrder(result);
    } catch (err) {
      setError(err.message || "Unable to find this order.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1, sm: 2 },
            width: {
              xs: "calc(100% - 16px)",
              sm: "calc(100% - 32px)",
            },
            maxHeight: {
              xs: "calc(100% - 16px)",
              sm: "calc(100% - 64px)",
            },
            borderRadius: { xs: 2, sm: 2.5 },
          },
        },
      }}
    >
      <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
              minWidth: 0,
            }}
          >
            <Truck size={20} />

            <Typography
              variant="h6"
              sx={{
                fontWeight: 800,
                fontSize: { xs: "1.05rem", sm: "1.25rem" },
              }}
            >
              Track Your Order
            </Typography>
          </Stack>

          <IconButton onClick={handleClose} size="small">
            <X size={18} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          px: { xs: 2, sm: 3 },
          overflowY: "auto",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
        }}
      >
        <Box component="form" onSubmit={handleTrackOrder}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter the order code from your receipt to check its current status.
          </Typography>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <TextField
              fullWidth
              size="small"
              label="Order Code"
              placeholder="FS-XXXXXXXXXXXX"
              value={orderCode}
              onChange={(event) => setOrderCode(event.target.value)}
              disabled={loading}
            />

            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Search size={17} />
                )
              }
              sx={{
                minWidth: { xs: "100%", sm: 120 },
                flexShrink: 0,
              }}
            >
              Track
            </Button>
          </Stack>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        {trackedOrder && (
          <Paper
            variant="outlined"
            sx={{
              mt: 3,
              p: { xs: 1.5, sm: 2 },
              borderRadius: 2,
              minWidth: 0,
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                rowGap: 1,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  Order Code
                </Typography>

                <Typography
                  sx={{
                    fontWeight: 800,
                    overflowWrap: "anywhere",
                  }}
                >
                  {trackedOrder.orderCode}
                </Typography>
              </Box>

              <StatusChip status={trackedOrder.status} />
            </Stack>

            <Divider sx={{ my: 2 }} />

            <Stack spacing={1}>
              {[
                ["Order Date", formatDate(trackedOrder.createdAt)],
                ["Order Type", formatLabel(trackedOrder.orderType)],
                ["Payment", formatLabel(trackedOrder.paymentMethod)],
                ["Total", formatPrice(trackedOrder.total)],
              ].map(([label, value]) => (
                <Stack
                  key={label}
                  direction="row"
                  spacing={2}
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ flexShrink: 0 }}
                  >
                    {label}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: label === "Total" ? 800 : 600,
                      textAlign: "right",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {value}
                  </Typography>
                </Stack>
              ))}
            </Stack>

            <OrderStatusProgress status={trackedOrder.status} />

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 800 }}>
              Order Items
            </Typography>

            <OrderItemsTable items={trackedOrder.items || []} />
          </Paper>
        )}
      </DialogContent>

      <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5 }}>
        <Button onClick={handleClose} color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getGuestOrders();
      setOrders(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status !== "COMPLETED" && order.status !== "CANCELLED",
      ),
    [orders],
  );

  const historyOrders = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "COMPLETED" || order.status === "CANCELLED",
      ),
    [orders],
  );

  const displayedOrders = activeTab === 0 ? activeOrders : historyOrders;

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        px: { xs: 1.5, sm: 2.5, md: 3, lg: 4 },
        pt: { xs: 1.5, sm: 2.5, md: 3 },
        pb: { xs: 1.5, sm: 2.5, md: 3 },
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Fixed Page Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 1.5, sm: 2 }}
        sx={{
          width: "100%",
          maxWidth: 1200,
          mx: "auto",
          justifyContent: "space-between",
          alignItems: { xs: "stretch", sm: "center" },
          mb: { xs: 1.5, sm: 2.5 },
          flexShrink: 0,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 900,
              fontSize: { xs: "1.25rem", sm: "1.5rem" },
            }}
          >
            My Orders
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mt: 0.5,
              fontSize: { xs: "0.8rem", sm: "0.875rem" },
            }}
          >
            View your orders and check their current status.
          </Typography>
        </Box>

        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            justifyContent: { xs: "flex-start", sm: "flex-end" },
            flexShrink: 0,
          }}
        >
          <Tooltip title="Refresh orders">
            <span>
              <IconButton
                onClick={loadOrders}
                disabled={loading}
                color="primary"
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <RefreshCw size={18} />
              </IconButton>
            </span>
          </Tooltip>

          <Button
            variant="contained"
            startIcon={<Search size={17} />}
            onClick={() => setTrackDialogOpen(true)}
            sx={{
              flexGrow: { xs: 1, sm: 0 },
              whiteSpace: "nowrap",
            }}
          >
            Track Order
          </Button>
        </Stack>
      </Stack>

      {/* Fixed Transparent Order Tabs */}
      <Box
        sx={{
          width: "100%",
          maxWidth: 1200,
          mx: "auto",
          mb: { xs: 1.5, sm: 2 },
          borderBottom: 1,
          borderColor: "divider",
          flexShrink: 0,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_, value) => setActiveTab(value)}
          variant="fullWidth"
          sx={{
            minHeight: { xs: 44, sm: 48 },
            bgcolor: "transparent",
            "& .MuiTabs-indicator": {
              height: 3,
              borderRadius: "3px 3px 0 0",
            },
            "& .MuiTab-root": {
              minHeight: { xs: 44, sm: 48 },
              minWidth: 0,
              px: { xs: 0.5, sm: 2 },
              bgcolor: "transparent",
              fontWeight: 700,
              textTransform: "none",
              fontSize: { xs: "0.72rem", sm: "0.875rem" },
              whiteSpace: "nowrap",
            },
          }}
        >
          <Tab label={`Active Orders (${activeOrders.length})`} />
          <Tab label={`Order History (${historyOrders.length})`} />
        </Tabs>
      </Box>

      {/* Full-width scrollable area */}
      <Box
        sx={{
          flex: "1 1 0%",
          minHeight: 0,
          minWidth: 0,
          height: 0,
          width: "100%",
          overflowY: "auto",
          overflowX: "hidden",
          overscrollBehaviorY: "contain",
          WebkitOverflowScrolling: "touch",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          "&::-webkit-scrollbar": {
            display: "none",
            width: 0,
            height: 0,
          },
        }}
      >
        {/* Keep order content centered */}
        <Box
          sx={{
            width: "100%",
            maxWidth: 1200,
            mx: "auto",
            minWidth: 0,
            pb: 1,
          }}
        >
          {loading && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                minHeight: 180,
                py: 4,
              }}
            >
              <CircularProgress />
            </Box>
          )}

          {!loading && error && (
            <Alert
              severity="error"
              action={
                <Button color="inherit" size="small" onClick={loadOrders}>
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {!loading && !error && displayedOrders.length === 0 && (
            <Paper
              variant="outlined"
              sx={{
                borderRadius: 2,
                py: { xs: 5, sm: 7 },
                px: 2,
                textAlign: "center",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  mb: 2,
                  color: "text.secondary",
                }}
              >
                <ShoppingBag size={42} />
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {activeTab === 0 ? "No Active Orders" : "No Order History"}
              </Typography>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {activeTab === 0
                  ? "Your active orders will appear here after checkout."
                  : "Your completed and cancelled orders will appear here."}
              </Typography>
            </Paper>
          )}

          {!loading && !error && displayedOrders.length > 0 && (
            <Stack
              spacing={{ xs: 1.5, sm: 2 }}
              sx={{
                width: "100%",
                minWidth: 0,
                pb: 1,
              }}
            >
              {displayedOrders.map((order) => (
                <OrderCard key={order.orderCode} order={order} />
              ))}
            </Stack>
          )}
        </Box>
      </Box>

      <TrackOrderDialog
        open={trackDialogOpen}
        onClose={() => setTrackDialogOpen(false)}
      />
    </Box>
  );
}
