import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  Plus,
  Pencil,
  ShoppingBag,
  RefreshCw,
  X,
  Image as ImageIcon,
  Delete,
} from "lucide-react";

import {
  createAdminProduct,
  updateAdminProduct,
  deactivateAdminProduct,
  getAdminProducts,
  getAdminCategories,
  createAdminCategory,
} from "../../../services/adminService";

import { formatPrice } from "../../../features/orders/utils/orderFormatters";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 2000;

const EMPTY_FORM = {
  name: "",
  description: "",
  price: "",
  image: null,
  type: "SINGLE",
  categoryId: "",
  available: true,
  removeImage: false,
  bundleItems: [],
};

const PRODUCT_TYPES = [
  { value: "SINGLE", label: "Single Item" },
  { value: "BUNDLE", label: "Bundle" },
];

export default function ProductManagementPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState({});

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageError, setImageError] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);

  const isEditing = editingId !== null;
  const formKey = editingId ?? "new";

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setError("");

    try {
      const data = await getAdminCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const resetForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, bundleItems: [] });
    setCurrentImageUrl(null);
    setPreviewUrl(null);
    setImageError(null);
    setImageInfo(null);
    setSelectedCategory("");
    setNewCategoryName("");
  };

  const openCreateDialog = () => {
    resetForm();
    setError("");
    setSuccess("");
    setOpen(true);
  };

  const openEditDialog = (product) => {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      image: null,
      type: product.type || "SINGLE",
      categoryId: product.category?.id ? String(product.category.id) : "",
      available: product.available !== false,
      removeImage: false,
      bundleItems: (product.bundleItems || []).map((bundleItem) => ({
        productId: String(bundleItem.item?.id ?? ""),
        quantity: String(bundleItem.quantity ?? 1),
      })),
    });

    setCurrentImageUrl(product.imageUrl || null);
    setPreviewUrl(null);
    setImageError(null);
    setImageInfo(null);
    setSelectedCategory(product.category?.name ?? "");
    setNewCategoryName("");
    setError("");
    setSuccess("");
    setOpen(true);
  };

  const closeDialog = () => {
    if (busy[formKey]) return;
    setOpen(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  // ========================================================================
  // BUNDLE ITEM MANAGEMENT
  // ========================================================================

  const addBundleItem = () => {
    const usedIds = new Set(form.bundleItems.map((item) => item.productId));

    const availableProduct = products.find(
      (product) =>
        product.type === "SINGLE" &&
        product.available !== false &&
        !usedIds.has(String(product.id)),
    );

    if (!availableProduct) {
      setError("There are no additional available single products to add.");
      return;
    }

    setError("");

    setForm((previous) => ({
      ...previous,
      bundleItems: [
        ...previous.bundleItems,
        {
          productId: String(availableProduct.id),
          quantity: "1",
        },
      ],
    }));
  };

  const updateBundleItem = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      bundleItems: previous.bundleItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const removeBundleItem = (index) => {
    setForm((previous) => ({
      ...previous,
      bundleItems: previous.bundleItems.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  // ========================================================================
  // IMAGE MANAGEMENT
  // ========================================================================

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;

    setImageError(null);
    setImageInfo(null);

    if (!file) {
      setForm((previous) => ({
        ...previous,
        image: null,
        removeImage: false,
      }));

      setPreviewUrl(null);
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setImageError(
        "Unsupported file type. Only JPEG, PNG, and WEBP images are allowed.",
      );

      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError(
        `File too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Maximum size is 5 MB.`,
      );

      event.target.value = "";
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      if (img.width > MAX_IMAGE_DIMENSION || img.height > MAX_IMAGE_DIMENSION) {
        URL.revokeObjectURL(objectUrl);

        setImageError(
          `Image dimensions (${img.width}x${img.height}px) exceed the maximum of ${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION}px.`,
        );

        setForm((previous) => ({
          ...previous,
          image: null,
        }));

        setPreviewUrl(null);
        return;
      }

      setImageInfo({
        width: img.width,
        height: img.height,
        size: file.size,
      });

      setPreviewUrl(objectUrl);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);

      setImageError("Unable to read the image file. It may be corrupted.");

      setForm((previous) => ({
        ...previous,
        image: null,
      }));

      setPreviewUrl(null);
    };

    img.src = objectUrl;

    setForm((previous) => ({
      ...previous,
      image: file,
      removeImage: false,
    }));
  };

  const handleRemoveImage = () => {
    setForm((previous) => ({
      ...previous,
      image: null,
      removeImage: true,
    }));

    setPreviewUrl(null);
    setImageError(null);
    setImageInfo(null);
  };

  // ========================================================================
  // CATEGORY MANAGEMENT
  // ========================================================================

  const handleCreateNewCategory = async () => {
    if (!newCategoryName.trim()) return;

    setCreatingCategory(true);
    setError("");

    try {
      const created = await createAdminCategory({
        name: newCategoryName.trim(),
        description: "",
      });

      setCategories((previous) => [...previous, created]);
      setSelectedCategory(created.name);

      setForm((previous) => ({
        ...previous,
        categoryId: String(created.id),
      }));

      setNewCategoryName("");
      setSuccess(`Category "${created.name}" created.`);
    } catch (err) {
      setError(err.message || "Unable to create category.");
    } finally {
      setCreatingCategory(false);
    }
  };

  // ========================================================================
  // SUBMIT PRODUCT
  // ========================================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setImageError(null);

    if (form.type === "BUNDLE") {
      if (form.bundleItems.length === 0) {
        setError("A bundle must contain at least one product.");
        return;
      }

      const invalidItem = form.bundleItems.some(
        (item) =>
          !item.productId ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) < 1,
      );

      if (invalidItem) {
        setError(
          "Please select a product and enter a valid quantity for every bundle item.",
        );
        return;
      }

      const selectedIds = form.bundleItems.map((item) => item.productId);

      if (new Set(selectedIds).size !== selectedIds.length) {
        setError("A product cannot be added more than once to a bundle.");
        return;
      }
    }

    setBusy((previous) => ({
      ...previous,
      [formKey]: true,
    }));

    let categoryId = form.categoryId ? Number(form.categoryId) : undefined;

    if (!categoryId && selectedCategory.trim()) {
      const existing = categories.find(
        (category) =>
          category.name.toLowerCase() === selectedCategory.trim().toLowerCase(),
      );

      if (existing) {
        categoryId = existing.id;
      } else {
        try {
          const created = await createAdminCategory({
            name: selectedCategory.trim(),
            description: "",
          });

          setCategories((previous) => [...previous, created]);

          categoryId = created.id;
          setNewCategoryName("");
          setSuccess(`Category "${created.name}" created.`);
        } catch (err) {
          setBusy((previous) => ({
            ...previous,
            [formKey]: false,
          }));

          setError(err.message || "Unable to create category.");
          return;
        }
      }
    }

    const payload = {
      request: {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        type: form.type,
        categoryId,
        available: form.available,
        removeImage: form.removeImage,

        ...(form.type === "BUNDLE"
          ? {
              bundleItems: form.bundleItems.map((item) => ({
                productId: Number(item.productId),
                quantity: Number(item.quantity),
              })),
            }
          : {}),
      },

      image: form.image,
    };

    try {
      if (isEditing) {
        await updateAdminProduct(editingId, payload);
        setSuccess("Product updated successfully.");
      } else {
        await createAdminProduct(payload);
        setSuccess("Product created successfully.");
      }

      setOpen(false);
      resetForm();

      await loadProducts();
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setBusy((previous) => ({
        ...previous,
        [formKey]: false,
      }));
    }
  };

  // ========================================================================
  // DEACTIVATE PRODUCT
  // ========================================================================

  const handleDeactivate = async (product) => {
    if (product.available === false) return;

    const confirmed = window.confirm(
      `Deactivate "${product.name}"? It will no longer be available for ordering.`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    setBusy((previous) => ({
      ...previous,
      [product.id]: true,
    }));

    try {
      await deactivateAdminProduct(product.id);

      setProducts((previous) =>
        previous.map((item) =>
          item.id === product.id ? { ...item, available: false } : item,
        ),
      );

      setSuccess("Product deactivated successfully.");
    } catch (err) {
      setError(err.message || "Unable to deactivate product.");
    } finally {
      setBusy((previous) => ({
        ...previous,
        [product.id]: false,
      }));
    }
  };

  const availableCount = products.filter(
    (product) => product.available !== false,
  ).length;

  const inactiveCount = products.length - availableCount;

  const availableSingleProducts = products.filter(
    (product) => product.type === "SINGLE" && product.available !== false,
  );

  const selectedBundleIds = new Set(
    form.bundleItems.map((item) => item.productId),
  );

  const canAddBundleItem = availableSingleProducts.some(
    (product) => !selectedBundleIds.has(String(product.id)),
  );

  const bundleFormInvalid =
    form.type === "BUNDLE" &&
    (form.bundleItems.length === 0 ||
      form.bundleItems.some(
        (item) =>
          !item.productId ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) < 1,
      ) ||
      new Set(form.bundleItems.map((item) => item.productId)).size !==
        form.bundleItems.length);

  return (
    <Box sx={{ maxWidth: 1440, mx: "auto", pb: 3 }}>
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
              letterSpacing: -0.8,
            }}
          >
            Products
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage the food and bundles available in your store.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Plus size={18} />}
          onClick={openCreateDialog}
          sx={{
            borderRadius: 1.5,
            px: 2,
            py: 1.1,
            fontWeight: 700,
            textTransform: "none",
            alignSelf: { xs: "flex-start", sm: "center" },
          }}
        >
          Add Product
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      {imageError && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setImageError("")}
        >
          {imageError}
        </Alert>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <ProductSummary
          label="Total Products"
          value={products.length}
          icon={ShoppingBag}
          color="primary"
        />

        <ProductSummary
          label="Available"
          value={availableCount}
          icon={ShoppingBag}
          color="success"
        />

        <ProductSummary
          label="Inactive"
          value={inactiveCount}
          icon={ShoppingBag}
          color="warning"
        />
      </Box>

      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack
            direction="row"
            spacing={2}
            sx={{
              mb: 2.5,
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                All Products
              </Typography>

              <Typography variant="body2" color="text.secondary">
                Product details, prices, and availability.
              </Typography>
            </Box>

            <IconButton
              onClick={loadProducts}
              disabled={loading}
              size="small"
              aria-label="Refresh products"
            >
              <RefreshCw size={18} />
            </IconButton>
          </Stack>

          {loading ? (
            <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
              <CircularProgress size={28} />
            </Box>
          ) : products.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <ShoppingBag size={34} color="#9e9e9e" />

              <Typography sx={{ fontWeight: 700, mt: 1 }}>
                No products found
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Add your first product to get started.
              </Typography>

              <Button
                onClick={openCreateDialog}
                startIcon={<Plus size={17} />}
                sx={{ mt: 2, textTransform: "none" }}
              >
                Add Product
              </Button>
            </Box>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "repeat(2, minmax(0, 1fr))",
                },
                gap: 1.5,
              }}
            >
              {products.map((product) => {
                const available = product.available !== false;

                return (
                  <Paper
                    key={product.id}
                    elevation={0}
                    sx={{
                      p: 1.5,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 2,
                      display: "flex",
                      gap: 1.5,
                      minWidth: 0,
                      opacity: available ? 1 : 0.72,
                    }}
                  >
                    <Box
                      sx={{
                        width: 88,
                        height: 88,
                        flexShrink: 0,
                        borderRadius: 1.5,
                        overflow: "hidden",
                        bgcolor: "action.hover",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      {product.imageUrl ? (
                        <Box
                          component="img"
                          src={product.imageUrl}
                          alt={product.name || "Product"}
                          sx={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <ImageIcon size={26} color="#9e9e9e" />
                      )}
                    </Box>

                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: 0.5,
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 800,
                            overflowWrap: "anywhere",
                            minWidth: 0,
                          }}
                        >
                          {product.name}
                        </Typography>

                        <Typography
                          variant="body2"
                          color="primary.main"
                          sx={{ fontWeight: 800, whiteSpace: "nowrap" }}
                        >
                          {formatPrice(product.price)}
                        </Typography>
                      </Stack>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {product.description || "No description provided"}
                      </Typography>

                      {product.type === "BUNDLE" &&
                        product.bundleItems?.length > 0 && (
                          <Typography variant="caption" color="text.secondary">
                            {product.bundleItems.length} included product
                            {product.bundleItems.length !== 1 ? "s" : ""}
                          </Typography>
                        )}

                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{
                          alignItems: "center",
                          mt: "auto",
                          flexWrap: "wrap",
                        }}
                      >
                        <Chip
                          label={product.type || "SINGLE"}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 700 }}
                        />

                        <Chip
                          label={available ? "Available" : "Inactive"}
                          size="small"
                          color={available ? "success" : "default"}
                          sx={{ fontWeight: 700 }}
                        />
                      </Stack>

                      <Stack direction="row" spacing={0.75} sx={{ mt: 0.5 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<Pencil size={14} />}
                          onClick={() => openEditDialog(product)}
                          sx={{
                            textTransform: "none",
                            borderRadius: 1.25,
                          }}
                        >
                          Edit
                        </Button>

                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          disabled={!available || Boolean(busy[product.id])}
                          loading={Boolean(busy[product.id])}
                          onClick={() => handleDeactivate(product)}
                          sx={{
                            textTransform: "none",
                            borderRadius: 1.25,
                          }}
                        >
                          Deactivate
                        </Button>
                      </Stack>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          )}
        </CardContent>
      </Paper>

      {/* ================================================================= */}
      {/* CREATE / EDIT PRODUCT DIALOG                                     */}
      {/* ================================================================= */}

      <Dialog
        open={open}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            sx: {
              borderRadius: 2.5,
              overflowY: "auto",
              scrollbarWidth: "none",
              msOverflowStyle: "none",
              "&::-webkit-scrollbar": {
                display: "none",
              },
            },
          },
        }}
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle sx={{ pb: 1 }}>
            <Stack
              direction="row"
              sx={{
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  {isEditing ? "Edit Product" : "Create Product"}
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  {isEditing
                    ? "Update this product's information."
                    : "Add a new item to your product catalog."}
                </Typography>
              </Box>

              <IconButton
                onClick={closeDialog}
                disabled={Boolean(busy[formKey])}
              >
                <X size={19} />
              </IconButton>
            </Stack>
          </DialogTitle>

          <DialogContent
            sx={{
              scrollbarWidth: "none",
              msOverflowStyle: "none",
              "&::-webkit-scrollbar": {
                display: "none",
              },
            }}
          >
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Product Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                fullWidth
                autoFocus
                disabled={Boolean(busy[formKey])}
              />

              <TextField
                label="Description"
                name="description"
                value={form.description}
                onChange={handleChange}
                fullWidth
                multiline
                minRows={2}
                disabled={Boolean(busy[formKey])}
              />

              <TextField
                label="Price (PHP)"
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                required
                fullWidth
                slotProps={{
                  htmlInput: {
                    min: 0,
                    step: "0.01",
                  },
                }}
                disabled={Boolean(busy[formKey])}
              />

              {/* IMAGE UPLOAD */}

              <Box
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1.5,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  Product Image
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  JPEG, PNG, WEBP · Max 5 MB · Max 2000×2000 px
                </Typography>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  disabled={Boolean(busy[formKey])}
                  style={{
                    width: "100%",
                    marginBottom: 8,
                    display: "block",
                  }}
                />

                {imageError && (
                  <Typography variant="caption" color="error">
                    {imageError}
                  </Typography>
                )}

                {imageInfo && (
                  <Typography variant="caption" color="text.secondary">
                    {imageInfo.width}×{imageInfo.height} px ·{" "}
                    {(imageInfo.size / 1024).toFixed(1)} KB
                  </Typography>
                )}

                <Typography variant="caption" color="text.secondary">
                  {isEditing
                    ? currentImageUrl
                      ? "Current image shown below. Upload a new image to replace it, or remove it."
                      : "No existing image. Upload an image for this product."
                    : form.image
                      ? `Selected: ${form.image.name}`
                      : "No image selected."}
                </Typography>

                {isEditing && currentImageUrl && form.removeImage === false && (
                  <Button
                    size="small"
                    variant="text"
                    color="error"
                    startIcon={<Delete size={16} />}
                    onClick={handleRemoveImage}
                    disabled={Boolean(busy[formKey])}
                    sx={{
                      textTransform: "none",
                      alignSelf: "flex-start",
                    }}
                  >
                    Remove Image
                  </Button>
                )}

                {(form.image || currentImageUrl || previewUrl) &&
                  !form.removeImage && (
                    <Box
                      sx={{
                        height: 150,
                        borderRadius: 1.5,
                        overflow: "hidden",
                        bgcolor: "action.hover",
                      }}
                    >
                      <Box
                        component="img"
                        src={previewUrl || currentImageUrl}
                        alt="Product preview"
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "contain",
                        }}
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    </Box>
                  )}
              </Box>

              {/* PRODUCT TYPE */}

              <TextField
                select
                label="Product Type"
                name="type"
                value={form.type}
                onChange={handleChange}
                fullWidth
                disabled={Boolean(busy[formKey])}
              >
                {PRODUCT_TYPES.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </TextField>

              {/* BUNDLE COMPONENTS */}

              {form.type === "BUNDLE" && (
                <Box
                  sx={{
                    p: 1.75,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: 1.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                  }}
                >
                  <Box>
                    <Typography variant="body1" sx={{ fontWeight: 800 }}>
                      Included Items
                    </Typography>

                    <Typography variant="caption" color="text.secondary">
                      Choose the single products included in this bundle and
                      specify their quantities.
                    </Typography>
                  </Box>

                  {form.bundleItems.length === 0 ? (
                    <Box
                      sx={{
                        py: 2.5,
                        px: 1.5,
                        textAlign: "center",
                        border: 1,
                        borderStyle: "dashed",
                        borderColor: "divider",
                        borderRadius: 1.5,
                      }}
                    >
                      <ShoppingBag size={25} color="#9e9e9e" />

                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 700, mt: 1 }}
                      >
                        No items added yet
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        Add at least one single product to this bundle.
                      </Typography>
                    </Box>
                  ) : (
                    <Stack spacing={1.25}>
                      {form.bundleItems.map((bundleItem, index) => {
                        const options = products.filter(
                          (product) =>
                            product.type === "SINGLE" &&
                            (product.available !== false ||
                              String(product.id) === bundleItem.productId),
                        );

                        return (
                          <Box
                            key={`${index}-${bundleItem.productId}`}
                            sx={{
                              display: "grid",
                              gridTemplateColumns: {
                                xs: "1fr 90px 40px",
                                sm: "minmax(0, 1fr) 110px 40px",
                              },
                              gap: 1,
                              alignItems: "center",
                            }}
                          >
                            <TextField
                              select
                              label={`Product ${index + 1}`}
                              value={bundleItem.productId}
                              onChange={(event) =>
                                updateBundleItem(
                                  index,
                                  "productId",
                                  event.target.value,
                                )
                              }
                              fullWidth
                              size="small"
                              disabled={Boolean(busy[formKey])}
                            >
                              <MenuItem value="" disabled>
                                Select product
                              </MenuItem>

                              {options.map((product) => {
                                const usedByAnotherRow = form.bundleItems.some(
                                  (item, itemIndex) =>
                                    itemIndex !== index &&
                                    item.productId === String(product.id),
                                );

                                return (
                                  <MenuItem
                                    key={product.id}
                                    value={String(product.id)}
                                    disabled={usedByAnotherRow}
                                  >
                                    {product.name}
                                    {product.available === false
                                      ? " (Inactive)"
                                      : ""}
                                  </MenuItem>
                                );
                              })}
                            </TextField>

                            <TextField
                              label="Quantity"
                              type="number"
                              size="small"
                              value={bundleItem.quantity}
                              onChange={(event) =>
                                updateBundleItem(
                                  index,
                                  "quantity",
                                  event.target.value,
                                )
                              }
                              slotProps={{
                                htmlInput: {
                                  min: 1,
                                  step: 1,
                                },
                              }}
                              disabled={Boolean(busy[formKey])}
                            />

                            <IconButton
                              color="error"
                              aria-label="Remove bundle item"
                              onClick={() => removeBundleItem(index)}
                              disabled={Boolean(busy[formKey])}
                            >
                              <Delete size={18} />
                            </IconButton>
                          </Box>
                        );
                      })}
                    </Stack>
                  )}

                  <Button
                    variant="outlined"
                    startIcon={<Plus size={17} />}
                    onClick={addBundleItem}
                    disabled={Boolean(busy[formKey]) || !canAddBundleItem}
                    sx={{
                      alignSelf: "flex-start",
                      textTransform: "none",
                      fontWeight: 700,
                    }}
                  >
                    Add Item
                  </Button>

                  {!canAddBundleItem && availableSingleProducts.length > 0 && (
                    <Typography variant="caption" color="text.secondary">
                      All available single products have already been selected.
                    </Typography>
                  )}

                  {availableSingleProducts.length === 0 && (
                    <Typography variant="caption" color="warning.main">
                      Create an available SINGLE product first before adding
                      bundle components.
                    </Typography>
                  )}
                </Box>
              )}

              {/* CATEGORY */}

              <Autocomplete
                freeSolo
                value={selectedCategory}
                options={categories}
                loading={categoriesLoading}
                getOptionLabel={(option) =>
                  typeof option === "string" ? option : (option?.name ?? "")
                }
                onChange={(event, value) => {
                  if (value === null) {
                    setSelectedCategory("");

                    setForm((previous) => ({
                      ...previous,
                      categoryId: "",
                    }));

                    return;
                  }

                  if (typeof value === "string") {
                    const trimmed = value.trim();

                    if (!trimmed) {
                      setSelectedCategory("");

                      setForm((previous) => ({
                        ...previous,
                        categoryId: "",
                      }));

                      return;
                    }

                    const existing = categories.find(
                      (category) =>
                        category.name.toLowerCase() === trimmed.toLowerCase(),
                    );

                    if (existing) {
                      setSelectedCategory(existing.name);

                      setForm((previous) => ({
                        ...previous,
                        categoryId: String(existing.id),
                      }));
                    } else {
                      setSelectedCategory(trimmed);
                    }
                  } else if (value && typeof value === "object") {
                    setSelectedCategory(value.name);

                    setForm((previous) => ({
                      ...previous,
                      categoryId: String(value.id),
                    }));
                  }
                }}
                onInputChange={(event, value) => {
                  setSelectedCategory(value);

                  if (
                    !categories.some(
                      (category) =>
                        category.name.toLowerCase() ===
                        value.trim().toLowerCase(),
                    )
                  ) {
                    setForm((previous) => ({
                      ...previous,
                      categoryId: "",
                    }));
                  }
                }}
                onBlur={(event, value) => {
                  if (
                    typeof value === "string" &&
                    value.trim() &&
                    !categories.some(
                      (category) =>
                        category.name.toLowerCase() ===
                        value.trim().toLowerCase(),
                    )
                  ) {
                    setNewCategoryName(value.trim());
                  }
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Category"
                    name="categoryId"
                    fullWidth
                    disabled={Boolean(busy[formKey])}
                    helperText={
                      categoriesLoading
                        ? "Loading categories..."
                        : "Select a category or type a new one to create it."
                    }
                  />
                )}
              />

              {newCategoryName && (
                <Button
                  size="small"
                  variant="outlined"
                  color="success"
                  onClick={handleCreateNewCategory}
                  disabled={creatingCategory}
                  sx={{
                    mt: 1,
                    textTransform: "none",
                    fontWeight: 700,
                  }}
                >
                  {creatingCategory
                    ? "Creating..."
                    : `Create "${newCategoryName}"`}
                </Button>
              )}

              {/* AVAILABILITY */}

              <Box
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Product availability
                  </Typography>

                  <Typography variant="caption" color="text.secondary">
                    Control whether customers can order this product.
                  </Typography>
                </Box>

                <Chip
                  label={form.available ? "Available" : "Unavailable"}
                  color={form.available ? "success" : "default"}
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      available: !previous.available,
                    }))
                  }
                  sx={{
                    cursor: "pointer",
                    fontWeight: 700,
                  }}
                />
              </Box>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={closeDialog}
              disabled={Boolean(busy[formKey])}
              sx={{ textTransform: "none" }}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={
                !form.name.trim() ||
                form.price === "" ||
                Number(form.price) < 0 ||
                bundleFormInvalid ||
                Boolean(busy[formKey])
              }
              loading={Boolean(busy[formKey])}
              sx={{
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              {isEditing ? "Save Changes" : "Create Product"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

function ProductSummary({ label, value, icon: Icon, color }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        display: "flex",
        alignItems: "center",
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 42,
          height: 42,
          flexShrink: 0,
          borderRadius: 1.5,
          bgcolor: `${color}.light`,
          color: `${color}.dark`,
          display: "grid",
          placeItems: "center",
        }}
      >
        <Icon size={19} />
      </Box>

      <Box>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>

        <Typography variant="h5" sx={{ fontWeight: 850 }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}
