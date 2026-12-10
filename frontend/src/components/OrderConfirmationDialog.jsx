import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  Divider,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Wallet,
  Utensils,
  ShoppingBag,
  MapPin,
  Info,
  ReceiptText,
} from "lucide-react";

export default function OrderConfirmationDialog({
  open,
  onClose,
  orderDetails,
  cart = [],
  subtotal = 0,
  paymentMethod = "CASH",
  onConfirmOrder,
  onPaymentVerified,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [step, setStep] = useState(0);
  const [paymentCode, setPaymentCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const normalizedPaymentMethod = String(paymentMethod).toUpperCase();

  const isEwallet = ["EWALLET", "E_WALLET", "GCASH"].includes(
    normalizedPaymentMethod,
  );

  const isDineIn = orderDetails?.orderType === "DINE_IN";

  const totalItems = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  const formatPrice = (price) => `₱${Number(price || 0).toFixed(2)}`;

  useEffect(() => {
    if (open) {
      setStep(0);
      setPaymentCode("");
      setLoading(false);
      setError("");
    }
  }, [open]);

  const resetDialog = () => {
    setStep(0);
    setPaymentCode("");
    setLoading(false);
    setError("");
  };

  const handleClose = () => {
    if (loading) return;

    resetDialog();
    onClose?.();
  };

  const handleChangePaymentMethod = () => {
    if (loading) return;

    resetDialog();
    onClose?.();
  };

  const handleSubmitOrder = async () => {
    setError("");
    setLoading(true);

    try {
      const result = await onConfirmOrder();

      if (!result) {
        throw new Error("Order could not be confirmed.");
      }

      resetDialog();
      onClose?.();
    } catch {
      setError(
        "We couldn't process your order. Please check your information and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (isEwallet) {
      setStep(1);
      setError("");
      return;
    }

    handleSubmitOrder();
  };

  const handleVerifyPayment = () => {
    if (paymentCode.trim() !== "123456") {
      setError("Invalid demo payment code. Please try again.");
      return;
    }

    onPaymentVerified?.();
    handleSubmitOrder();
  };

  const cardSx = {
    p: { xs: 1.5, sm: 2 },
    borderRadius: 1,
    border: "1px solid",
    borderColor: "divider",
    backgroundColor: "background.paper",
  };

  const sectionLabelSx = {
    fontSize: 11,
    fontWeight: 800,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: "text.secondary",
  };

  const detailLabelSx = {
    fontSize: 10,
    fontWeight: 900,
    letterSpacing: 0.65,
    textTransform: "uppercase",
    color: "text.secondary",
  };

  const detailValueSx = {
    mt: 0.35,
    fontSize: 14,
    fontWeight: 800,
    lineHeight: 1.35,
    color: "text.primary",
    overflowWrap: "anywhere",
  };

  const iconContainerSx = {
    width: 36,
    height: 36,
    minWidth: 36,
    borderRadius: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "primary.main",
    backgroundColor: "action.hover",
  };

  const renderStepIndicator = () => (
    <Stepper
      activeStep={step}
      alternativeLabel
      sx={{
        px: { xs: 0, sm: 1 },
        pt: 0,
        pb: 0.25,
        "& .MuiStep-root": {
          px: { xs: 0.5, sm: 1 },
        },
        "& .MuiStepLabel-label": {
          mt: 0.5,
          fontSize: { xs: 10, sm: 11 },
          fontWeight: 700,
          lineHeight: 1.2,
          color: "text.secondary",
        },
        "& .MuiStepLabel-label.Mui-active": {
          color: "text.primary",
          fontWeight: 900,
        },
        "& .MuiStepLabel-label.Mui-completed": {
          color: "text.primary",
          fontWeight: 800,
        },
        "& .MuiStepIcon-root": {
          fontSize: 26,
          color: "divider",
        },
        "& .MuiStepIcon-root.Mui-active": {
          color: "primary.main",
        },
        "& .MuiStepIcon-root.Mui-completed": {
          color: "primary.main",
        },
        "& .MuiStepIcon-text": {
          fontSize: 11,
          fontWeight: 800,
          fill: "#fff",
        },
        "& .MuiStepConnector-root": {
          top: 12,
          left: "calc(-50% + 16px)",
          right: "calc(50% + 16px)",
        },
        "& .MuiStepConnector-line": {
          borderTopWidth: 2,
          borderColor: "divider",
          borderRadius: 1,
        },
        "& .MuiStepConnector-root.Mui-active .MuiStepConnector-line": {
          borderColor: "primary.main",
        },
        "& .MuiStepConnector-root.Mui-completed .MuiStepConnector-line": {
          borderColor: "primary.main",
        },
      }}
    >
      <Step>
        <StepLabel>
          <Box>
            <Typography
              sx={{
                fontSize: { xs: 10, sm: 11 },
                fontWeight: 900,
                lineHeight: 1.2,
              }}
            >
              Review
            </Typography>

            <Typography
              sx={{
                fontSize: 9,
                color: "text.secondary",
                lineHeight: 1.2,
              }}
            >
              Your order
            </Typography>
          </Box>
        </StepLabel>
      </Step>

      <Step>
        <StepLabel>
          <Box>
            <Typography
              sx={{
                fontSize: { xs: 10, sm: 11 },
                fontWeight: 900,
                lineHeight: 1.2,
              }}
            >
              Payment
            </Typography>

            <Typography
              sx={{
                fontSize: 9,
                color: "text.secondary",
                lineHeight: 1.2,
              }}
            >
              Demo e-wallet
            </Typography>
          </Box>
        </StepLabel>
      </Step>
    </Stepper>
  );

  const renderOrderSummary = () => (
    <Box
      sx={{
        p: { xs: 2, sm: 2.25 },
        borderRadius: 1,
        backgroundColor: "primary.main",
        color: "#fff",
      }}
    >
      <Stack spacing={1.75}>
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
          }}
          spacing={1}
        >
          <ReceiptText size={18} />

          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 900,
              color: "#fff",
            }}
          >
            Order summary
          </Typography>

          <Box sx={{ flex: 1 }} />

          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 800,
              color: "rgba(255,255,255,0.8)",
            }}
          >
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </Typography>
        </Stack>

        <Stack spacing={1.5}>
          {cart.map((item, index) => (
            <Box
              key={item.cartItemId ?? item.id ?? index}
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) auto",
                alignItems: "start",
                columnGap: 2,
                backgroundColor: "background.paper",
                color: "text.primary",
                p: 1,
                borderRadius: 1,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    overflowWrap: "anywhere",
                  }}
                >
                  {item.name}
                </Typography>

                <Typography
                  sx={{
                    mt: 0.4,
                    fontWeight: 550,
                    fontSize: 11.5,
                  }}
                >
                  Qty {item.quantity} × {formatPrice(item.price)}
                </Typography>
              </Box>

              <Typography
                sx={{
                  fontSize: 13.5,
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {formatPrice(
                  Number(item.price || 0) * Number(item.quantity || 0),
                )}
              </Typography>
            </Box>
          ))}
        </Stack>

        <Divider sx={{ borderColor: "rgba(255,255,255,0.25)" }} />

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Typography
            sx={{
              fontSize: 13.5,
              fontWeight: 800,
              color: "#fff",
            }}
          >
            Total amount
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: 21, sm: 23 },
              fontWeight: 900,
              color: "#fff",
              whiteSpace: "nowrap",
            }}
          >
            {formatPrice(subtotal)}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );

  const renderDetailItem = ({ icon, label, value, gridColumn }) => (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 1,
        border: "1px solid",
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        minWidth: 0,
        gridColumn,
      }}
    >
      <Box sx={iconContainerSx}>{icon}</Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={detailLabelSx}>{label}</Typography>
        <Typography sx={detailValueSx}>{value}</Typography>
      </Box>
    </Box>
  );

  const renderOrderDetails = () => (
    <Box>
      <Typography sx={{ ...sectionLabelSx, mb: 1 }}>Order details</Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 1,
        }}
      >
        {renderDetailItem({
          icon: isDineIn ? <Utensils size={18} /> : <ShoppingBag size={18} />,
          label: "Order type",
          value: isDineIn ? "Dine-in" : "Takeout",
        })}

        {isDineIn &&
          renderDetailItem({
            icon: <MapPin size={18} />,
            label: "Table number",
            value: orderDetails?.tableNumber || "Not specified",
          })}

        {renderDetailItem({
          icon: isEwallet ? <CreditCard size={18} /> : <Wallet size={18} />,
          label: "Payment method",
          value: isEwallet ? "Demo e-wallet" : "Cash",
          gridColumn: isDineIn ? "1 / -1" : "auto",
        })}
      </Box>
    </Box>
  );

  const renderPaymentInstructions = () => (
    <Stack spacing={1.5}>
      <Box
        sx={{
          ...cardSx,
          backgroundColor: "primary.main",
        }}
      >
        <Stack spacing={1.5}>
          <Stack direction="row" sx={{ alignItems: "center" }} spacing={1.25}>
            <Box
              sx={{
                ...iconContainerSx,
                width: 38,
                height: 38,
                minWidth: 38,
                backgroundColor: "background.paper",
                color: "text.primary",
              }}
            >
              <Wallet size={19} />
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  ...sectionLabelSx,
                  fontSize: 10,
                  letterSpacing: 0.5,
                  color: "#172033",
                }}
              >
                Demo e-wallet account
              </Typography>

              <Typography
                sx={{
                  mt: 0.2,
                  fontSize: 15,
                  fontWeight: 900,
                  color: "#fff",
                }}
              >
                FoodStore Demo
              </Typography>
            </Box>
          </Stack>

          <Box
            sx={{
              p: 1.5,
              borderRadius: 1,
              backgroundColor: "background.paper",
            }}
          >
            <Typography sx={detailLabelSx}>Account number</Typography>

            <Typography
              sx={{
                mt: 0.5,
                fontSize: { xs: 18, sm: 20 },
                fontWeight: 900,
                letterSpacing: 0.4,
                color: "text.primary",
              }}
            >
              09123456789
            </Typography>
          </Box>

          <Box
            sx={{
              p: 1.5,
              borderRadius: 1,
              backgroundColor: "background.paper",
              color: "text.primary",
            }}
          >
            <Typography
              sx={{
                ...detailLabelSx,
              }}
            >
              Amount to pay
            </Typography>

            <Typography
              sx={{
                mt: 0.5,
                fontSize: { xs: 22, sm: 24 },
                fontWeight: 900,
                lineHeight: 1.2,
              }}
            >
              {formatPrice(subtotal)}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Alert
        severity="info"
        icon={<Info size={18} />}
        sx={{
          borderRadius: 1,
          alignItems: "flex-start",
          "& .MuiAlert-message": {
            fontSize: 11,
            lineHeight: 1.5,
          },
        }}
      >
        This is a simulated payment for testing. No real money will be
        transferred.
      </Alert>

      <Box>
        <Typography
          sx={{
            fontSize: 13,
            fontWeight: 900,
            color: "text.primary",
            mb: 1,
          }}
        >
          Payment verification
        </Typography>

        <TextField
          label="Demo payment code"
          value={paymentCode}
          onChange={(event) => {
            setPaymentCode(event.target.value.replace(/\D/g, "").slice(0, 6));
            setError("");
          }}
          placeholder="Enter 6-digit code"
          size="small"
          fullWidth
          
          sx={{
            "& .MuiOutlinedInput-root": {
              borderRadius: 1,
            },
            inputProps: {
            maxLength: 6,
            inputMode: "numeric",
          }
          }}
        />
      </Box>
    </Stack>
  );

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      fullScreen={isMobile}
      slotProps={{
        paper: {
          sx: {
            m: { xs: 0, sm: 2 },
            width: { xs: "100%", sm: "calc(100% - 32px)" },
            maxWidth: { xs: "100%", sm: 560 },
            height: { xs: "100%", sm: 650 },
            maxHeight: { xs: "100%", sm: "calc(100% - 32px)" },
            borderRadius: { xs: 0, sm: 1 },
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          },
        },
      }}
    >
      <DialogContent
        sx={{
          p: { xs: 2, sm: 2.5 },
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
          height: "100%",
          overflow: "hidden",
        }}
      >
        {/* Compact header */}
        <Box
          sx={{
            flexShrink: 0,
            pb: 1,
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          {isEwallet ? (
            renderStepIndicator()
          ) : (
            <Stack
              direction="row"
              sx={{ alignItems: "center", p: 0.5 }}
              spacing={1}
            >
              <Box
                sx={{
                  ...iconContainerSx,
                  width: 42,
                  height: 42,
                  minWidth: 42,
                  backgroundColor: "primary.main",
                  color: "#fff",
                }}
              >
                <CheckCircle2 size={20} />
              </Box>

              <Box>
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 900,
                    color: "text.primary",
                    lineHeight: 1.25,
                  }}
                >
                  Review your order
                </Typography>

                <Typography
                  sx={{
                    mt: 0.2,
                    fontSize: 10,
                    color: "text.secondary",
                    lineHeight: 1.25,
                  }}
                >
                  Check the details before confirming.
                </Typography>
              </Box>
            </Stack>
          )}
        </Box>

        {/* Scrollable content area */}
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            py: 1.5,
            pr: 0.25,
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            "&::-webkit-scrollbar": {
              display: "none",
              width: 0,
              height: 0,
            },
          }}
        >
          {step === 0 ? (
            <Stack spacing={1.75}>
              {renderOrderSummary()}
              {renderOrderDetails()}
            </Stack>
          ) : (
            <Stack spacing={1.75}>{renderPaymentInstructions()}</Stack>
          )}

          {error && (
            <Alert
              severity="error"
              sx={{
                mt: 1.5,
                borderRadius: 1,
                fontSize: 12,
              }}
            >
              {error}
            </Alert>
          )}

          {loading && (
            <Alert
              severity="info"
              sx={{
                mt: 1.5,
                borderRadius: 1,
                fontSize: 12,
              }}
            >
              {isEwallet
                ? "Verifying payment and placing your order..."
                : "Placing your order..."}
            </Alert>
          )}
        </Box>

        {/* Fixed footer */}
        <Box
          sx={{
            flexShrink: 0,
            pt: 1.25,
            mt: 0.25,
            borderTop: "1px solid",
            borderColor: "divider",
            backgroundColor: "background.paper",
          }}
        >
          {/* Back and Next / Confirm buttons */}
          <Stack direction="row" spacing={1}>
            <Button
              fullWidth
              variant="outlined"
              color="inherit"
              onClick={
                step === 1
                  ? () => {
                      setStep(0);
                      setPaymentCode("");
                      setError("");
                    }
                  : handleClose
              }
              disabled={loading}
              startIcon={step === 1 ? <ArrowLeft size={16} /> : null}
              sx={{
                minHeight: 42,
                textTransform: "none",
                fontWeight: 800,
                borderRadius: 1,
              }}
            >
              Back
            </Button>

            <Button
              fullWidth
              variant="contained"
              onClick={step === 1 ? handleVerifyPayment : handleNext}
              disabled={loading || (step === 1 && paymentCode.trim() === "")}
              endIcon={
                loading ? null : step === 1 ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <ArrowRight size={16} />
                )
              }
              sx={{
                minHeight: 42,
                textTransform: "none",
                fontWeight: 900,
                borderRadius: 1,
              }}
            >
              {loading
                ? "Processing..."
                : step === 1
                  ? "I've paid"
                  : isEwallet
                    ? "Next"
                    : "Confirm order"}
            </Button>
          </Stack>

          {/* Change payment method button */}
          <Button
            fullWidth
            onClick={handleChangePaymentMethod}
            disabled={loading}
            color="inherit"
            sx={{
              mt: 0.75,
              minHeight: 36,
              textTransform: "none",
              fontSize: 12,
              fontWeight: 800,
              borderRadius: 1,
            }}
          >
            Change payment method
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
