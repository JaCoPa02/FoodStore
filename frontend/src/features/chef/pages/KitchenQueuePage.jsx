import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  CardContent,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Typography,
  Tooltip,
} from "@mui/material";

import { ArrowUpDown, ClipboardList, RefreshCw, ChefHat, ArrowRight, CheckCircle } from "lucide-react";

import OrderItemsAccordion from "../../../features/orders/components/order-items/OrderItemsAccordion";
import StatusChip from "../../../features/orders/components/StatusChip";
import OrderPagination from "../../../features/orders/components/OrderPagination";

import { useAuth } from "../../../features/auth/context/AuthContext";

import {
  getKitchenQueue,
  getKitchenOrder,
  startPreparation,
  markReady,
} from "../../../services/chefService";

import sanitizeError from "../../../utils/sanitizeError";

import { connectWebSocket, subscribe } from "../../../services/websocketService";

import {
  formatPrice,
  formatDate,
} from "../../../features/orders/utils/orderFormatters";

const PAGE_SIZE = 10;

export default function KitchenQueuePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState({});
  const wsConnectedRef = useRef(false);
  const queueRef = useRef(queue);

  // Pagination + sort state. Kitchen queue defaults to oldest first ("asc").
  const [currentPage, setCurrentPage] = useState(0);
  const [sortDirection, setSortDirection] = useState("asc");
  const [totalPages, setTotalPages] = useState(1);

  // Reset to the first page whenever the sort direction changes so a page
  // with no results under the new sort never renders an empty list.
  useEffect(() => {
    setCurrentPage(0);
  }, [sortDirection]);

  queueRef.current = queue;

  const chefEmail = user?.email || "";

  const loadQueue = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);

    setError("");

    try {
      const data = await getKitchenQueue({
        page: currentPage,
        size: PAGE_SIZE,
        sort: sortDirection,
      });

      // Backend returns { content, page, size, totalElements, totalPages, ... }.
      const orders = Array.isArray(data) ? data : data.content ?? [];
      setQueue(orders);
      setTotalPages(data.totalPages ?? 1);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, sortDirection]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  // WebSocket: subscribe to chef order confirmations so confirmed orders
  // appear in the queue without refreshing.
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

      // For brand-new confirmed orders, fetch the full details so the card
      // shows customer name, contact, total, items, etc. — not just the order code.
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

  const isBusy = (id) => Boolean(busy[id]);

  const handleAction = async (orderId, action) => {
    setError("");

    setBusy((prev) => ({
      ...prev,
      [orderId]: true,
    }));

    try {
      if (action === "start") {
        await startPreparation(orderId, chefEmail);
      } else if (action === "ready") {
        await markReady(orderId, chefEmail);
      }

      await loadQueue();
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy((prev) => ({
        ...prev,
        [orderId]: false,
      }));
    }
  };

  const confirmedCount = queue.filter(
    (order) => order.status === "CONFIRMED",
  ).length;

  const preparingCount = queue.filter(
    (order) => order.status === "PREPARING",
  ).length;

  const readyCount = queue.filter((order) => order.status === "READY").length;

  const handlePreviousPage = () => setCurrentPage((p) => Math.max(0, p - 1));

  const handleNextPage = () =>
    setCurrentPage((p) => Math.min(totalPages - 1, p + 1));

  const handleSortToggle = () =>
    setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));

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
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
            }}
          >
            Kitchen Queue
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage confirmed orders and track food preparation.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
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
            Refresh Queue
          </Button>

          <Tooltip title="Sort oldest ↔ newest">
            <span>
              <IconButton
                onClick={handleSortToggle}
                color="primary"
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "9px",
                }}
              >
                <ArrowUpDown size={18} />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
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

      {/* Queue summary */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1.5,
          mb: 3,
        }}
      >
        {[
          { label: "Total Orders", value: queue.length },
          { label: "Confirmed", value: confirmedCount },
          { label: "Preparing", value: preparingCount },
          { label: "Ready", value: readyCount },
        ].map((item) => (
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
            <Typography variant="body2" color="text.secondary">
              {item.label}
            </Typography>

            <Typography variant="h5" sx={{ mt: 0.5, fontWeight: 800 }}>
              {loading ? "—" : item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Queue list */}
      <Stack
        direction="row"
        sx={{
          mb: 1.5,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 800,
            }}
          >
            Active Orders
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {sortDirection === "asc"
              ? "Oldest orders are displayed first."
              : "Newest orders are displayed first."}
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary">
          {queue.length} {queue.length === 1 ? "order" : "orders"}
        </Typography>
      </Stack>

      {loading ? (
        <Paper
          elevation={0}
          sx={{
            minHeight: 250,
            display: "grid",
            placeItems: "center",
            border: 1,
            borderColor: "divider",
            borderRadius: "12px",
          }}
        >
          <CircularProgress />
        </Paper>
      ) : queue.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 3, sm: 5 },
            textAlign: "center",
            border: 1,
            borderColor: "divider",
            borderStyle: "dashed",
            borderRadius: "12px",
          }}
        >
          <Box
            sx={{
              width: 58,
              height: 58,
              display: "grid",
              placeItems: "center",
              mx: "auto",
              mb: 2,
              borderRadius: "14px",
              bgcolor: "action.hover",
              color: "success.main",
            }}
          >
            <ClipboardList size={27} />
          </Box>

          <Typography
            variant="h6"
            sx={{
              fontWeight: 800,
            }}
          >
            No orders in the queue
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5, maxWidth: 380, mx: "auto" }}
          >
            You're all caught up. Confirmed orders will appear here when they're
            ready for kitchen preparation.
          </Typography>
        </Paper>
      ) : (
        <>
          <Stack spacing={2}>
            {queue.map((order) => (
              <Paper
                key={order.id}
                elevation={0}
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "12px",
                  overflow: "hidden",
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
                      mb: 2,
                      alignItems: { xs: "flex-start", sm: "center" },
                      justifyContent: "space-between",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ mb: 0.5, alignItems: "center" }}
                      >
                        <Typography
                          variant="subtitle1"
                          sx={{ overflowWrap: "anywhere", fontWeight: 800 }}
                        >
                          {order.orderCode}
                        </Typography>

                        <StatusChip status={order.status} />
                      </Stack>

                      <Typography variant="caption" color="text.secondary">
                        Placed {formatDate(order.createdAt)}
                      </Typography>
                    </Box>

                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 800,
                      }}
                    >
                      {formatPrice(order.total)}
                    </Typography>
                  </Stack>

                  {/* Customer information */}
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "1fr 1fr",
                      },
                      gap: 1.5,
                      p: 1.5,
                      mb: 2,
                      borderRadius: "9px",
                      bgcolor: "action.hover",
                    }}
                  >
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Customer
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                        }}
                      >
                        {order.customerName || "Customer"}
                      </Typography>
                    </Box>

                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Contact Number
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                        }}
                      >
                        {order.contactNumber || "Not provided"}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Items */}
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ mb: 1, alignItems: "center" }}
                  >
                    <ChefHat size={17} />
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 800,
                      }}
                    >
                      Order Items
                    </Typography>
                  </Stack>

                  <OrderItemsAccordion items={order.items || []} />

                  {/* Actions */}
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    sx={{
                      mt: 2.5,
                      alignItems: { xs: "stretch", sm: "center" },
                    }}
                  >
                    {order.status === "CONFIRMED" && (
                      <Button
                        fullWidth
                        variant="contained"
                        disabled={isBusy(order.id)}
                        onClick={() => handleAction(order.id, "start")}
                        startIcon={
                          isBusy(order.id) ? (
                            <CircularProgress size={15} color="inherit" />
                          ) : (
                            <ChefHat size={17} />
                          )
                        }
                        sx={{
                          borderRadius: "9px",
                          textTransform: "none",
                          fontWeight: 700,
                        }}
                      >
                        Start Preparation
                      </Button>
                    )}

                    {order.status === "PREPARING" && (
                      <>
                        {order.preparedByChef === chefEmail ? (
                          <Button
                            fullWidth
                            variant="contained"
                            disabled={isBusy(order.id)}
                            onClick={() => handleAction(order.id, "ready")}
                            startIcon={
                              isBusy(order.id) ? (
                                <CircularProgress size={15} color="inherit" />
                              ) : (
                                <CheckCircle size={17} />
                              )
                            }
                            sx={{
                              borderRadius: "9px",
                              textTransform: "none",
                              fontWeight: 700,
                            }}
                          >
                            Mark Ready
                          </Button>
                        ) : (
                          <Button
                            fullWidth
                            variant="outlined"
                            disabled
                            color="inherit"
                            startIcon={<ChefHat size={17} />}
                            sx={{
                              borderRadius: "9px",
                              textTransform: "none",
                              fontWeight: 600,
                              opacity: 0.6,
                            }}
                          >
                            Preparing by {order.preparedByChef}
                          </Button>
                        )}
                        <Button
                          fullWidth
                          variant="outlined"
                          endIcon={<ArrowRight size={16} />}
                          onClick={() => navigate(`/chef/orders/${order.id}`)}
                          sx={{
                            borderRadius: "9px",
                            textTransform: "none",
                            fontWeight: 600,
                          }}
                        >
                          View Details
                        </Button>
                      </>
                    )}

                    {order.status !== "CONFIRMED" && order.status !== "PREPARING" && (
                      <Button
                        fullWidth
                        variant="outlined"
                        endIcon={<ArrowRight size={16} />}
                        onClick={() => navigate(`/chef/orders/${order.id}`)}
                        sx={{
                          borderRadius: "9px",
                          textTransform: "none",
                          fontWeight: 600,
                        }}
                      >
                        View Details
                      </Button>
                    )}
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
    </Box>
  );
}
