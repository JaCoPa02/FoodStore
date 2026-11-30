import { useMemo, useState } from "react";

import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Link as RouterLink } from "react-router";

import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  PackageCheck,
  Search,
  ShoppingBag,
  XCircle,
} from "lucide-react";

// TEMPORARY MOCK ORDERS
// Replace this data with orders retrieved from your Spring Boot API.
const mockOrders = [
  {
    id: "ORD-2026-00125",
    date: "Nov 30, 2026",
    time: "11:15 AM",
    status: "READY",
    orderType: "Take Out",
    paymentMethod: "GCash",
    paymentStatus: "Paid",
    total: 358,
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=80",
    items: [
      { name: "Chicken Meal", quantity: 2, price: 129 },
      { name: "Iced Tea", quantity: 2, price: 50 },
    ],
  },
  {
    id: "ORD-2026-00124",
    date: "Nov 30, 2026",
    time: "10:42 AM",
    status: "PREPARING",
    orderType: "Dine In",
    paymentMethod: "GCash",
    paymentStatus: "Paid",
    total: 427,
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=80",
    items: [
      { name: "Classic Burger", quantity: 2, price: 149 },
      { name: "Iced Tea", quantity: 1, price: 59 },
      { name: "Fries", quantity: 1, price: 70 },
    ],
  },
  {
    id: "ORD-2026-00123",
    date: "Nov 29, 2026",
    time: "2:30 PM",
    status: "COMPLETED",
    orderType: "Take Out",
    paymentMethod: "Cash",
    paymentStatus: "Paid",
    total: 378,
    image:
      "https://images.unsplash.com/photo- pizza-157?auto=format&fit=crop&w=500&q=80",
    items: [
      { name: "Cheesy Pizza", quantity: 1, price: 249 },
      { name: "Iced Coffee", quantity: 1, price: 129 },
    ],
  },
  {
    id: "ORD-2026-00122",
    date: "Nov 28, 2026",
    time: "1:05 PM",
    status: "CANCELLED",
    orderType: "Take Out",
    paymentMethod: "Cash",
    paymentStatus: "Cancelled",
    total: 149,
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80",
    items: [{ name: "Classic Burger", quantity: 1, price: 149 }],
  },
];

const orderSteps = [
  { label: "Placed", status: "PLACED" },
  { label: "Confirmed", status: "CONFIRMED" },
  { label: "Preparing", status: "PREPARING" },
  { label: "Ready", status: "READY" },
];

const statusLabels = {
  PLACED: "Order Placed",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready for Pickup",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const formatPrice = (price) =>
  `₱${Number(price).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function OrderStatus({ status }) {
  let color = "primary";
  let icon = <Clock3 size={15} />;

  if (status === "READY") {
    color = "success";
    icon = <PackageCheck size={15} />;
  } else if (status === "COMPLETED") {
    color = "success";
    icon = <CheckCircle2 size={15} />;
  } else if (status === "CANCELLED") {
    color = "error";
    icon = <XCircle size={15} />;
  }

  return (
    <Chip
      icon={icon}
      label={statusLabels[status] || status}
      color={color}
      size="small"
      sx={{
        fontWeight: 700,
        borderRadius: 2,
        flexShrink: 0,
      }}
    />
  );
}

function OrderProgress({ status }) {
  if (status === "CANCELLED") {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          p: 1.5,
          borderRadius: 2,
          bgcolor: "error.main",
          color: "error.contrastText",
        }}
      >
        <XCircle size={18} />
        <Typography variant="body2" fontWeight={700}>
          This order was cancelled.
        </Typography>
      </Box>
    );
  }

  const currentIndex =
    status === "COMPLETED"
      ? 3
      : orderSteps.findIndex((step) => step.status === status);

  return (
    <Box sx={{ mt: 2 }}>
      <Stack direction="row" sx={{ width: "100%", alignItems:"center", }}>
        {orderSteps.map((step, index) => {
          const isDone = index <= currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <Box
              key={step.status}
              sx={{
                display: "flex",
                alignItems: "center",
                flex: index === orderSteps.length - 1 ? "0 0 auto" : "1 1 0",
                minWidth: 0,
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  minWidth: { xs: 25, sm: 32 },
                }}
              >
                <Box
                  sx={{
                    width: { xs: 25, sm: 30 },
                    height: { xs: 25, sm: 30 },
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: isDone
                      ? "primary.main"
                      : "action.disabledBackground",
                    color: isDone ? "primary.contrastText" : "text.disabled",
                    border: isCurrent ? "2px solid" : "2px solid transparent",
                    borderColor: isCurrent ? "primary.main" : "transparent",
                  }}
                >
                  {isDone ? (
                    <Check size={15} />
                  ) : (
                    <Typography fontSize={11} fontWeight={700}>
                      {index + 1}
                    </Typography>
                  )}
                </Box>

                <Typography
                  sx={{
                    mt: 0.75,
                    fontSize: { xs: 9, sm: 11 },
                    textAlign: "center",
                    color: isDone ? "text.primary" : "text.secondary",
                    fontWeight: isCurrent ? 800 : 500,
                    width: { xs: 48, sm: 70 },
                    lineHeight: 1.3,
                  }}
                >
                  {step.label}
                </Typography>
              </Box>

              {index < orderSteps.length - 1 && (
                <Box
                  sx={{
                    height: 3,
                    flex: 1,
                    minWidth: 4,
                    mx: { xs: 0.25, sm: 0.75 },
                    mt: -2.5,
                    borderRadius: 2,
                    bgcolor:
                      index < currentIndex
                        ? "primary.main"
                        : "action.disabledBackground",
                  }}
                />
              )}
            </Box>
          );
        })}
      </Stack>

      {status === "READY" && (
        <Box
          sx={{
            mt: 1.5,
            p: 1.5,
            borderRadius: 2,
            bgcolor: "success.main",
            color: "success.contrastText",
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <PackageCheck size={18} />
          <Typography variant="body2" fontWeight={700}>
            Your order is ready. Please collect it.
          </Typography>
        </Box>
      )}

      {status === "COMPLETED" && (
        <Box
          sx={{
            mt: 1.5,
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: "success.main",
          }}
        >
          <CheckCircle2 size={17} />
          <Typography variant="body2" fontWeight={700}>
            Order completed
          </Typography>
        </Box>
      )}
    </Box>
  );
}

function OrderCard({ order }) {
  const itemCount = order.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  return (
    <Paper
      elevation={0}
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 3,
        overflow: "hidden",
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ p: { xs: 1.5, sm: 2.5 } }}>
        {/* ORDER IMAGE AND SUMMARY */}
        <Stack
          direction="row"
          spacing={{ xs: 1.5, sm: 2.5 }}
          sx={{
            alignItems: "flex-start",
          }}
        >
          <Box
            component="img"
            src={order.image}
            alt={order.items.map((item) => item.name).join(", ")}
            sx={{
              width: { xs: 84, sm: 120 },
              height: { xs: 84, sm: 120 },
              borderRadius: 2.5,
              objectFit: "cover",
              bgcolor: "action.hover",
              flexShrink: 0,
            }}
          />

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              sx={{
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
              }}
              gap={1}
            >
              <Typography
                fontWeight={800}
                sx={{
                  fontSize: { xs: 14, sm: 17 },
                  overflowWrap: "anywhere",
                }}
              >
                {order.id}
              </Typography>

              <OrderStatus status={order.status} />
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {order.date} · {order.time}
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.75 }}
            >
              {itemCount} item{itemCount !== 1 ? "s" : ""}
            </Typography>

            <Typography
              variant="h6"
              fontWeight={800}
              color="primary.main"
              sx={{ mt: 1 }}
            >
              {formatPrice(order.total)}
            </Typography>
          </Box>
        </Stack>

        <Divider sx={{ my: 2 }} />

        {/* ORDER ITEMS */}
        <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1.25 }}>
          Order Items
        </Typography>

        <Stack spacing={1}>
          {order.items.map((item) => (
            <Stack
              key={item.name}
              direction="row"
              sx={{
                alignItems:"center",
                justifyContent: "space-between",
              }}
              gap={2}
            >
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ minWidth: 0, overflowWrap: "anywhere" }}
              >
                {item.quantity} × {item.name}
              </Typography>

              <Typography
                variant="body2"
                fontWeight={600}
                sx={{ whiteSpace: "nowrap" }}
              >
                {formatPrice(item.price * item.quantity)}
              </Typography>
            </Stack>
          ))}
        </Stack>

        <Divider sx={{ my: 2 }} />

        {/* ORDER DETAILS */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          sx={{
              justifyContent:"space-between"
          }}
          gap={1.5}
        >
          <Box>
            <Typography variant="body2" color="text.secondary">
              Order Type
            </Typography>
            <Typography variant="body2" fontWeight={700}>
              {order.orderType}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary">
              Payment
            </Typography>
            <Typography variant="body2" fontWeight={700}>
              {order.paymentMethod} · {order.paymentStatus}
            </Typography>
          </Box>

          <Box
            sx={{
              textAlign: { xs: "left", sm: "right" },
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Order Total
            </Typography>
            <Typography variant="h6" fontWeight={800}>
              {formatPrice(order.total)}
            </Typography>
          </Box>
        </Stack>

        {/* ORDER STATUS TRACKER */}
        <Divider sx={{ my: 2 }} />
        <OrderProgress status={order.status} />
      </Box>
    </Paper>
  );
}

export default function MyOrdersPage() {
  const [activeTab, setActiveTab] = useState("active");
  const [searchValue, setSearchValue] = useState("");

  const activeOrdersCount = mockOrders.filter((order) =>
    ["PLACED", "CONFIRMED", "PREPARING", "READY"].includes(order.status),
  ).length;

  const filteredOrders = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    return mockOrders.filter((order) => {
      const isActive = !["COMPLETED", "CANCELLED"].includes(order.status);

      const matchesTab = activeTab === "active" ? isActive : !isActive;

      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.items.some((item) => item.name.toLowerCase().includes(query));

      return matchesTab && matchesSearch;
    });
  }, [activeTab, searchValue]);

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        width: "100%",
        overflowY: "auto",
        overflowX: "hidden",
        overscrollBehaviorY: "contain",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": {
          display: "none",
        },
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          py: { xs: 2.5, sm: 4, md: 5 },
          px: { xs: 2, sm: 3 },
        }}
      >
        {/* PAGE HEADER */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          sx={{
            alignItems: { xs: "flex-start", sm: "center" },
            justifyContent: "space-between",
            mb: 3,
          }}
          gap={2}

        >
          <Box>
            <Typography
              variant="h4"
              fontWeight={800}
              sx={{
                fontSize: { xs: 28, sm: 34 },
                letterSpacing: "-1px",
              }}
            >
              My Orders
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ mt: 1, fontSize: { xs: 14, sm: 16 } }}
            >
              View your food orders and track their status.
            </Typography>
          </Box>

          <Button
            component={RouterLink}
            to="/products"
            variant="contained"
            endIcon={<ArrowRight size={18} />}
            sx={{
              borderRadius: 2.5,
              px: 2.5,
              py: 1.25,
              whiteSpace: "nowrap",
            }}
          >
            Order Again
          </Button>
        </Stack>

        {/* ORDER SUMMARY */}
        <Stack direction="row" spacing={1.5} sx={{ mb: 3 }}>
          <Paper
            elevation={0}
            sx={{
              flex: 1,
              p: { xs: 1.5, sm: 2 },
              border: 1,
              borderColor: "divider",
              borderRadius: 2.5,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Active Orders
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
              {activeOrdersCount}
            </Typography>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              flex: 1,
              p: { xs: 1.5, sm: 2 },
              border: 1,
              borderColor: "divider",
              borderRadius: 2.5,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              All Orders
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
              {mockOrders.length}
            </Typography>
          </Paper>
        </Stack>

        {/* SEARCH */}
        <TextField
          fullWidth
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          placeholder="Search order number or food..."
          size="medium"
          sx={{
            mb: 3,
            "& .MuiOutlinedInput-root": {
              borderRadius: 2.5,
              bgcolor: "background.paper",
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={19} />
                </InputAdornment>
              ),
            },
          }}
        />

        {/* ACTIVE / HISTORY TABS */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            borderBottom: 1,
            borderColor: "divider",
            mb: 3,
          }}
        >
          {[
            { value: "active", label: "Active Orders" },
            { value: "history", label: "Order History" },
          ].map((tab) => {
            const selected = activeTab === tab.value;

            return (
              <Button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                sx={{
                  px: { xs: 1.5, sm: 2.5 },
                  py: 1.5,
                  borderRadius: 0,
                  borderBottom: selected
                    ? "2px solid"
                    : "2px solid transparent",
                  borderColor: selected ? "primary.main" : "transparent",
                  color: selected ? "primary.main" : "text.secondary",
                  fontWeight: selected ? 800 : 600,
                  whiteSpace: "nowrap",
                }}
              >
                {tab.label}
              </Button>
            );
          })}
        </Stack>

        {/* ORDER CARDS */}
        {filteredOrders.length > 0 ? (
          <Stack spacing={2.5}>
            {filteredOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </Stack>
        ) : (
          <Paper
            elevation={0}
            sx={{
              py: { xs: 6, sm: 8 },
              px: 2,
              textAlign: "center",
              border: 1,
              borderColor: "divider",
              borderRadius: 3,
              bgcolor: "background.paper",
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                mx: "auto",
                mb: 2,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                bgcolor: "action.hover",
                color: "text.secondary",
              }}
            >
              <ShoppingBag size={28} />
            </Box>

            <Typography variant="h6" fontWeight={800}>
              {searchValue
                ? "No matching orders"
                : activeTab === "active"
                  ? "No active orders"
                  : "No order history yet"}
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ mt: 1, mb: 2.5, maxWidth: 380, mx: "auto" }}
            >
              {searchValue
                ? "Try searching with a different order number or food name."
                : "Your orders will appear here after you place an order."}
            </Typography>

            {!searchValue && (
              <Button
                component={RouterLink}
                to="/products"
                variant="contained"
                endIcon={<ArrowRight size={18} />}
                sx={{
                  borderRadius: 2.5,
                  px: 2.5,
                }}
              >
                Explore Menu
              </Button>
            )}
          </Paper>
        )}
      </Container>
    </Box>
  );
}
