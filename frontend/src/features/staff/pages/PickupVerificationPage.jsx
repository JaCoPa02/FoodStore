import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  PackageCheck,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

import { getStaffOrders, completePickup } from "../../../services/staffService";
import { formatPrice } from "../../../features/orders/utils/orderFormatters";

import sanitizeError from "../../../utils/sanitizeError";

export default function PickupVerificationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    orderCode: searchParams.get("orderCode") || "",
    pickupCode: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verifiedOrder, setVerifiedOrder] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === "pickupCode"
          ? value.replace(/\D/g, "").slice(0, 6)
          : value.toUpperCase(),
    }));

    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const orderCode = form.orderCode.trim();
    const pickupCode = form.pickupCode.trim();

    if (!orderCode) {
      setError("Please enter the order code.");
      return;
    }

    if (!/^\d{6}$/.test(pickupCode)) {
      setError("Please enter a valid 6-digit pickup code.");
      return;
    }

    setLoading(true);

    try {
      // Retrieve staff orders and locate the matching order.
      const response = await getStaffOrders();

      // Backend returns { content, page, size, totalElements, totalPages, ... }.
      const orders = Array.isArray(response)
        ? response
        : response.content ?? [];

      const order = orders.find(
        (item) => item.orderCode?.toUpperCase() === orderCode.toUpperCase(),
      );

      if (!order) {
        throw new Error("Order not found. Please check the order code.");
      }

      if (order.status !== "READY") {
        throw new Error("This order is not ready for pickup.");
      }

      // Verify the customer's pickup code and complete the handoff.
      await completePickup(order.id, pickupCode);

      setVerifiedOrder(order);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAnother = () => {
    setForm({
      orderCode: "",
      pickupCode: "",
    });

    setVerifiedOrder(null);
    setError("");
  };

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        py: { xs: 2, sm: 3 },
      }}
    >
      {/* Page heading */}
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

        <Box>
          <Typography
            variant="h4"
            sx={{ fontSize: { xs: "1.5rem", sm: "2rem" }, fontWeight: 800 }}
          >
            Pickup Verification
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Verify the customer's pickup code before completing the order
            handoff.
          </Typography>
        </Box>
      </Stack>

      <Box
        sx={{
          maxWidth: 680,
          mx: "auto",
        }}
      >
        {!verifiedOrder ? (
          <Paper
            elevation={0}
            sx={{
              border: 1,
              borderColor: "divider",
              borderRadius: "16px",
              overflow: "hidden",
            }}
          >
            {/* Card header */}
            <Box
              sx={{
                p: { xs: 2.5, sm: 3 },
                bgcolor: "action.hover",
              }}
            >
              <Stack
                direction="row"
                spacing={1.5}
                sx={{
                  alignItems: "center",
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    flexShrink: 0,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "12px",
                    bgcolor: "background.paper",
                    color: "primary.main",
                  }}
                >
                  <ScanLine size={24} />
                </Box>

                <Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 800,
                    }}
                  >
                    Verify Customer Pickup
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Enter the order and pickup codes provided by the customer.
                  </Typography>
                </Box>
              </Stack>
            </Box>

            <Divider />

            {/* Verification form */}
            <Box sx={{ p: { xs: 2.5, sm: 3 } }}>
              {error && (
                <Alert
                  severity="error"
                  onClose={() => setError("")}
                  sx={{ mb: 2.5, borderRadius: "10px" }}
                >
                  {error}
                </Alert>
              )}

              <form onSubmit={handleSubmit}>
                <Stack spacing={2.5}>
                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{ mb: 1, fontWeight: 800 }}
                    >
                      Order Code
                    </Typography>

                    <TextField
                      fullWidth
                      name="orderCode"
                      value={form.orderCode}
                      onChange={handleChange}
                      placeholder="Enter order code"
                      required
                      disabled={loading}
                      autoComplete="off"
                      sx={{
                        inputProps: {
                          style: {
                            textTransform: "uppercase",
                            fontWeight: 700,
                          },
                        },
                      }}
                    />

                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.75 }}
                    >
                      Enter the order code associated with the customer's order.
                    </Typography>
                  </Box>

                  <Divider />

                  <Box>
                    <Typography
                      variant="subtitle2"
                      sx={{ mb: 1, fontWeight: 800 }}
                    >
                      Customer Pickup Code
                    </Typography>

                    <TextField
                      fullWidth
                      name="pickupCode"
                      value={form.pickupCode}
                      onChange={handleChange}
                      placeholder="000000"
                      required
                      disabled={loading}
                      autoComplete="one-time-code"
                      sx={{
                        inputProps: {
                          inputMode: "numeric",
                          maxLength: 6,
                          pattern: "[0-9]{6}",
                          style: {
                            textAlign: "center",
                            fontSize: "1.7rem",
                            fontWeight: 800,
                            letterSpacing: "0.5em",
                          },
                        },
                      }}
                    />

                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block", mt: 0.75 }}
                    >
                      Ask the customer to present their six-digit pickup code.
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: "flex",
                      gap: 1.5,
                      alignItems: "flex-start",
                      p: 1.75,
                      borderRadius: "10px",
                      bgcolor: "action.hover",
                    }}
                  >
                    <ShieldCheck
                      size={19}
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />

                    <Typography variant="caption" color="text.secondary">
                      Only complete the pickup after confirming that the order
                      belongs to the customer and the provided code is valid.
                    </Typography>
                  </Box>

                  <Stack
                    direction={{ xs: "column-reverse", sm: "row" }}
                    spacing={1.5}
                  >
                    <Button
                      fullWidth
                      variant="outlined"
                      color="inherit"
                      disabled={loading}
                      onClick={() => navigate("/staff/orders")}
                      sx={{
                        minHeight: 46,
                        borderRadius: "9px",
                        textTransform: "none",
                        fontWeight: 700,
                      }}
                    >
                      Cancel
                    </Button>

                    <Button
                      fullWidth
                      type="submit"
                      variant="contained"
                      disabled={
                        loading ||
                        !form.orderCode.trim() ||
                        form.pickupCode.length !== 6
                      }
                      startIcon={loading ? null : <ClipboardCheck size={18} />}
                      sx={{
                        minHeight: 46,
                        borderRadius: "9px",
                        textTransform: "none",
                        fontWeight: 800,
                      }}
                    >
                      {loading ? "Verifying..." : "Verify & Complete Pickup"}
                    </Button>
                  </Stack>
                </Stack>
              </form>
            </Box>
          </Paper>
        ) : (
          /* Successful pickup screen */
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4 },
              border: 1,
              borderColor: "divider",
              borderRadius: "16px",
              textAlign: "center",
            }}
          >
            <Box
              sx={{
                width: 76,
                height: 76,
                mx: "auto",
                mb: 2.5,
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                bgcolor: "success.main",
                color: "common.white",
              }}
            >
              <CheckCircle2 size={38} />
            </Box>

            <Chip
              icon={<CheckCircle2 size={15} />}
              label="PICKUP COMPLETED"
              color="success"
              sx={{
                mb: 2,
                fontWeight: 800,
                borderRadius: "7px",
              }}
            />

            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
              }}
            >
              Order Successfully Handed Over
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              The customer's pickup code was accepted and the order has been
              completed.
            </Typography>

            <Divider sx={{ my: 3 }} />

            <Stack spacing={2} sx={{ textAlign: "left" }}>
              <Stack
                direction="row"
                spacing={1.5}
                sx={{
                  alignItems: "center",
                }}
              >
                <Box
                  sx={{
                    width: 42,
                    height: 42,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "10px",
                    bgcolor: "action.hover",
                    color: "primary.main",
                  }}
                >
                  <PackageCheck size={21} />
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary">
                    Order Code
                  </Typography>

                  <Typography
                    sx={{ overflowWrap: "anywhere", fontWeight: 800 }}
                  >
                    {verifiedOrder.orderCode}
                  </Typography>
                </Box>
              </Stack>

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Customer
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  {verifiedOrder.customerName || "—"}
                </Typography>
              </Stack>

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Final Total
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 800,
                  }}
                >
                  {formatPrice(verifiedOrder.total)}
                </Typography>
              </Stack>

              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Status
                </Typography>

                <Chip
                  label="Completed"
                  color="success"
                  size="small"
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
            </Stack>

            <Divider sx={{ my: 3 }} />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate("/staff/orders")}
                sx={{
                  minHeight: 44,
                  borderRadius: "9px",
                  textTransform: "none",
                  fontWeight: 700,
                }}
              >
                Back to Orders
              </Button>

              <Button
                fullWidth
                variant="contained"
                onClick={handleVerifyAnother}
                sx={{
                  minHeight: 44,
                  borderRadius: "9px",
                  textTransform: "none",
                  fontWeight: 700,
                }}
              >
                Verify Another Pickup
              </Button>
            </Stack>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
