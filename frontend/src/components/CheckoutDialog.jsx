import { useEffect, useRef, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  Divider,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  CheckCircle2,
  CreditCard,
  ShoppingBag,
  Table2,
  UserRound,
  Wallet,
  X,
} from "lucide-react";

import OrderConfirmationDialog from "./OrderConfirmationDialog";
import ReceiptDialog from "./checkout/ReceiptDialog";
import OrderSummary from "./checkout/OrderSummary";
import CancelCheckoutDialog from "./checkout/CancelCheckoutDialog";

import { SelectionCard, SectionHeading } from "./checkout/CheckoutComponents";

import sanitizeError from "../utils/sanitizeError";

export default function CheckoutDialog({
  open,
  onClose,
  cart = [],
  subtotal = 0,
  onPlaceOrder,
  onUpdateQuantity,
  onRemoveItem,
}) {
  const theme = useTheme();

  const mobile = useMediaQuery(theme.breakpoints.down("sm"));
  const fullScreen = useMediaQuery(theme.breakpoints.down("md"));
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const [orderType, setOrderType] = useState("DINE_IN");
  const [customerName, setCustomerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState(false);
  const [tableError, setTableError] = useState(false);
  const [contactError, setContactError] = useState(false);

  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);

  // Tracks whether the demo e-wallet PIN was verified (only relevant for EWALLET).
  const [paymentVerified, setPaymentVerified] = useState(false);

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const customerNameRef = useRef(null);
  const tableNumberRef = useRef(null);
  const contactNumberRef = useRef(null);
  const orderSummaryRef = useRef(null);
  const errorAlertRef = useRef(null);

  const formatPrice = (price) => `₱${Number(price || 0).toFixed(2)}`;

  useEffect(() => {
    if (!open) return;

    setOrderType("DINE_IN");
    setCustomerName("");
    setContactNumber("");
    setTableNumber("");
    setPaymentMethod("CASH");

    setLoading(false);
    setError("");
    setNameError(false);
    setTableError(false);
    setContactError(false);

    setConfirmClose(false);
    setConfirmationOpen(false);
    setPaymentVerified(false);
  }, [open]);

  const hasCheckoutData =
    customerName.trim() !== "" ||
    contactNumber.trim() !== "" ||
    tableNumber.trim() !== "" ||
    orderType !== "DINE_IN" ||
    paymentMethod !== "CASH";

  const getOrderDetails = () => ({
    customerName: customerName.trim(),
    contactNumber: contactNumber.trim() || null,
    orderType,
    tableNumber: orderType === "DINE_IN" ? tableNumber.trim() || null : null,
    paymentMethod,
    // Only verified for e-wallet orders; cash orders never set this.
    paymentVerified: paymentMethod === "EWALLET" ? paymentVerified : false,
  });

  const scrollToElement = (ref) => {
    const element = ref.current;

    if (!element) return;

    element.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center",
    });

    element.focus?.({ preventScroll: true });
  };

  const handleRequestClose = () => {
    if (loading) return;

    if (!hasCheckoutData) {
      onClose?.();
      return;
    }

    setConfirmClose(true);
  };

  const handleConfirmClose = () => {
    setConfirmClose(false);
    onClose?.();
  };

  const handlePlaceOrder = () => {
    setError("");
    setNameError(false);
    setTableError(false);
    setContactError(false);

    if (!customerName.trim()) {
      setNameError(true);
      setError("Please enter the customer's name.");

      requestAnimationFrame(() => {
        scrollToElement(customerNameRef);
      });

      return;
    }

    if (orderType === "DINE_IN" && !tableNumber.trim()) {
      setTableError(true);
      setError("Please enter the table number for dine-in.");

      requestAnimationFrame(() => {
        scrollToElement(tableNumberRef);
      });

      return;
    }

    const contactValue = contactNumber.trim();
    if (contactValue && !/^09\d{9}$/.test(contactValue)) {
      setContactError(true);
      setError(
        "Contact number must be a valid Philippines mobile number: exactly 11 digits, starting with 09, no letters (e.g. 09123456789)."
      );

      requestAnimationFrame(() => {
        scrollToElement(contactNumberRef);
      });

      return;
    }

    if (cart.length === 0) {
      setError("Your cart is empty.");

      requestAnimationFrame(() => {
        scrollToElement(orderSummaryRef);
      });

      return;
    }

    if (typeof onPlaceOrder !== "function") {
      setError("Order submission is not connected yet.");

      requestAnimationFrame(() => {
        scrollToElement(errorAlertRef);
      });

      return;
    }

    setConfirmationOpen(true);
  };

  const handleConfirmOrder = async () => {
    setLoading(true);

    try {
      const details = getOrderDetails();

      const result = await onPlaceOrder(details);

      if (!result) {
        throw new Error("Order could not be confirmed.");
      }

      setReceiptData({
        result,
        details,
        cart: cart.map((item) => ({ ...item })),
        subtotal,
      });

      setConfirmationOpen(false);
      setPaymentVerified(false);

      onClose?.();
      setReceiptOpen(true);

      return result;
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCloseReceipt = () => {
    setReceiptOpen(false);
    setReceiptData(null);
  };

  const totalItems = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const modalAnimation = reducedMotion
    ? "none"
    : "checkoutDialogEnter 260ms cubic-bezier(0.2, 0.75, 0.25, 1) both";

  const sectionSx = {
    minWidth: 0,
    p: { xs: 1.75, sm: 2.25 },
    display: "flex",
    flexDirection: "column",
    gap: 2,
    borderRadius: 1.5,
    backgroundColor: "background.paper",
    border: "1px solid",
    borderColor: "divider",
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={handleRequestClose}
        fullScreen={fullScreen}
        maxWidth={false}
        scroll="paper"
        slotProps={{
          paper: {
            sx: {
              width: fullScreen ? "100%" : "min(92vw, 1180px)",
              height: fullScreen ? "100%" : "min(86vh, 820px)",
              maxWidth: "none",
              maxHeight: "none",
              m: 0,
              borderRadius: fullScreen ? 0 : 1.5,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              backgroundColor: "background.default",
              animation: modalAnimation,
              "@keyframes checkoutDialogEnter": {
                from: {
                  opacity: 0,
                  transform: "translateY(18px) scale(0.985)",
                },
                to: {
                  opacity: 1,
                  transform: "translateY(0) scale(1)",
                },
              },
            },
          },
          backdrop: {
            sx: {
              backgroundColor: "rgba(10, 12, 18, 0.62)",
              backdropFilter: "blur(6px)",
            },
          },
        }}
      >
        {/* Header */}
        <Box
          sx={{
            flexShrink: 0,
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 1.75, sm: 2.5 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            backgroundColor: "background.paper",
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Stack
            direction="row"
            gap={1.5}
            sx={{
              minWidth: 0,
              alignItems: "center",
            }}
          >
            <Box
              sx={{
                width: 46,
                height: 46,
                flexShrink: 0,
                display: "grid",
                placeItems: "center",
                borderRadius: 1.5,
                color: "primary.main",
                backgroundColor: "action.hover",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <ShoppingBag size={23} />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: { xs: 19, sm: 24 },
                  fontWeight: 900,
                  letterSpacing: -0.5,
                  lineHeight: 1.2,
                }}
              >
                Checkout
              </Typography>

              <Typography
                sx={{
                  mt: 0.5,
                  fontSize: 12,
                  color: "text.secondary",
                }}
              >
                {`${totalItems} item${totalItems === 1 ? "" : "s"} in your order`}
              </Typography>
            </Box>
          </Stack>

          <Button
            onClick={handleRequestClose}
            disabled={loading}
            aria-label="Close checkout"
            color="inherit"
            sx={{
              flexShrink: 0,
              minWidth: 38,
              width: 38,
              height: 38,
              p: 0,
              borderRadius: 1,
              color: "text.secondary",
              "&:hover": {
                color: "error.main",
                backgroundColor: "action.hover",
              },
            }}
          >
            <X size={20} />
          </Button>
        </Box>

        {/* Scrollable checkout content - scrollbar hidden */}
        <Box
          sx={{
            flex: "1 1 0",
            minHeight: 0,
            overflowY: "auto",
            overscrollBehavior: "contain",

            // Hide scrollbar but keep scrolling enabled
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            "&::-webkit-scrollbar": {
              display: "none",
              width: 0,
              height: 0,
            },

            px: { xs: 1.5, sm: 3, md: 4 },
            py: { xs: 2, sm: 2.5 },
          }}
        >
          {error && (
            <Box ref={errorAlertRef} tabIndex={-1} sx={{ mb: 2 }}>
              <Alert
                severity="error"
                sx={{ borderRadius: 1 }}
                onClose={() => setError("")}
              >
                {error}
              </Alert>
            </Box>
          )}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: "repeat(2, minmax(0, 1fr))",
              },
              columnGap: { xs: 1.5, md: 2.5 },
              rowGap: { xs: 2, md: 2.5 },
              alignItems: "start",
            }}
          >
            {/* Customer details */}
            <Box
              sx={{
                ...sectionSx,
                gridColumn: { xs: "auto", md: "1 / -1" },
              }}
            >
              <SectionHeading
                icon={<UserRound size={18} />}
                title="Customer details"
              />

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0, 1fr)",
                    sm: "repeat(2, minmax(0, 1fr))",
                  },
                  gap: 2,
                }}
              >
                <TextField
                  inputRef={customerNameRef}
                  label="Customer name"
                  value={customerName}
                  onChange={(event) => {
                    setCustomerName(event.target.value);

                    if (event.target.value.trim()) {
                      setNameError(false);
                      setError("");
                    }
                  }}
                  required
                  fullWidth
                  autoComplete="name"
                  error={nameError}
                  helperText={
                    nameError
                      ? "Please enter the customer's name."
                      : "Name for this order."
                  }
                  size="small"
                />

                <TextField
                  inputRef={contactNumberRef}
                  label="Contact number"
                  value={contactNumber}
                  onChange={(event) => {
                    setContactNumber(event.target.value);

                    if (event.target.value.trim()) {
                      setContactError(false);
                      setError("");
                    }
                  }}
                  fullWidth
                  autoComplete="tel"
                  placeholder="09XXXXXXXXX"
                  helperText={
                    contactError
                      ? "Must be 11 digits starting with 09, no letters (e.g. 09123456789)."
                      : "Optional"
                  }
                  error={contactError}
                  size="small"
                />
              </Box>
            </Box>

            {/* Order type */}
            <Box sx={sectionSx}>
              <SectionHeading
                icon={<ShoppingBag size={18} />}
                title="Order type"
              />

              <Stack spacing={0.5} sx={{ flex: 1 }}>
                <SelectionCard
                  selected={orderType === "DINE_IN"}
                  onClick={() => {
                    setOrderType("DINE_IN");
                    setError("");
                  }}
                  icon={<Table2 size={20} />}
                  title="Dine-in"
                  description="Eat at the restaurant"
                  compact={mobile}
                />

                <SelectionCard
                  selected={orderType === "TAKEOUT"}
                  onClick={() => {
                    setOrderType("TAKEOUT");
                    setTableNumber("");
                    setTableError(false);
                    setError("");
                  }}
                  icon={<ShoppingBag size={20} />}
                  title="Takeout"
                  description="Take your order with you"
                  compact={mobile}
                />
              </Stack>

              <TextField
                inputRef={tableNumberRef}
                label="Table number"
                value={tableNumber}
                onChange={(event) => {
                  setTableNumber(event.target.value);

                  if (event.target.value.trim()) {
                    setTableError(false);
                    setError("");
                  }
                }}
                placeholder={
                  orderType === "DINE_IN"
                    ? "Enter table number"
                    : "Not available for takeout"
                }
                fullWidth
                size="small"
                required={orderType === "DINE_IN"}
                error={orderType === "DINE_IN" && tableError}
                disabled={orderType === "TAKEOUT"}
                slotProps={{
                  input: {
                    readOnly: orderType === "TAKEOUT",
                  },
                  htmlInput: {
                    tabIndex: orderType === "TAKEOUT" ? -1 : 0,
                  },
                }}
              />
            </Box>

            {/* Payment method */}
            <Box sx={sectionSx}>
              <SectionHeading
                icon={<CreditCard size={18} />}
                title="Payment method"
              />

              <Stack spacing={0.5} sx={{ flex: 1 }}>
                <SelectionCard
                  selected={paymentMethod === "CASH"}
                  onClick={() => setPaymentMethod("CASH")}
                  icon={<Wallet size={20} />}
                  title="Cash"
                  description="Pay at the restaurant"
                  compact={mobile}
                />

                <SelectionCard
                  selected={paymentMethod === "EWALLET"}
                  onClick={() => setPaymentMethod("EWALLET")}
                  icon={<CreditCard size={20} />}
                  title="Demo e-wallet"
                  description="Simulated payment option"
                  compact={mobile}
                />
              </Stack>

              <Alert
                severity={paymentMethod === "CASH" ? "warning" : "info"}
                sx={{
                  minHeight: 41,
                  boxSizing: "border-box",
                  alignItems: "center",
                  borderRadius: 1,
                  py: 0.1,
                  "& .MuiAlert-message": {
                    fontSize: 12,
                    lineHeight: 1.5,
                  },
                }}
              >
                {paymentMethod === "CASH"
                  ? "Order waits in the queue until paid."
                  : "Demo payment only. No real charge."}
              </Alert>
            </Box>

            {/* Order summary */}
            <Box
              ref={orderSummaryRef}
              tabIndex={-1}
              sx={{
                ...sectionSx,
                gridColumn: { xs: "auto", md: "1 / -1" },
              }}
            >
              <SectionHeading
                icon={<ShoppingBag size={18} />}
                title="Order summary"
              />

              <OrderSummary
                cart={cart}
                subtotal={subtotal}
                formatPrice={formatPrice}
                onUpdateQuantity={onUpdateQuantity}
                onRemoveItem={onRemoveItem}
              />
            </Box>

            {/* Checkout buttons */}
            <Box
              sx={{
                gridColumn: { xs: "auto", md: "1 / -1" },
                display: "flex",
                flexDirection: {
                  xs: "column-reverse",
                  sm: "row",
                },
                justifyContent: "flex-end",
                gap: 1.5,
                pt: 0.5,
              }}
            >
              <Button
                variant="outlined"
                color="inherit"
                onClick={handleRequestClose}
                disabled={loading}
                sx={{
                  minHeight: 46,
                  minWidth: { sm: 130 },
                  px: 3,
                  borderRadius: 1,
                  fontWeight: 800,
                  textTransform: "none",
                }}
              >
                Cancel
              </Button>

              <Button
                variant="contained"
                onClick={handlePlaceOrder}
                disabled={loading || cart.length === 0}
                endIcon={<CheckCircle2 size={17} />}
                sx={{
                  minHeight: 46,
                  minWidth: { sm: 190 },
                  px: 3,
                  borderRadius: 1,
                  fontWeight: 900,
                  textTransform: "none",
                }}
              >
                Place order
              </Button>
            </Box>
          </Box>
        </Box>
      </Dialog>

      {/* Order confirmation and demo payment popup */}
      <OrderConfirmationDialog
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        orderDetails={getOrderDetails()}
        cart={cart}
        subtotal={subtotal}
        paymentMethod={paymentMethod}
        onConfirmOrder={handleConfirmOrder}
        onPaymentVerified={() => setPaymentVerified(true)}
      />

      {/* Separate receipt popup */}
      <ReceiptDialog
        open={receiptOpen}
        receipt={receiptData}
        onClose={handleCloseReceipt}
        formatPrice={formatPrice}
      />

      {/* Cancel checkout confirmation */}
      <CancelCheckoutDialog
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        onConfirm={handleConfirmClose}
      />
    </>
  );
}
