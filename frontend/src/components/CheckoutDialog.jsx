import { useEffect, useState } from "react";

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

function SelectionCard({
  selected,
  onClick,
  icon,
  title,
  description,
  compact = false,
}) {
  return (
    <Box
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        p: compact ? 1.25 : 1.5,
        minWidth: 0,
        minHeight: compact ? 64 : 72,
        borderRadius: 1,
        backgroundColor: "transparent",
        cursor: "pointer",
        outline: "none",
        transition: "background-color 160ms ease, transform 180ms ease",
        "&:hover": {
          backgroundColor: "action.hover",
          transform: "translateY(-1px)",
        },
        "&:active": {
          transform: "scale(0.99)",
        },
        "&:focus-visible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: 2,
        },
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          width: compact ? 36 : 40,
          height: compact ? 36 : 40,
          display: "grid",
          placeItems: "center",
          borderRadius: 1,
          color: selected ? "primary.main" : "text.secondary",
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontSize: compact ? 13 : 14,
            fontWeight: 800,
            lineHeight: 1.4,
            color: "text.primary",
          }}
        >
          {title}
        </Typography>

        <Typography
          sx={{
            mt: 0.35,
            fontSize: compact ? 11 : 12,
            color: "text.secondary",
            lineHeight: 1.5,
          }}
        >
          {description}
        </Typography>
      </Box>

      <Box
        sx={{
          flexShrink: 0,
          width: 18,
          height: 18,
          borderRadius: "50%",
          border: "2px solid",
          borderColor: selected ? "primary.main" : "text.disabled",
          display: "grid",
          placeItems: "center",
        }}
      >
        {selected && (
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: "primary.main",
            }}
          />
        )}
      </Box>
    </Box>
  );
}

function SectionHeading({ icon, title, optional }) {
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        gap: 1,
        mb: 1,
      }}
    >
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          color: "primary.main",
        }}
      >
        {icon}
      </Box>

      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 900,
          color: "text.primary",
        }}
      >
        {title}
      </Typography>

      {optional && (
        <Typography
          sx={{
            ml: "auto",
            fontSize: 11,
            color: "text.secondary",
          }}
        >
          Optional
        </Typography>
      )}
    </Stack>
  );
}

function OrderSummary({ cart, subtotal, formatPrice }) {
  const [showAll, setShowAll] = useState(false);

  const visibleItems = showAll ? cart : cart.slice(0, 4);
  const hiddenCount = Math.max(0, cart.length - visibleItems.length);

  const tableColumns = {
    display: "grid",
    gridTemplateColumns: {
      xs: "minmax(0, 1fr) 100px",
      sm: "minmax(0, 1fr) 110px 56px 120px",
    },
    columnGap: { xs: 1.5, sm: 2 },
    alignItems: "center",
  };

  const tableText = {
    fontFamily: "inherit",
    fontVariantNumeric: "tabular-nums",
    color: "text.primary",
  };

  return (
    <Box
      sx={{
        minWidth: 0,
        width: "100%",
        fontFamily: "inherit",
        "& .MuiTypography-root": {
          fontFamily: "inherit",
        },
      }}
    >
      <Box
        sx={{
          ...tableColumns,
          px: { xs: 1.5, sm: 2.5 },
          py: 1.25,
          borderRadius: 1,
          backgroundColor: "background.default",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 900,
            color: "text.secondary",
            letterSpacing: 0.5,
          }}
        >
          PRODUCT
        </Typography>

        <Typography
          sx={{
            display: { xs: "none", sm: "block" },
            fontSize: 11,
            fontWeight: 900,
            color: "text.secondary",
            textAlign: "left",
          }}
        >
          PRICE
        </Typography>

        <Typography
          sx={{
            display: { xs: "none", sm: "block" },
            fontSize: 11,
            fontWeight: 900,
            color: "text.secondary",
            textAlign: "center",
          }}
        >
          QTY
        </Typography>

        <Typography
          sx={{
            fontSize: 11,
            fontWeight: 900,
            color: "text.secondary",
            textAlign: "left",
          }}
        >
          SUBTOTAL
        </Typography>
      </Box>

      <Stack spacing={0.5} sx={{ mt: 0.75 }}>
        {visibleItems.map((item, index) => {
          const quantity = Number(item.quantity || 0);
          const price = Number(item.price || 0);
          const itemTotal = price * quantity;

          const imageUrl =
            item.imageUrl ||
            item.image ||
            item.product?.imageUrl ||
            item.product?.image ||
            "";

          return (
            <Box
              key={item.cartItemId ?? item.id}
              sx={{
                ...tableColumns,
                px: { xs: 1.5, sm: 2.5 },
                py: 1.5,
                borderRadius: 1,
                backgroundColor:
                  index % 2 === 0 ? "background.paper" : "action.hover",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Box
                sx={{
                  minWidth: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Box
                  sx={{
                    flexShrink: 0,
                    width: 44,
                    height: 44,
                    borderRadius: 1,
                    overflow: "hidden",
                    display: "grid",
                    placeItems: "center",
                    backgroundColor: "action.hover",
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  {imageUrl ? (
                    <Box
                      component="img"
                      src={imageUrl}
                      alt={item.name || "Product"}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <ShoppingBag size={18} color="currentColor" />
                  )}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      ...tableText,
                      fontSize: 13,
                      fontWeight: 800,
                      lineHeight: 1.5,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {item.name}
                  </Typography>

                  <Typography
                    sx={{
                      ...tableText,
                      display: { xs: "block", sm: "none" },
                      mt: 0.5,
                      fontSize: 11,
                      fontWeight: 600,
                      color: "text.secondary",
                    }}
                  >
                    {formatPrice(price)} × {quantity}
                  </Typography>

                  {item.type === "BUNDLE" && item.bundleItems?.length > 0 && (
                    <Stack spacing={0.25} sx={{ mt: 0.75 }}>
                      {item.bundleItems.map((bundleItem) => (
                        <Typography
                          key={bundleItem.id}
                          sx={{
                            ...tableText,
                            fontSize: 11,
                            color: "text.secondary",
                            lineHeight: 1.5,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {Number(bundleItem.quantity || 0) * quantity} ×{" "}
                          {bundleItem.item?.name}
                        </Typography>
                      ))}
                    </Stack>
                  )}
                </Box>
              </Box>

              <Typography
                sx={{
                  ...tableText,
                  display: { xs: "none", sm: "block" },
                  fontSize: 13,
                  fontWeight: 600,
                  textAlign: "left",
                  whiteSpace: "nowrap",
                }}
              >
                {formatPrice(price)}
              </Typography>

              <Typography
                sx={{
                  ...tableText,
                  display: { xs: "none", sm: "block" },
                  fontSize: 13,
                  fontWeight: 700,
                  textAlign: "center",
                }}
              >
                {quantity}
              </Typography>

              <Typography
                sx={{
                  ...tableText,
                  fontSize: 13,
                  fontWeight: 900,
                  textAlign: "left",
                  whiteSpace: "nowrap",
                }}
              >
                {formatPrice(itemTotal)}
              </Typography>
            </Box>
          );
        })}
      </Stack>

      {cart.length > 4 && (
        <Box sx={{ pt: 0.75 }}>
          <Button
            size="small"
            onClick={() => setShowAll((previous) => !previous)}
            sx={{
              fontSize: 12,
              fontWeight: 800,
              textTransform: "none",
            }}
          >
            {showAll
              ? "Show fewer items"
              : `Show ${hiddenCount} more item${hiddenCount === 1 ? "" : "s"}`}
          </Button>
        </Box>
      )}

      <Box
        sx={{
          mt: 1.5,
          p: 1.75,
          borderRadius: 1,
          backgroundColor: "action.hover",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 800,
              color: "text.primary",
            }}
          >
            Subtotal
          </Typography>

          <Typography
            sx={{
              fontSize: 20,
              fontWeight: 900,
              color: "primary.main",
              textAlign: "left",
              whiteSpace: "nowrap",
              fontVariantNumeric: "tabular-nums",
              fontFamily: "inherit",
            }}
          >
            {formatPrice(subtotal)}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
}

export default function CheckoutDialog({
  open,
  onClose,
  cart = [],
  subtotal = 0,
  onPlaceOrder,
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
  const [orderResult, setOrderResult] = useState(null);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const formatPrice = (price) => `₱${Number(price || 0).toFixed(2)}`;

  useEffect(() => {
    if (!open) return;

    setOrderType("DINE_IN");
    setCustomerName("");
    setContactNumber("");
    setTableNumber("");
    setPaymentMethod("CASH");
    setLoading(false);
    setOrderResult(null);
    setError("");
    setNameError(false);
    setConfirmClose(false);
  }, [open]);

  const hasCheckoutData =
    customerName.trim() !== "" ||
    contactNumber.trim() !== "" ||
    tableNumber.trim() !== "" ||
    orderType !== "DINE_IN" ||
    paymentMethod !== "CASH";

  const handleRequestClose = () => {
    if (loading) return;

    if (orderResult || !hasCheckoutData) {
      onClose?.();
      return;
    }

    setConfirmClose(true);
  };

  const handleConfirmClose = () => {
    setConfirmClose(false);
    onClose?.();
  };

  const handlePlaceOrder = async () => {
    setError("");
    setNameError(false);

    if (!customerName.trim()) {
      setNameError(true);
      setError("Please enter the customer's name.");
      return;
    }

    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (typeof onPlaceOrder !== "function") {
      setError("Order submission is not connected yet.");
      return;
    }

    setLoading(true);

    try {
      const result = await onPlaceOrder({
        customerName: customerName.trim(),
        contactNumber: contactNumber.trim() || null,
        orderType,
        tableNumber:
          orderType === "DINE_IN" ? tableNumber.trim() || null : null,
        paymentMethod,
      });

      if (!result) {
        throw new Error("The order could not be confirmed.");
      }

      setOrderResult(result);
    } catch (err) {
      setError(err?.message || "Unable to place your order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const totalItems = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const modalAnimation = reducedMotion
    ? "none"
    : "checkoutDialogEnter 260ms cubic-bezier(0.2, 0.75, 0.25, 1) both";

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
              borderRadius: fullScreen ? 0 : 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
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
              backgroundColor: "rgba(10, 12, 18, 0.58)",
              backdropFilter: "blur(5px)",
            },
          },
        }}
      >
        <Box
          sx={{
            flexShrink: 0,
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 1.75, sm: 2.5 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 20, sm: 24 },
                fontWeight: 900,
                letterSpacing: -0.5,
              }}
            >
              {orderResult ? "Order confirmed" : "Order Placement"}
            </Typography>

            <Typography
              sx={{
                mt: 0.35,
                fontSize: 12,
                color: "text.secondary",
              }}
            >
              {orderResult
                ? "Your order has been submitted"
                : `${totalItems} item${totalItems === 1 ? "" : "s"} in your order`}
            </Typography>
          </Box>

          {!orderResult && (
            <Button
              onClick={handleRequestClose}
              disabled={loading}
              aria-label="Close checkout"
              color="inherit"
              sx={{
                flexShrink: 0,
                minWidth: 36,
                width: 36,
                height: 36,
                p: 0,
                borderRadius: 1,
                color: "text.secondary",
                "&:hover": {
                  backgroundColor: "action.hover",
                },
              }}
            >
              <X size={20} />
            </Button>
          )}
        </Box>

        <Divider />

        <Box
          sx={{
            flex: "1 1 0",
            minHeight: 0,
            overflowY: "auto",
            overscrollBehavior: "contain",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": {
              display: "none",
            },
            px: { xs: 2, sm: 3, md: 4 },
            py: { xs: 2, sm: 2.5 },
          }}
        >
          {orderResult ? (
            <Box
              sx={{
                minHeight: 360,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: 2,
                px: 2,
              }}
            >
              <Box
                sx={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  color: "success.main",
                  backgroundColor: "success.light",
                }}
              >
                <CheckCircle2 size={40} />
              </Box>

              <Typography fontSize={25} fontWeight={900}>
                Order placed!
              </Typography>

              <Typography color="text.secondary" sx={{ maxWidth: 360 }}>
                Your order has been successfully submitted. Keep your order code
                for tracking.
              </Typography>

              <Box
                sx={{
                  width: "100%",
                  maxWidth: 380,
                  p: 2,
                  borderRadius: 2,
                  backgroundColor: "action.hover",
                }}
              >
                <Typography
                  fontSize={11}
                  fontWeight={800}
                  color="text.secondary"
                  mb={1}
                >
                  ORDER CODE
                </Typography>

                <Typography
                  sx={{
                    fontSize: 24,
                    fontWeight: 900,
                    letterSpacing: 1,
                    overflowWrap: "anywhere",
                  }}
                >
                  {orderResult.orderCode ||
                    orderResult.code ||
                    orderResult.id ||
                    "Order confirmed"}
                </Typography>
              </Box>

              <Button
                variant="contained"
                onClick={onClose}
                sx={{
                  mt: 1,
                  minHeight: 46,
                  px: 4,
                  fontWeight: 800,
                  textTransform: "none",
                  borderRadius: 2,
                }}
              >
                Back to products
              </Button>
            </Box>
          ) : (
            <>
              {error && (
                <Alert
                  severity="error"
                  sx={{ mb: 2, borderRadius: 1 }}
                  onClose={() => setError("")}
                >
                  {error}
                </Alert>
              )}

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "minmax(0, 1fr)",
                    md: "repeat(2, minmax(0, 1fr))",
                  },
                  columnGap: { xs: 2, md: 4 },
                  rowGap: { xs: 2, md: 2.5 },
                  alignItems: "stretch",
                }}
              >
                <Box
                  sx={{
                    gridColumn: { xs: "auto", md: "1 / -1" },
                    minWidth: 0,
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
                      label="Customer name"
                      value={customerName}
                      onChange={(event) => {
                        setCustomerName(event.target.value);

                        if (event.target.value.trim()) {
                          setNameError(false);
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
                      label="Contact number"
                      value={contactNumber}
                      onChange={(event) => setContactNumber(event.target.value)}
                      fullWidth
                      autoComplete="tel"
                      placeholder="09XXXXXXXXX"
                      helperText="Optional"
                      size="small"
                    />
                  </Box>
                </Box>

                <Box
                  sx={{
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <SectionHeading
                    icon={<ShoppingBag size={18} />}
                    title="Order type"
                  />

                  <Stack spacing={0}>
                    <SelectionCard
                      selected={orderType === "DINE_IN"}
                      onClick={() => setOrderType("DINE_IN")}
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
                      }}
                      icon={<ShoppingBag size={20} />}
                      title="Takeout"
                      description="Take your order with you"
                      compact={mobile}
                    />
                  </Stack>

                  <Box sx={{ mt: 1, minHeight: 76 }}>
                    <TextField
                      label="Table number"
                      value={tableNumber}
                      onChange={(event) => setTableNumber(event.target.value)}
                      placeholder={
                        orderType === "DINE_IN"
                          ? "Enter table number"
                          : "Not available for takeout"
                      }
                      fullWidth
                      size="small"
                      disabled={orderType === "TAKEOUT"}
                      slotProps={{
                        input: {
                          readOnly: orderType === "TAKEOUT",
                        },
                        htmlInput: {
                          tabIndex: orderType === "TAKEOUT" ? -1 : 0,
                        },
                      }}
                      helperText={
                        orderType === "DINE_IN"
                          ? "Optional for dine-in."
                          : "Disabled for takeout."
                      }
                      sx={{
                        "& .MuiInputBase-root": {
                          minHeight: 42,
                          transition: "background-color 160ms ease",
                        },
                        "& .MuiInputBase-root.Mui-disabled": {
                          backgroundColor: "action.disabledBackground",
                          cursor: "not-allowed",
                          pointerEvents: "none",
                        },
                        "& .MuiInputBase-input.Mui-disabled": {
                          WebkitTextFillColor: "text.disabled",
                          cursor: "not-allowed",
                        },
                        "& .MuiFormHelperText-root": {
                          color:
                            orderType === "TAKEOUT"
                              ? "text.disabled"
                              : "text.secondary",
                        },
                      }}
                    />
                  </Box>
                </Box>

                <Box
                  sx={{
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <SectionHeading
                    icon={<CreditCard size={18} />}
                    title="Payment method"
                  />

                  <Stack spacing={0}>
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

                  <Box sx={{ mt: 1, minHeight: 76 }}>
                    <Alert
                      severity={paymentMethod === "CASH" ? "warning" : "info"}
                      sx={{
                        height: 42,
                        boxSizing: "border-box",
                        alignItems: "center",
                        borderRadius: 1,
                        py: 0.5,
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
                </Box>

                <Box
                  sx={{
                    gridColumn: { xs: "auto", md: "1 / -1" },
                    minWidth: 0,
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
                  />
                </Box>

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
                    endIcon={loading ? null : <CheckCircle2 size={17} />}
                    sx={{
                      minHeight: 46,
                      minWidth: { sm: 190 },
                      px: 3,
                      borderRadius: 1,
                      fontWeight: 900,
                      textTransform: "none",
                    }}
                  >
                    {loading ? "Placing order..." : "Place order"}
                  </Button>
                </Box>
              </Box>
            </>
          )}
        </Box>
      </Dialog>

      <Dialog
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            sx: {
              m: 2,
              width: "calc(100% - 32px)",
              maxWidth: 400,
              borderRadius: 1,
              p: 2.5,
            },
          },
        }}
      >
        <Typography
          sx={{ fontSize: 18, fontWeight: 600, }}
        >
          Cancel checkout?
        </Typography>

        <Typography
          sx={{
            mt: 1,
            fontSize: 13,
            color: "text.secondary",
            lineHeight: 1.6,
          }}
        >
          Your checkout details will be lost. Your items will remain in your
          cart.
        </Typography>

        <Stack
          direction="row"
          sx={{
            justifyContent: "flex-end",
            gap: 1,
            mt: 3,
          }}
        >
          <Button
            onClick={() => setConfirmClose(false)}
            color="inherit"
            sx={{
              borderRadius: 1,
              fontWeight: 600,
              textTransform: "none",
            }}
          >
            Keep checkout
          </Button>

          <Button
            onClick={handleConfirmClose}
            color="error"
            variant="contained"
            sx={{
              borderRadius: 1,
              fontWeight: 600,
              textTransform: "none",
            }}
          >
            Cancel checkout
          </Button>
        </Stack>
      </Dialog>
    </>
  );
}
