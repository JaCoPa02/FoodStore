import { Box, Button, Dialog, Divider, Stack, Typography } from "@mui/material";

import { useState } from "react";

import {
  CheckCircle2,
  Printer,
  UserRound,
  Phone,
  ShoppingBag,
  CreditCard,
  Table2,
  ReceiptText,
  Copy,
} from "lucide-react";

/* -------------------------------------------
   Receipt information row
-------------------------------------------- */

function ReceiptRow({ label, value }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 1.5,
        py: 0.65,
      }}
    >
      <Typography
        className="receipt-muted"
        sx={{
          fontSize: 13,
          lineHeight: 1.5,
          color: "text.secondary",
          flexShrink: 0,
        }}
      >
        {label}
      </Typography>

      <Typography
        sx={{
          minWidth: 0,
          fontSize: 13,
          lineHeight: 1.5,
          fontWeight: 800,
          color: "text.primary",
          textAlign: "right",
          overflowWrap: "anywhere",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}

/* -------------------------------------------
   Customer detail card
-------------------------------------------- */

function CustomerDetail({ icon, label, value }) {
  return (
    <Box
      className="receipt-customer-detail"
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 1.25,
        minWidth: 0,
        p: 1.25,
        borderRadius: 1.5,
        backgroundColor: "background.paper",
        border: "1px solid",
        borderColor: "divider",
      }}
    >
      <Box
        className="receipt-customer-icon"
        sx={{
          flexShrink: 0,
          width: 32,
          height: 32,
          display: "grid",
          placeItems: "center",
          borderRadius: 1,
          color: "primary.main",
          backgroundColor: "action.hover",
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          className="receipt-muted"
          sx={{
            fontSize: 11,
            fontWeight: 700,
            lineHeight: 1.4,
            color: "text.secondary",
            mb: 0.35,
          }}
        >
          {label}
        </Typography>

        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 800,
            lineHeight: 1.45,
            color: "text.primary",
            overflowWrap: "anywhere",
          }}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

/* -------------------------------------------
   Receipt dialog
-------------------------------------------- */

export default function ReceiptDialog({ open, receipt, onClose, formatPrice }) {
  if (!receipt) return null;

  const { result, details = {}, cart = [], subtotal = 0 } = receipt;

  const trackingToken = result?.trackingToken;

  const [copyMessage, setCopyMessage] = useState("");

  const handleCopyTrackingToken = async () => {
    if (!trackingToken) return;

    try {
      await navigator.clipboard.writeText(trackingToken);
      setCopyMessage("Tracking token copied!");
    } catch {
      setCopyMessage("Unable to copy. Please copy the token manually.");
    }
  };

  const orderCode =
    result?.orderCode || result?.code || result?.id || "Order confirmed";

  const orderType = details.orderType === "DINE_IN" ? "Dine-in" : "Takeout";

  const paymentMethod =
    details.paymentMethod === "EWALLET" ? "Demo e-wallet" : "Cash";

  const totalItems = cart.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );

  /* -------------------------------------------
     Print receipt only
  -------------------------------------------- */

  const handlePrintReceipt = () => {
    const receiptElement = document.getElementById("foodstore-receipt");

    if (!receiptElement) {
      window.print();
      return;
    }

    const printWindow = window.open("", "_blank", "width=800,height=900");

    if (!printWindow) {
      alert("Please allow pop-ups to print your receipt.");
      return;
    }

    const receiptHTML = receiptElement.outerHTML;

    const copiedLinks = Array.from(
      document.querySelectorAll('link[rel="stylesheet"]'),
    )
      .map((link) => {
        return `<link rel="stylesheet" href="${link.href}" />`;
      })
      .join("\n");

    const copiedStyles = Array.from(document.querySelectorAll("style"))
      .map((style) => style.innerHTML)
      .join("\n");

    const printStyles = `
      * {
        box-sizing: border-box;
      }

      html,
      body {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        background: #ffffff !important;
        color: #111827 !important;
        font-family: Arial, Helvetica, sans-serif !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      body {
        padding: 12mm !important;
      }

      #foodstore-receipt {
        display: block !important;
        width: 100% !important;
        max-width: 680px !important;
        height: auto !important;
        max-height: none !important;
        min-height: 0 !important;
        margin: 0 auto !important;
        padding: 0 !important;
        overflow: visible !important;
        position: static !important;
        background: #ffffff !important;
        color: #111827 !important;
      }

      #foodstore-receipt,
      #foodstore-receipt * {
        max-height: none !important;
        overflow: visible !important;
        color: #111827 !important;
        box-shadow: none !important;
        text-shadow: none !important;
      }

      #foodstore-receipt .MuiTypography-root {
        color: #111827 !important;
      }

      #foodstore-receipt .receipt-muted {
        color: #6b7280 !important;
      }

      /* Customer details container */
      #foodstore-receipt .receipt-card {
        background: #f3f4f6 !important;
        background-color: #f3f4f6 !important;
        border: 1px solid #d1d5db !important;
        border-color: #d1d5db !important;
      }

      /* Customer detail cards */
      #foodstore-receipt .receipt-customer-detail {
        background: #ffffff !important;
        background-color: #ffffff !important;
        border: 1px solid #d1d5db !important;
        border-color: #d1d5db !important;
      }

      /* Customer detail icon backgrounds */
      #foodstore-receipt .receipt-customer-icon {
        background: #e5e7eb !important;
        background-color: #e5e7eb !important;
        color: #2563eb !important;
      }

      #foodstore-receipt .receipt-customer-icon svg {
        color: #2563eb !important;
      }

      /* Order item cards */
      #foodstore-receipt .receipt-item {
        background: #ffffff !important;
        background-color: #ffffff !important;
        border: 1px solid #e5e7eb !important;
        border-color: #e5e7eb !important;
      }

      /* Total section */
      #foodstore-receipt .receipt-total {
        background: #f3f4f6 !important;
        background-color: #f3f4f6 !important;
        border: 1px solid #e5e7eb !important;
      }

      #foodstore-receipt .MuiDivider-root {
        border-color: #d1d5db !important;
      }

      #foodstore-receipt svg {
        color: #111827 !important;
      }

      #foodstore-receipt .receipt-customer-icon svg {
        color: #2563eb !important;
      }

      @page {
        size: auto;
        margin: 0;
      }

      @media print {
        html,
        body {
          width: 100% !important;
          height: auto !important;
          overflow: visible !important;
        }

        body {
          padding: 12mm !important;
        }

        #foodstore-receipt {
          page-break-inside: auto !important;
          break-inside: auto !important;
        }

        .receipt-card,
        .receipt-customer-detail,
        .receipt-item,
        .receipt-total {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }

        #foodstore-receipt * {
          transform: none !important;
        }
      }
    `;

    printWindow.document.open();

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />

          <title>FoodStore Receipt - ${orderCode}</title>

          ${copiedLinks}

          <style>
            ${copiedStyles}
          </style>

          <style>
            ${printStyles}
          </style>
        </head>

        <body>
          ${receiptHTML}
        </body>
      </html>
    `);

    printWindow.document.close();

    /*
      Print only once after the print window has loaded.
      This avoids the previous double-print issue.
    */
    printWindow.onload = () => {
      printWindow.focus();

      setTimeout(() => {
        printWindow.print();
      }, 300);
    };
  };

  const sectionHeadingSx = {
    display: "flex",
    alignItems: "center",
    gap: 1,
    fontSize: 13,
    fontWeight: 900,
    lineHeight: 1.4,
    color: "text.primary",
    letterSpacing: 0.2,
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      scroll="paper"
      slotProps={{
        paper: {
          sx: {
            width: "min(94vw, 560px)",
            height: "min(88dvh, 760px)",
            maxHeight: "88dvh",
            m: { xs: 1, sm: 2 },
            borderRadius: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            backgroundColor: "background.paper",

            /* Hide dialog scrollbar */
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": {
              display: "none",
            },
          },
        },
      }}
      sx={{
        "& .MuiDialog-paper": {
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": {
            display: "none",
          },
        },
      }}
    >
      {/* Compact centered success header */}
      <Box
        sx={{
          flexShrink: 0,
          px: { xs: 2, sm: 2.5 },
          py: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 0.75,
        }}
      >
        <Typography
          sx={{
            fontSize: { xs: 19, sm: 21 },
            fontWeight: 900,
            lineHeight: 1.3,
            letterSpacing: -0.3,
          }}
        >
          Order successful!
        </Typography>

        <Typography
          sx={{
            fontSize: 13,
            lineHeight: 1.5,
            color: "text.secondary",
          }}
        >
          Your order has been placed.
        </Typography>
      </Box>

      <Divider />

      {/* Scrollable receipt content */}
      <Box
        sx={{
          flex: "1 1 0",
          minHeight: 0,
          overflowY: "auto",
          overscrollBehavior: "contain",
          px: { xs: 2, sm: 2.5 },
          py: 2,

          /* Hide scrollbar but keep scrolling */
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          "&::-webkit-scrollbar": {
            display: "none",
            width: 0,
            height: 0,
          },
        }}
      >
        {/* Printable receipt */}
        <Box
          id="foodstore-receipt"
          sx={{
            width: "100%",
            color: "text.primary",
            backgroundColor: "background.paper",
          }}
        >
          {/* Receipt title */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              mb: 2,
              pb: 1.5,
              borderBottom: "1px dashed",
              borderColor: "divider",
            }}
          >
            <Box>
              <Typography
                sx={{
                  fontSize: 17,
                  fontWeight: 900,
                  letterSpacing: -0.3,
                  lineHeight: 1.3,
                }}
              >
                FoodStore
              </Typography>

              <Typography
                className="receipt-muted"
                sx={{
                  mt: 0.3,
                  fontSize: 11,
                  color: "text.secondary",
                }}
              >
                Order receipt
              </Typography>
            </Box>

            <Box sx={{ textAlign: "right", minWidth: 0 }}>
              <Typography
                className="receipt-muted"
                sx={{
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: 0.7,
                  color: "text.secondary",
                }}
              >
                ORDER CODE
              </Typography>

              <Typography
                sx={{
                  mt: 0.3,
                  fontSize: 14,
                  fontWeight: 900,
                  overflowWrap: "anywhere",
                }}
              >
                {orderCode}
              </Typography>
            </Box>
          </Box>

          {/* Guest tracking credentials - excluded from printed receipt */}
          {trackingToken && (
            <Box
              sx={{
                mt: 2,
                p: 2,
                border: "1px solid",
                borderColor: "primary.main",
                borderRadius: 1.5,
                backgroundColor: "action.hover",
              }}
            >
              <Typography sx={{ fontWeight: 900, fontSize: 14 }}>
                Your Order Tracking Token
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.75, mb: 1.5 }}
              >
                Keep this token private. You need it together with your order
                code to track this guest order on another device.
              </Typography>

              <Box
                sx={{
                  p: 1.25,
                  borderRadius: 1,
                  backgroundColor: "background.paper",
                  border: "1px solid",
                  borderColor: "divider",
                  overflowWrap: "anywhere",
                  fontFamily: "monospace",
                  fontSize: 12,
                  fontWeight: 700,
                  userSelect: "all",
                }}
              >
                {trackingToken}
              </Box>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<Copy size={16} />}
                onClick={handleCopyTrackingToken}
                sx={{ mt: 1.5, fontWeight: 800 }}
              >
                Copy tracking token
              </Button>

              {copyMessage && (
                <Typography
                  variant="caption"
                  color="success.main"
                  sx={{ display: "block", mt: 1 }}
                >
                  {copyMessage}
                </Typography>
              )}
            </Box>
          )}

          {/* Customer details */}
          <Box
            className="receipt-card"
            sx={{
              p: 1.5,
              mb: 2,
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 1.5,
              backgroundColor: "action.hover",
            }}
          >
            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                gap: 1,
                mb: 1.25,
              }}
            >
              <UserRound size={17} />

              <Typography sx={sectionHeadingSx}>Customer details</Typography>
            </Stack>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 1,
              }}
            >
              <CustomerDetail
                icon={<UserRound size={16} />}
                label="Customer"
                value={details.customerName || "Guest"}
              />

              <CustomerDetail
                icon={<Phone size={16} />}
                label="Contact"
                value={details.contactNumber || "Not provided"}
              />

              <CustomerDetail
                icon={<ShoppingBag size={16} />}
                label="Order type"
                value={orderType}
              />

              {details.orderType === "DINE_IN" && (
                <CustomerDetail
                  icon={<Table2 size={16} />}
                  label="Table number"
                  value={details.tableNumber || "—"}
                />
              )}

              <CustomerDetail
                icon={<CreditCard size={16} />}
                label="Payment"
                value={paymentMethod}
              />
            </Box>
          </Box>

          {/* Order items */}
          <Box sx={{ mb: 2 }}>
            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                mb: 1.25,
              }}
            >
              <Stack
                direction="row"
                sx={{
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <ReceiptText size={17} />

                <Typography sx={sectionHeadingSx}>Order items</Typography>
              </Stack>

              <Typography
                className="receipt-muted"
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "text.secondary",
                }}
              >
                {totalItems} item{totalItems === 1 ? "" : "s"}
              </Typography>
            </Stack>

            {/* Items header */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) auto",
                gap: 2,
                px: 1.5,
                py: 1,
                borderRadius: 1,
                backgroundColor: "action.hover",
              }}
            >
              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: 0.5,
                  color: "text.secondary",
                }}
              >
                ITEM
              </Typography>

              <Typography
                sx={{
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: 0.5,
                  color: "text.secondary",
                  textAlign: "right",
                }}
              >
                AMOUNT
              </Typography>
            </Box>

            <Stack spacing={0.75} sx={{ mt: 0.75 }}>
              {cart.map((item, index) => {
                const quantity = Number(item.quantity || 0);
                const price = Number(item.price || 0);
                const itemTotal = quantity * price;

                return (
                  <Box
                    className="receipt-item"
                    key={item.cartItemId ?? item.id ?? index}
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1fr) auto",
                      alignItems: "center",
                      gap: 2,
                      px: 1.5,
                      py: 1.25,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 1.25,
                      backgroundColor: "background.paper",
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: 14,
                          fontWeight: 800,
                          lineHeight: 1.45,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {item.name}
                      </Typography>

                      <Typography
                        className="receipt-muted"
                        sx={{
                          mt: 0.35,
                          fontSize: 12,
                          lineHeight: 1.5,
                          color: "text.secondary",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {quantity} × {formatPrice(price)}
                      </Typography>

                      {item.type === "BUNDLE" &&
                        item.bundleItems?.length > 0 && (
                          <Stack spacing={0.25} sx={{ mt: 0.75 }}>
                            {item.bundleItems.map((bundleItem) => (
                              <Typography
                                key={bundleItem.id}
                                className="receipt-muted"
                                sx={{
                                  fontSize: 11,
                                  lineHeight: 1.4,
                                  color: "text.secondary",
                                }}
                              >
                                {Number(bundleItem.quantity || 0) * quantity} ×{" "}
                                {bundleItem.item?.name}
                              </Typography>
                            ))}
                          </Stack>
                        )}
                    </Box>

                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 900,
                        whiteSpace: "nowrap",
                        textAlign: "right",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatPrice(itemTotal)}
                    </Typography>
                  </Box>
                );
              })}
            </Stack>
          </Box>

          {/* Totals */}
          <Box
            sx={{
              pt: 1.5,
              borderTop: "1px dashed",
              borderColor: "divider",
            }}
          >
            <ReceiptRow label="Subtotal" value={formatPrice(subtotal)} />

            <Box
              className="receipt-total"
              sx={{
                mt: 1,
                p: 1.5,
                borderRadius: 1.5,
                backgroundColor: "action.hover",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 900,
                    letterSpacing: 0.4,
                  }}
                >
                  TOTAL
                </Typography>

                <Typography
                  className="receipt-muted"
                  sx={{
                    mt: 0.25,
                    fontSize: 11,
                    color: "text.secondary",
                  }}
                >
                  {totalItems} item{totalItems === 1 ? "" : "s"}
                </Typography>
              </Box>

              <Typography
                sx={{
                  fontSize: 22,
                  fontWeight: 900,
                  lineHeight: 1.3,
                  color: "primary.main",
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatPrice(subtotal)}
              </Typography>
            </Box>
          </Box>

          {/* Thank you message */}
          <Box
            sx={{
              mt: 2,
              pt: 1.5,
              borderTop: "1px dashed",
              borderColor: "divider",
              textAlign: "center",
            }}
          >
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 800,
                lineHeight: 1.5,
              }}
            >
              Thank you for ordering from FoodStore!
            </Typography>

            <Typography
              className="receipt-muted"
              sx={{
                mt: 0.35,
                fontSize: 11,
                color: "text.secondary",
              }}
            >
              Please keep this receipt for your reference.
            </Typography>
          </Box>
        </Box>
      </Box>

      <Divider />

      {/* Dialog buttons - outside printable receipt */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          flexShrink: 0,
          p: { xs: 1.5, sm: 2 },
          backgroundColor: "background.paper",
        }}
      >
        <Button
          fullWidth
          variant="outlined"
          color="inherit"
          startIcon={<Printer size={17} />}
          onClick={handlePrintReceipt}
          sx={{
            minHeight: 44,
            borderRadius: 1.5,
            fontSize: 13,
            fontWeight: 800,
            textTransform: "none",
            borderColor: "divider",
          }}
        >
          Print receipt
        </Button>

        <Button
          fullWidth
          variant="contained"
          onClick={onClose}
          sx={{
            minHeight: 44,
            borderRadius: 1.5,
            fontSize: 13,
            fontWeight: 900,
            textTransform: "none",
            boxShadow: "none",
            "&:hover": {
              boxShadow: "none",
            },
          }}
        >
          Back to products
        </Button>
      </Stack>
    </Dialog>
  );
}
