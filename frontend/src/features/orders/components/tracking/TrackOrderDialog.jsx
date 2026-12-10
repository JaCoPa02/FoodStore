import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Search, Truck, X } from "lucide-react";

import { trackOrder } from "../../../../services/orderService";

import OrderItemsAccordion from "../order-items/OrderItemsAccordion";
import OrderStatusProgress from "../OrderStatusProgress";
import StatusChip from "../StatusChip";

import {
  formatDate,
  formatLabel,
  formatPrice,
} from "../../utils/orderFormatters";

export default function TrackOrderDialog({ open, onClose }) {
  const [orderCode, setOrderCode] = useState("");
  const [trackingToken, setTrackingToken] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => {
    setOrderCode("");
    setTrackingToken("");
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
      const result = await trackOrder(
        orderCode.trim(),
        trackingToken.trim() || undefined,
      );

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
            borderRadius: 1,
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
            Enter your order code and tracking token from your order
            confirmation. If your order was saved on this device, the tracking
            token can be retrieved automatically.
          </Typography>

          <Stack spacing={1.5}>
            <TextField
              fullWidth
              size="small"
              label="Order Code"
              placeholder="FS-XXXXXXXXXXXX"
              value={orderCode}
              onChange={(event) => setOrderCode(event.target.value)}
              disabled={loading}
            />

            <TextField
              fullWidth
              size="small"
              label="Tracking Token (optional)"
              placeholder="Enter your tracking token"
              value={trackingToken}
              onChange={(event) => setTrackingToken(event.target.value)}
              disabled={loading}
              helperText="Leave blank if this order was placed on this device."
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
              fullWidth
            >
              Track Order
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
              borderRadius: 1,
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

            <OrderItemsAccordion items={trackedOrder.items || []} />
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
