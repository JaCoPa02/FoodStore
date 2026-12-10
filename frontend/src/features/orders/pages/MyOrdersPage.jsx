import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from "@mui/material";

import { ArrowUpDown, RefreshCw, Search, ShoppingBag } from "lucide-react";

import {
  getGuestOrders,
  getCustomerOrders,
  generatePickupCode,
  getGuestTrackingToken,
} from "../../../services/orderService";

import sanitizeError from "../../../utils/sanitizeError";

import { connectWebSocket, subscribe, isWebSocketConnected } from "../../../services/websocketService";

import { useAuth } from "../../auth/context/AuthContext";

import OrderCard from "../components/OrderCard";
import OrderPagination from "../components/OrderPagination";
import TrackOrderDialog from "../components/tracking/TrackOrderDialog";

const PAGE_SIZE = 10;

export default function MyOrdersPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trackDialogOpen, setTrackDialogOpen] = useState(false);

  const [codeDialog, setCodeDialog] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [generatedCode, setGeneratedCode] = useState(null);
  const [codeExpiresAt, setCodeExpiresAt] = useState(null);
  const [codeError, setCodeError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Pagination + sort state.
  const [currentPage, setCurrentPage] = useState(0);
  const [sortDirection, setSortDirection] = useState("desc");
  const [totalPages, setTotalPages] = useState(1);

  const wsConnectedRef = useRef(false);

  const loadOrders = useCallback(async () => {
    if (authLoading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      let result;
      let total = 1;

      if (user) {
        result = await getCustomerOrders({
          page: currentPage,
          size: PAGE_SIZE,
          sort: sortDirection,
        });
        // Backend returns { content, page, size, totalElements, totalPages, ... }.
        total = result.totalPages ?? 1;
        setOrders(Array.isArray(result.content) ? result.content : []);
      } else {
        const all = await getGuestOrders();
        const sorted = [...all].sort((a, b) => {
          const aTime = new Date(a.createdAt).getTime() || 0;
          const bTime = new Date(b.createdAt).getTime() || 0;
          return sortDirection === "desc" ? bTime - aTime : aTime - bTime;
        });
        total = Math.ceil(sorted.length / PAGE_SIZE) || 1;
        const start = currentPage * PAGE_SIZE;
        setOrders(sorted.slice(start, start + PAGE_SIZE));
      }

      setTotalPages(total);
    } catch (err) {
      setError(sanitizeError(err));
      setOrders([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading, currentPage, sortDirection]);

  // Reset to the first page whenever the sort direction changes.
  useEffect(() => {
    setCurrentPage(0);
  }, [sortDirection]);

  const handleGeneratePickupCode = (order) => {
    setSelectedOrder(order);
    setCodeError("");
    setGeneratedCode(null);
    setCodeExpiresAt(null);
    setCodeDialog(true);
  };

  const handleGenerateCode = async () => {
    if (!selectedOrder) return;

    setCodeError("");
    setGeneratedCode(null);
    setGeneratingCode(true);

    try {
      const trackingToken = user
        ? undefined
        : getGuestTrackingToken(selectedOrder.orderCode);

      const result = await generatePickupCode(
        selectedOrder.orderCode,
        trackingToken,
      );

      setGeneratedCode(result.pickupCode);
      setCodeExpiresAt(result.expiresAt);
    } catch (err) {
      setCodeError(sanitizeError(err));
    } finally {
      setGeneratingCode(false);
    }
  };

  // Update a single order's status in place when a WebSocket event arrives.
  const handleOrderStatusChanged = useCallback((event) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.orderCode === event.orderCode
          ? { ...order, status: event.orderStatus }
          : order
      )
    );
  }, []);

  useEffect(() => {
    if (!authLoading) {
      loadOrders();
    }
  }, [authLoading, loadOrders]);

  // WebSocket: subscribe to live order status updates for this customer/guest.
  useEffect(() => {
    if (authLoading || wsConnectedRef.current) {
      return;
    }

    connectWebSocket();
    wsConnectedRef.current = true;

    const unsubscribes = [];

    if (user) {
      // Authenticated customer: user-scoped destination, only their sessions receive it.
      unsubscribes.push(
        subscribe("/user/topic/order-updates", handleOrderStatusChanged)
      );
    } else {
      // Guest: subscribe to the per-order topic for each active order.
      orders.forEach((order) => {
        if (order.status !== "COMPLETED" && order.status !== "CANCELLED") {
          unsubscribes.push(
            subscribe(`/topic/orders/${order.orderCode}`, handleOrderStatusChanged)
          );
        }
      });
    }

    return () => {
      unsubscribes.forEach((unsub) => unsub());
      wsConnectedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, handleOrderStatusChanged]);

  // Re-subscribe to guest order topics when orders change.
  useEffect(() => {
    if (!user && orders.length > 0) {
      orders.forEach((order) => {
        if (order.status !== "COMPLETED" && order.status !== "CANCELLED") {
          subscribe(`/topic/orders/${order.orderCode}`, handleOrderStatusChanged);
        }
      });
    }
  }, [orders, user, handleOrderStatusChanged]);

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

  const handlePreviousPage = () => setCurrentPage((p) => Math.max(0, p - 1));

  const handleNextPage = () =>
    setCurrentPage((p) => Math.min(totalPages - 1, p + 1));

  const handleSortToggle = () =>
    setSortDirection((prev) => (prev === "desc" ? "asc" : "desc"));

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
            justifyContent: {
              xs: "flex-start",
              sm: "flex-end",
            },
            flexShrink: 0,
          }}
        >
          <Tooltip title="Refresh orders">
            <span>
              <IconButton
                onClick={loadOrders}
                disabled={loading || authLoading}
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

          <Tooltip title="Sort newest ↔ oldest">
            <span>
              <IconButton
                onClick={handleSortToggle}
                disabled={loading || authLoading}
                color="primary"
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <ArrowUpDown size={18} />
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
        <Box
          sx={{
            width: "100%",
            maxWidth: 1200,
            mx: "auto",
            minWidth: 0,
            pb: 1,
          }}
        >
          {(loading || authLoading) && (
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

          {!loading && !authLoading && error && (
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

          {!loading &&
            !authLoading &&
            !error &&
            displayedOrders.length === 0 && (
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

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  {activeTab === 0
                    ? "Your active orders will appear here after checkout."
                    : "Your completed and cancelled orders will appear here."}
                </Typography>
              </Paper>
            )}

          {!loading && !authLoading && !error && displayedOrders.length > 0 && (
            <>
              <Stack
                spacing={{ xs: 1.5, sm: 2 }}
                sx={{
                  width: "100%",
                  minWidth: 0,
                  pb: 1,
                }}
              >
                {displayedOrders.map((order) => (
                  <OrderCard
                    key={order.orderCode}
                    order={order}
                    onGeneratePickupCode={handleGeneratePickupCode}
                  />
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
        </Box>
      </Box>

      <TrackOrderDialog
        open={trackDialogOpen}
        onClose={() => setTrackDialogOpen(false)}
      />

      <Dialog
        open={codeDialog}
        onClose={() => setCodeDialog(false)}
        maxWidth="sm"
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Pickup Code
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Present this code to staff when collecting your order.
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          {codeError && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: "8px" }}>
              {codeError}
            </Alert>
          )}

          {generatedCode && (
            <Stack spacing={2} sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Your pickup code
              </Typography>

              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  p: 2,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "8px",
                  bgcolor: "background.paper",
                  fontFamily: "monospace",
                  fontSize: "1.5rem",
                  fontWeight: 800,
                  letterSpacing: "0.5em",
                  justifyContent: "center",
                }}
              >
                {generatedCode}
              </Box>

              {codeExpiresAt && <Typography variant="caption" color="text.secondary">
                Expires at{" "}
                <strong>{new Date(codeExpiresAt).toLocaleTimeString()}</strong>
                {"(15 minutes from generation)."}
              </Typography>}

              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ textAlign: "center" }}
              >
                Show this screen or tell the staff member your 6-digit code.
              </Typography>
            </Stack>
          )}

          {!generatedCode && !codeError && (
            <Stack spacing={2} sx={{ textAlign: "center" }}>
              <Typography variant="body2" color="text.secondary">
                Generate a 6-digit pickup code for order{" "}
                <strong>{selectedOrder?.orderCode}</strong>?
              </Typography>

              {generatingCode && (
                <Box sx={{ display: "flex", justifyContent: "center" }}>
                  <CircularProgress size={24} />
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2.5 }}>
          {generatedCode ? (
            <Button
              variant="contained"
              autoFocus
              onClick={() => setCodeDialog(false)}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              Done
            </Button>
          ) : (
            <>
              <Button
                color="inherit"
                onClick={() => setCodeDialog(false)}
                sx={{ textTransform: "none" }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={handleGenerateCode}
                disabled={generatingCode || !selectedOrder}
                sx={{ textTransform: "none", fontWeight: 700 }}
              >
                {generatingCode ? "Generating..." : "Generate Code"}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
