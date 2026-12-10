import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  UserRound,
  Phone,
  CreditCard,
  Utensils,
  ReceiptText,
  PlusCircle,
} from "lucide-react";

import { productApi } from "../../../services/api";
import { createOrder } from "../../../services/staffService";

import sanitizeError from "../../../utils/sanitizeError";

const INITIAL_FORM = {
  customerName: "",
  contactNumber: "",
  orderType: "TAKEOUT",
  tableNumber: "",
  paymentMethod: "CASH",
  items: [],
};

function SectionHeader({ icon: Icon, title, description, action }) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ mb: 2.5, alignItems: "center", justifyContent: "space-between" }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: "11px",
            bgcolor: "action.hover",
            color: "primary.main",
          }}
        >
          <Icon size={19} />
        </Box>

        <Box>
          <Typography sx={{
            fontWeight: 800
          }}>{title}</Typography>
          {description && (
            <Typography variant="caption" color="text.secondary">
              {description}
            </Typography>
          )}
        </Box>
      </Stack>

      {action}
    </Stack>
  );
}

function SummaryRow({ label, value }) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        alignItems: "center",
        justifyContent: "space-between"
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{
        fontWeight: 700,
        textAlign: "right"
      }}>
        {value}
      </Typography>
    </Stack>
  );
}

export default function StaffCreateOrderPage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [form, setForm] = useState(INITIAL_FORM);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdOrderCode, setCreatedOrderCode] = useState(null);
  const [createdPickupCode, setCreatedPickupCode] = useState(null);

  useEffect(() => {
    setLoadingProducts(true);

    productApi
      .getProducts()
      .then((data) =>
        setProducts(Array.isArray(data) ? data : data?.content ?? []),
      )
      .catch(() => setProductsError("Unable to load products."))
      .finally(() => setLoadingProducts(false));
  }, []);

  const selectedItems = useMemo(
    () =>
      form.items
        .filter((item) => item.productId)
        .map((item) => {
          const product = products.find(
            (p) => String(p.id) === String(item.productId),
          );

          return {
            ...item,
            product,
            quantity: Math.max(1, Number(item.quantity) || 1),
          };
        }),
    [form.items, products],
  );

  const totalQuantity = selectedItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const handleChange = (field) => (event) => {
    setForm((prev) => ({
      ...prev,
      [field]: event.target.value,
    }));
  };

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { productId: "", quantity: 1 }],
    }));
  };

  const removeItem = (index) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleItemChange = (index, field) => (event) => {
    setForm((prev) => {
      const items = [...prev.items];

      items[index] = {
        ...items[index],
        [field]: event.target.value,
      };

      return { ...prev, items };
    });
  };

  const updateQuantity = (index, amount) => {
    setForm((prev) => {
      const items = [...prev.items];
      const currentQuantity = Number(items[index].quantity) || 1;

      items[index] = {
        ...items[index],
        quantity: Math.max(1, currentQuantity + amount),
      };

      return { ...prev, items };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    const payload = {
      customerName: form.customerName.trim(),
      contactNumber: form.contactNumber.trim() || null,
      orderType: form.orderType,
      tableNumber:
        form.orderType === "DINE_IN" ? form.tableNumber.trim() || null : null,
      paymentMethod: form.paymentMethod,
      items: form.items
        .filter((item) => item.productId)
        .map((item) => ({
          productId: Number(item.productId),
          quantity: Math.max(1, Number(item.quantity) || 1),
        })),
    };

    if (!payload.customerName) {
      setSubmitError("Customer name is required.");
      return;
    }

    if (payload.items.length === 0) {
      setSubmitError("Please add at least one product to the order.");
      return;
    }

    if (form.orderType === "DINE_IN" && !payload.tableNumber) {
      setSubmitError("Table number is required for dine-in orders.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await createOrder(payload);
      setCreatedOrderCode(result.orderCode);
      setCreatedPickupCode(result.pickupCode);
    } catch (err) {
      setSubmitError(sanitizeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDone = () => {
    setCreatedOrderCode(null);
    setCreatedPickupCode(null);
    navigate("/staff/orders", { replace: true });
  };

  const handleCreateAnother = () => {
    setForm(INITIAL_FORM);
    setSubmitError("");
    setCreatedOrderCode(null);
    setCreatedPickupCode(null);
  };

  if (loadingProducts) {
    return (
      <Box
        sx={{
          minHeight: 300,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <CircularProgress size={30} />
        <Typography variant="body2" color="text.secondary">
          Loading products...
        </Typography>
      </Box>
    );
  }

  if (productsError) {
    return (
      <Box sx={{ py: 4, maxWidth: 600, mx: "auto" }}>
        <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
          {productsError}
        </Alert>

        <Button
          variant="outlined"
          startIcon={<ArrowLeft size={17} />}
          onClick={() => navigate("/staff/orders")}
          sx={{ textTransform: "none", borderRadius: "9px" }}
        >
          Back to Orders
        </Button>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        minWidth: 0,
        maxWidth: 1180,
        mx: "auto",
        py: { xs: 2, sm: 3 },
      }}
    >
      {createdOrderCode ? (
        /* Order created success screen */
        <Box
          sx={{
            maxWidth: 560,
            mx: "auto",
            py: { xs: 3, sm: 6 },
          }}
        >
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
                width: 68,
                height: 68,
                mx: "auto",
                mb: 2.5,
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                bgcolor: "success.main",
                color: "common.white",
              }}
            >
              <CheckCircle2 size={34} />
            </Box>

            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
              }}
            >
              Order Created Successfully
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              The counter order has been created and confirmed — it is now in
              the kitchen queue.
            </Typography>

            <Box
              sx={{
                mt: 3,
                p: 2.5,
                borderRadius: "12px",
                bgcolor: "action.hover",
              }}
            >
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontWeight: 700,
                }}
              >
                ORDER CODE
              </Typography>

              <Typography
                variant="h5"
                color="primary.main"
                sx={{ mt: 0.5, overflowWrap: "anywhere", fontWeight: 800 }}
              >
                {createdOrderCode}
              </Typography>
            </Box>

            {createdPickupCode ? (
              <Box
                sx={{
                  mt: 2,
                  p: 2.5,
                  borderRadius: "12px",
                  bgcolor: "action.hover",
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  PICKUP CODE
                </Typography>

                <Typography
                  variant="h5"
                  color="primary.main"
                  sx={{ mt: 0.5, overflowWrap: "anywhere", fontWeight: 800 }}
                >
                  {createdPickupCode}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ mt: 1, fontSize: 12 }}
                >
                  Give this 6-digit code to the customer to present at pickup.
                </Typography>
              </Box>
            ) : null}

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ mt: 3 }}
            >
              <Button
                fullWidth
                variant="outlined"
                onClick={handleDone}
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
                onClick={handleCreateAnother}
                sx={{
                  minHeight: 44,
                  borderRadius: "9px",
                  textTransform: "none",
                  fontWeight: 700,
                }}
              >
                Create Another Order
              </Button>
            </Stack>
          </Paper>
        </Box>
      ) : (
        <>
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
                Create Counter Order
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Create an order for a customer at the counter.
              </Typography>
            </Box>
          </Stack>

          {submitError && (
            <Alert
              severity="error"
              onClose={() => setSubmitError("")}
              sx={{ mb: 2.5, borderRadius: "10px" }}
            >
              {submitError}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  lg: "minmax(0, 1fr) 320px",
                },
                gap: 2.5,
                alignItems: "start",
              }}
            >
              {/* Main form */}
              <Stack spacing={2.5} sx={{ minWidth: 0 }}>
                {/* Customer details */}
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    border: 1,
                    borderColor: "divider",
                    borderRadius: "14px",
                  }}
                >
                  <SectionHeader
                    icon={UserRound}
                    title="Customer Details"
                    description="Enter the customer's information."
                  />

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, minmax(0, 1fr))",
                      },
                      gap: 2,
                    }}
                  >
                    <TextField
                      fullWidth
                      label="Customer Name"
                      name="customerName"
                      value={form.customerName}
                      onChange={handleChange("customerName")}
                      required
                    />

                    <TextField
                      fullWidth
                      label="Contact Number"
                      name="contactNumber"
                      value={form.contactNumber}
                      onChange={handleChange("contactNumber")}
                      placeholder="Optional"
                      slotProps={{
                        input: {
                          startAdornment: (
                            <Box
                              sx={{
                                mr: 1,
                                display: "flex",
                                color: "text.secondary",
                              }}
                            >
                              <Phone size={17} />
                            </Box>
                          ),
                        },
                      }}
                    />
                  </Box>
                </Paper>

                {/* Order settings */}
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    border: 1,
                    borderColor: "divider",
                    borderRadius: "14px",
                  }}
                >
                  <SectionHeader
                    icon={Utensils}
                    title="Order Type & Payment"
                    description="Choose how the customer will receive and pay for the order."
                  />

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        sm: "repeat(2, minmax(0, 1fr))",
                      },
                      gap: 2,
                    }}
                  >
                    <TextField
                      select
                      fullWidth
                      label="Order Type"
                      value={form.orderType}
                      onChange={handleChange("orderType")}
                    >
                      <MenuItem value="TAKEOUT">Takeout</MenuItem>
                      <MenuItem value="DINE_IN">Dine-In</MenuItem>
                    </TextField>

                    <TextField
                      select
                      fullWidth
                      label="Payment Method"
                      value={form.paymentMethod}
                      onChange={handleChange("paymentMethod")}
                    >
                      <MenuItem value="CASH">Cash</MenuItem>
                      <MenuItem value="EWALLET">E-Wallet</MenuItem>
                    </TextField>

                    {form.orderType === "DINE_IN" && (
                      <TextField
                        fullWidth
                        label="Table Number"
                        name="tableNumber"
                        type="number"
                        value={form.tableNumber}
                        onChange={handleChange("tableNumber")}
                        required
                        slotProps={{
                          htmlInput: { min: 1 },
                        }}
                      />
                    )}
                  </Box>

                  <Box
                    sx={{
                      mt: 2,
                      p: 1.5,
                      borderRadius: "10px",
                      bgcolor: "action.hover",
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {form.orderType === "DINE_IN"
                        ? "This order is for dine-in. A table number is required."
                        : "This order is for takeout. No table number is needed."}
                    </Typography>
                  </Box>
                </Paper>

                {/* Order items */}
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    border: 1,
                    borderColor: "divider",
                    borderRadius: "14px",
                    minWidth: 0,
                  }}
                >
                  <SectionHeader
                    icon={ShoppingBag}
                    title="Order Items"
                    description="Select products and set their quantities."
                    action={
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Plus size={16} />}
                        onClick={addItem}
                        sx={{
                          flexShrink: 0,
                          borderRadius: "9px",
                          textTransform: "none",
                          fontWeight: 700,
                        }}
                      >
                        Add Item
                      </Button>
                    }
                  />

                  {form.items.length === 0 ? (
                    <Box
                      sx={{
                        p: { xs: 3, sm: 4 },
                        border: "1px dashed",
                        borderColor: "divider",
                        borderRadius: "12px",
                        textAlign: "center",
                      }}
                    >
                      <ShoppingBag
                        size={28}
                        color="currentColor"
                        style={{ opacity: 0.45 }}
                      />

                      <Typography sx={{ mt: 1, fontWeight: 700 }}>
                        No items added yet
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 0.5, mb: 2 }}
                      >
                        Add products to start building this order.
                      </Typography>

                      <Button
                        variant="contained"
                        startIcon={<Plus size={17} />}
                        onClick={addItem}
                        sx={{
                          borderRadius: "9px",
                          textTransform: "none",
                          fontWeight: 700,
                        }}
                      >
                        Add First Item
                      </Button>
                    </Box>
                  ) : (
                    <Stack spacing={1.5}>
                      {form.items.map((item, index) => {
                        const selectedProduct = products.find(
                          (product) =>
                            String(product.id) === String(item.productId),
                        );

                        return (
                          <Box
                            key={index}
                            sx={{
                              p: 1.75,
                              border: 1,
                              borderColor: "divider",
                              borderRadius: "12px",
                            }}
                          >
                            <Stack
                              direction="row"
                              sx={{
                                mb: 1.5,
                                alignItems: "center",
                                justifyContent: "space-between",
                              }}
                            >
                              <Typography variant="body2" sx={{
                                fontWeight: 800
                              }}>
                                Item {index + 1}
                              </Typography>

                              <Button
                                size="small"
                                color="error"
                                startIcon={<Trash2 size={15} />}
                                onClick={() => removeItem(index)}
                                sx={{
                                  minWidth: 0,
                                  textTransform: "none",
                                  fontWeight: 700,
                                }}
                              >
                                Remove
                              </Button>
                            </Stack>

                            <Box
                              sx={{
                                display: "grid",
                                gridTemplateColumns: {
                                  xs: "minmax(0, 1fr)",
                                  sm: "minmax(0, 1fr) 130px",
                                },
                                gap: 1.5,
                                alignItems: "start",
                              }}
                            >
                              <TextField
                                select
                                fullWidth
                                label="Select Product"
                                value={item.productId}
                                onChange={handleItemChange(index, "productId")}
                              >
                                <MenuItem value="">Select a product</MenuItem>

                                {products.map((product) => (
                                  <MenuItem
                                    key={product.id}
                                    value={String(product.id)}
                                  >
                                    {product.name}
                                  </MenuItem>
                                ))}
                              </TextField>

                              <TextField
                                fullWidth
                                label="Quantity"
                                type="number"
                                value={item.quantity}
                                onChange={handleItemChange(index, "quantity")}
                                slotProps={{
                                  htmlInput: { min: 1, step: 1 },
                                }}
                              />
                            </Box>

                            {selectedProduct && (
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: "block", mt: 1 }}
                              >
                                Selected: {selectedProduct.name}
                              </Typography>
                            )}

                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ mt: 1.5, alignItems: "center" }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                disabled={Number(item.quantity) <= 1}
                                onClick={() => updateQuantity(index, -1)}
                                sx={{
                                  minWidth: 36,
                                  width: 36,
                                  height: 34,
                                  p: 0,
                                }}
                              >
                                <Minus size={15} />
                              </Button>

                              <Typography
                                variant="body2"
                                sx={{
                                  minWidth: 24,
                                  textAlign: "center",
                                  fontWeight: 700,
                                }}
                              >
                                {Math.max(1, Number(item.quantity) || 1)}
                              </Typography>

                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => updateQuantity(index, 1)}
                                sx={{
                                  minWidth: 36,
                                  width: 36,
                                  height: 34,
                                  p: 0,
                                }}
                              >
                                <Plus size={15} />
                              </Button>

                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ ml: 1 }}
                              >
                                Adjust quantity
                              </Typography>
                            </Stack>
                          </Box>
                        );
                      })}
                    </Stack>
                  )}
                </Paper>
              </Stack>

              {/* Order summary */}
              <Stack spacing={2.5} sx={{ minWidth: 0 }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    border: 1,
                    borderColor: "divider",
                    borderRadius: "14px",
                  }}
                >
                  <SectionHeader
                    icon={ReceiptText}
                    title="Order Summary"
                    description="Review the order before submitting."
                  />

                  <Stack spacing={1.5}>
                    <SummaryRow
                      label="Order Type"
                      value={
                        form.orderType === "DINE_IN" ? "Dine-In" : "Takeout"
                      }
                    />

                    <SummaryRow
                      label="Payment"
                      value={
                        form.paymentMethod === "CASH" ? "Cash" : "E-Wallet"
                      }
                    />

                    {form.orderType === "DINE_IN" && (
                      <SummaryRow
                        label="Table Number"
                        value={form.tableNumber || "Not entered"}
                      />
                    )}

                    <Divider />

                    <SummaryRow
                      label="Different Items"
                      value={selectedItems.length}
                    />

                    <SummaryRow label="Total Quantity" value={totalQuantity} />
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Typography
                    variant="subtitle2"
                    sx={{ mb: 1.5, fontWeight: 800 }}
                  >
                    Selected Products
                  </Typography>

                  {selectedItems.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      Your selected products will appear here.
                    </Typography>
                  ) : (
                    <Stack spacing={1.25}>
                      {selectedItems.map((item, index) => (
                        <Stack
                          key={`${item.productId}-${index}`}
                          direction="row"
                          spacing={1}
                          sx={{
                            justifyContent: "space-between",
                          }}
                        >
                          <Typography
                            variant="body2"
                            sx={{ minWidth: 0, overflowWrap: "anywhere" }}
                          >
                            {item.product?.name || "Product"}
                          </Typography>

                          <Chip
                            size="small"
                            label={`× ${item.quantity}`}
                            sx={{ fontWeight: 700, flexShrink: 0 }}
                          />
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Paper>

                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    border: 1,
                    borderColor: "divider",
                    borderRadius: "14px",
                  }}
                >
                  <Typography sx={{ fontWeight: 800 }}>Ready to Create?</Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.75, mb: 2 }}
                  >
                    Review the customer details and selected products before
                    creating this counter order.
                  </Typography>

                  <Button
                    fullWidth
                    type="submit"
                    variant="contained"
                    disabled={submitting || selectedItems.length === 0}
                    startIcon={
                      submitting ? (
                        <CircularProgress size={17} color="inherit" />
                      ) : (
                        <PlusCircle size={17} />
                      )
                    }
                    sx={{
                      minHeight: 46,
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 800,
                    }}
                  >
                    {submitting ? "Creating Order..." : "Create Order"}
                  </Button>

                  <Button
                    fullWidth
                    variant="text"
                    color="inherit"
                    disabled={submitting}
                    onClick={() => navigate("/staff/orders")}
                    sx={{
                      mt: 1,
                      minHeight: 42,
                      borderRadius: "9px",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Cancel
                  </Button>
                </Paper>
              </Stack>
            </Box>
          </form>
        </>
      )}
    </Box>
  );
}
