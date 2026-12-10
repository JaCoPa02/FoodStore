import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import { ArrowUpDown, Search, RefreshCw, Eye, CheckCircle2, XCircle, ClipboardCheck, ShoppingBag, CalendarDays, Phone } from "lucide-react";

import { useAuth } from "../../../features/auth/context/AuthContext";

import {
  getStaffOrders,
  getStaffOrder,
  confirmOrder,
  cancelOrder,
} from "../../../services/staffService";

import sanitizeError from "../../../utils/sanitizeError";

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

import OrderPagination from "../../../features/orders/components/OrderPagination";

const STATUS_OPTIONS = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PREPARING", label: "Preparing" },
  { value: "READY", label: "Ready" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const PAGE_SIZE = 10;

export default function StaffOrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [cancelOrderData, setCancelOrderData] = useState(null);

  // Pagination + sort state.
  const [currentPage, setCurrentPage] = useState(0);
  const [sortDirection, setSortDirection] = useState("desc");
  const [totalPages, setTotalPages] = useState(1);

  // Reset to the first page whenever the sort direction changes so a page
  // with no results under the new sort never renders an empty list.
  useEffect(() => {
    setCurrentPage(0);
  }, [sortDirection]);

  const loadOrders = useCallback(async (showLoader = false) => {
    if (showLoader) {
      setRefreshing(true);
    }

    setError("");

    try {
      const data = await getStaffOrders({
        page: currentPage,
        size: PAGE_SIZE,
        sort: sortDirection,
      });

      // Backend returns { content, page, size, totalElements, totalPages, ... }.
      const content = Array.isArray(data) ? data : data.content ?? [];
      setOrders(content);
      setTotalPages(data.totalPages ?? 1);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, sortDirection]);

  // Initial order list load.
  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Refetch the complete order whenever a Staff order event arrives.
  // This handles new orders and updates from Staff or Chef actions.
  useEffect(() => {
    connectWebSocket();

    const unsubscribe = subscribe("/topic/staff/orders", async (event) => {
      const orderId = Number(event?.id);

      // If the event does not contain a usable ID, reload the list.
      if (!orderId) {
        await loadOrders(false);
        return;
      }

      try {
        const fullOrder = await getStaffOrder(orderId);

        if (!fullOrder) {
          await loadOrders(false);
          return;
        }

        setOrders((previousOrders) => {
          const existingIndex = previousOrders.findIndex(
            (order) =>
              Number(order.id) === orderId ||
              order.orderCode === fullOrder.orderCode,
          );

          // Add newly received orders to the top of the list.
          if (existingIndex === -1) {
            return [fullOrder, ...previousOrders];
          }

          // Replace the old order with the complete latest response.
          return previousOrders.map((order, index) =>
            index === existingIndex ? fullOrder : order,
          );
        });
      } catch (err) {
        console.error("Unable to fetch updated staff order:", err);

        // Fallback in case the individual order request fails.
        await loadOrders(false);
      }
    });

    return unsubscribe;
  }, [loadOrders]);

  const isBusy = (orderId) => Boolean(busy[orderId]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;

      const matchesSearch =
        !query ||
        order.orderCode?.toLowerCase().includes(query) ||
        order.customerName?.toLowerCase().includes(query) ||
        order.contactNumber?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const summary = useMemo(
    () => ({
      total: orders.length,
      pending: orders.filter((order) => order.status === "PENDING").length,
      preparing: orders.filter((order) => order.status === "PREPARING").length,
      ready: orders.filter((order) => order.status === "READY").length,
    }),
    [orders],
  );

  const handleAction = async (order, action) => {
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
    setBusy((previous) => ({ ...previous, [order.id]: true }));

    const staffEmail = user?.email || "";

    try {
      if (action === "confirm") {
        await confirmOrder(order.id, staffEmail);
      }

      if (action === "cancel") {
        await cancelOrder(order.id, staffEmail, "Cancelled by staff.");
      }

      // Get the latest complete list after a manual action.
      await loadOrders(false);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy((previous) => ({ ...previous, [order.id]: false }));
      setCancelOrderData(null);
    }
  };

  const getAvailableActions = (order) => {
    if (order.status === "PENDING") {
      return (
        <>
          <Button
            size="small"
            variant="contained"
            startIcon={<CheckCircle2 size={16} />}
            disabled={isBusy(order.id)}
            onClick={() => handleAction(order, "confirm")}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Confirm
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="error"
            startIcon={<XCircle size={16} />}
            disabled={isBusy(order.id)}
            onClick={() => setCancelOrderData(order)}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Cancel
          </Button>
        </>
      );
    }

    if (order.status === "CONFIRMED") {
      return (
        <Button
          size="small"
          variant="outlined"
          color="error"
          startIcon={<XCircle size={16} />}
          disabled={isBusy(order.id)}
          onClick={() => setCancelOrderData(order)}
          sx={{
            borderRadius: "8px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Cancel
        </Button>
      );
    }

    if (order.status === "READY") {
      return (
        <Button
          size="small"
          variant="contained"
          startIcon={<ClipboardCheck size={16} />}
          disabled={isBusy(order.id)}
          onClick={() => handleAction(order, "pickup")}
          sx={{
            borderRadius: "8px",
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Verify Pickup
        </Button>
      );
    }

    return null;
  };

  const handlePreviousPage = () => setCurrentPage((p) => Math.max(0, p - 1));

  const handleNextPage = () =>
    setCurrentPage((p) => Math.min(totalPages - 1, p + 1));

  const handleSortToggle = () =>
    setSortDirection((prev) => (prev === "desc" ? "asc" : "desc"));

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: 300,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ py: 3, minHeight: 0 }}>
      {/* Page heading */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            All Orders
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage customer orders and monitor their progress.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Button
            variant="outlined"
            startIcon={
              refreshing ? (
                <CircularProgress size={16} />
              ) : (
                <RefreshCw size={16} />
              )
            }
            disabled={refreshing}
            onClick={() => loadOrders(true)}
            sx={{
              alignSelf: { xs: "flex-start", sm: "center" },
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Refresh
          </Button>

          <Tooltip title="Sort newest ↔ oldest">
            <span>
              <IconButton
                onClick={handleSortToggle}
                color="primary"
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "8px",
                }}
              >
                <ArrowUpDown size={18} />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: "8px" }}>
          {error}
        </Alert>
      )}

      {/* Order summary */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {[
          {
            label: "Total Orders",
            value: summary.total,
            icon: ShoppingBag,
          },
          {
            label: "Pending",
            value: summary.pending,
            icon: CalendarDays,
          },
          {
            label: "Preparing",
            value: summary.preparing,
            icon: ClipboardCheck,
          },
          {
            label: "Ready for Pickup",
            value: summary.ready,
            icon: CheckCircle2,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <Paper
              key={item.label}
              elevation={0}
              sx={{
                p: 2,
                border: 1,
                borderColor: "divider",
                borderRadius: "10px",
              }}
            >
              <Stack
                direction="row"
                sx={{
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1.5,
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {item.label}
                </Typography>

                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "8px",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "action.hover",
                  }}
                >
                  <Icon size={18} />
                </Box>
              </Stack>

              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {item.value}
              </Typography>
            </Paper>
          );
        })}
      </Box>

      {/* Search and filters */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          border: 1,
          borderColor: "divider",
          borderRadius: "10px",
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "minmax(0, 1fr) 220px",
            },
            gap: 2,
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search order code, customer, or contact..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            select
            fullWidth
            size="small"
            label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Paper>

      {/* Orders list heading */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          Orders
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {filteredOrders.length}{" "}
          {filteredOrders.length === 1 ? "order" : "orders"}
        </Typography>
      </Stack>

      {/* Orders */}
      {filteredOrders.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: 5,
            border: 1,
            borderColor: "divider",
            borderRadius: "10px",
            textAlign: "center",
          }}
        >
          <Box sx={{ mb: 1.5, color: "text.secondary" }}>
            <ShoppingBag size={34} />
          </Box>

          <Typography sx={{ fontWeight: 700 }}>No orders found</Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {orders.length === 0
              ? "There are currently no orders available."
              : "Try changing your search or status filter."}
          </Typography>
        </Paper>
      ) : (
        <>
          <Stack spacing={2}>
            {filteredOrders.map((order) => (
              <Paper
                key={order.id}
                elevation={0}
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "10px",
                  overflow: "hidden",
                  transition: "border-color 150ms ease",
                  "&:hover": {
                    borderColor: "text.secondary",
                  },
                }}
              >
                <CardContent
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    "&:last-child": { pb: 2.5 },
                  }}
                >
                  {/* Order header */}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    sx={{
                      alignItems: { xs: "flex-start", sm: "center" },
                      justifyContent: "space-between",
                      mb: 2,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="subtitle1"
                        sx={{ overflowWrap: "anywhere", fontWeight: 800 }}
                      >
                        {order.orderCode}
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: "center", mt: 0.5 }}
                      >
                        <CalendarDays size={14} />

                        <Typography variant="caption" color="text.secondary">
                          {formatDate(order.createdAt)}
                        </Typography>
                      </Stack>
                    </Box>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: "center",
                        flexWrap: "wrap",
                      }}
                    >
                      <Chip
                        label={STATUS_LABELS[order.status] || order.status}
                        color={STATUS_COLORS[order.status] || "default"}
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />

                      <Typography
                        variant="h6"
                        sx={{ whiteSpace: "nowrap", fontWeight: 800 }}
                      >
                        {formatPrice(order.total)}
                      </Typography>
                    </Stack>
                  </Stack>

                  {/* Customer information */}
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, minmax(0, 1fr))",
                        md: "repeat(3, minmax(0, 1fr))",
                      },
                      gap: 2,
                      p: 2,
                      mb: 2,
                      borderRadius: "8px",
                      bgcolor: "action.hover",
                      placeItems: "center",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary">
                        Customer
                      </Typography>

                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {order.customerName || "Customer"}
                      </Typography>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary">
                        Contact Number
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: "center" }}
                      >
                        <Phone size={14} />

                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {order.contactNumber || "Not provided"}
                        </Typography>
                      </Stack>
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary">
                        Order Type
                      </Typography>

                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {order.orderType === "DINE_IN" ? "Dine-in" : "Takeout"}
                        {order.orderType === "DINE_IN" && order.tableNumber
                          ? ` · Table ${order.tableNumber}`
                          : ""}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Actions */}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    sx={{
                      alignItems: { xs: "stretch", sm: "center" },
                      justifyContent: "space-between",
                    }}
                  >
                    <Button
                      size="small"
                      variant="text"
                      startIcon={<Eye size={16} />}
                      disabled={isBusy(order.id)}
                      onClick={() => navigate(`/staff/orders/${order.id}`)}
                      sx={{
                        alignSelf: { xs: "flex-start", sm: "center" },
                        borderRadius: "8px",
                        textTransform: "none",
                        fontWeight: 600,
                      }}
                    >
                      View Details
                    </Button>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        flexWrap: "wrap",
                        justifyContent: { xs: "flex-start", sm: "flex-end" },
                      }}
                    >
                      {getAvailableActions(order)}
                    </Stack>
                  </Stack>
                </CardContent>
              </Paper>
            ))}
          </Stack>

          <OrderPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPrevious={handlePreviousPage}
            onNext={handleNextPage}
          />
        </>
      )}

      {/* Cancel confirmation */}
      <Dialog
        open={Boolean(cancelOrderData)}
        onClose={() => setCancelOrderData(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Cancel this order?</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Are you sure you want to cancel order{" "}
            <strong>{cancelOrderData?.orderCode}</strong>? This action will
            update the order status to cancelled.
          </DialogContentText>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setCancelOrderData(null)}
            color="inherit"
            sx={{ textTransform: "none" }}
          >
            Keep Order
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={cancelOrderData ? isBusy(cancelOrderData.id) : false}
            onClick={() => handleAction(cancelOrderData, "cancel")}
            sx={{ borderRadius: "8px", textTransform: "none" }}
          >
            Confirm Cancellation
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
