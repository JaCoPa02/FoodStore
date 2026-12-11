import { useCallback, useEffect, useMemo, useState } from "react";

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
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Package,
  Image as ImageIcon,
  X,
  Power,
  Layers3,
  Delete,
} from "lucide-react";

import {
  createProduct,
  updateProduct,
  deactivateProduct,
  getStaffProducts,
} from "../../../services/staffService";

import {
  getAdminCategories,
  createAdminCategory,
} from "../../../services/adminService";

import { formatPrice } from "../../../features/orders/utils/orderFormatters";

import sanitizeError from "../../../utils/sanitizeError";

// ============================================================================
// CONSTANTS
// ============================================================================

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 2000;

const PRODUCT_TYPES = [
  { value: "ALL", label: "All types" },
  { value: "SINGLE", label: "Single Item" },
  { value: "BUNDLE", label: "Bundle" },
];

const AVAILABILITY_OPTIONS = [
  { value: "ALL", label: "All products" },
  { value: "AVAILABLE", label: "Available" },
  { value: "INACTIVE", label: "Inactive" },
];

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

export default function StaffProductsPage() {
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [busy, setBusy] = useState({});

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [availabilityFilter, setAvailabilityFilter] = useState("ALL");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [deactivateTarget, setDeactivateTarget] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  const [currentImageUrl, setCurrentImageUrl] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageError, setImageError] = useState(null);
  const [imageInfo, setImageInfo] = useState(null);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  // ==========================================================================
  // DATA LOADING
  // ==========================================================================

  const loadProducts = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setRefreshing(true);
    }

    setError("");

    try {
      const data = await getStaffProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);

    try {
      const data = await getAdminCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      // Categories are optional for product creation.
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Revoke preview URLs when they are replaced or the component unmounts.
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // ==========================================================================
  // FORM MANAGEMENT
  // ==========================================================================

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, bundleItems: [] });
    setCurrentImageUrl(null);
    setPreviewUrl(null);
    setImageError(null);
    setImageInfo(null);
    setEditing(false);
    setEditingId(null);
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
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      image: null,
      type: product.type || "SINGLE",
      categoryId: product.category?.id ? String(product.category.id) : "",
      available: product.available !== false,
      removeImage: false,

      // Initialize existing bundle components when editing.
      bundleItems: (product.bundleItems || []).map((bundleItem) => ({
        productId: String(bundleItem.item?.id ?? ""),
        quantity: String(bundleItem.quantity ?? 1),
      })),
    });

    setCurrentImageUrl(product.imageUrl || null);
    setPreviewUrl(null);
    setImageError(null);
    setImageInfo(null);

    setEditing(true);
    setEditingId(product.id);
    setSelectedCategory(product.category?.name ?? "");
    setNewCategoryName("");
    setError("");
    setSuccess("");
    setOpen(true);
  };

  const isBusy = (id) => Boolean(busy[id]);

  const closeDialog = () => {
    if (isBusy(editingId || "new")) return;

    setOpen(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================================================
  // BUNDLE ITEM MANAGEMENT
  // ==========================================================================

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

  // ==========================================================================
  // IMAGE MANAGEMENT
  // ==========================================================================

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

  // ==========================================================================
  // CATEGORY MANAGEMENT
  // ==========================================================================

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
      setError(sanitizeError(err));
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleAvailabilityChange = (event) => {
    setForm((previous) => ({
      ...previous,
      available: event.target.checked,
    }));
  };

  // ==========================================================================
  // BUNDLE VALIDATION
  // ==========================================================================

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

  // ==========================================================================
  // SUBMIT PRODUCT
  // ==========================================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setImageError(null);

    const id = editingId;
    const busyKey = id || "new";

    if (!form.name.trim()) {
      setError("Please enter a product name.");
      return;
    }

    if (
      form.price === "" ||
      Number(form.price) < 0 ||
      !Number.isFinite(Number(form.price))
    ) {
      setError("Please enter a valid product price.");
      return;
    }

    // Validate bundle components before sending the request.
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
      [busyKey]: true,
    }));

    // Resolve the selected category or create it if it is new.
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
            [busyKey]: false,
          }));

          setError(sanitizeError(err));
          return;
        }
      }
    }

    // Keep the same multipart request structure used by admin products.
    const payload = {
      request: {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        type: form.type,
        categoryId,
        available: Boolean(form.available),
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
      if (editing && id) {
        await updateProduct(id, payload);
        setSuccess("Product updated successfully.");
      } else {
        await createProduct(payload);
        setSuccess("Product created successfully.");
      }

      setOpen(false);
      resetForm();

      await loadProducts();
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy((previous) => ({
        ...previous,
        [busyKey]: false,
      }));
    }
  };

  // ==========================================================================
  // DEACTIVATE PRODUCT
  // ==========================================================================

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;

    const id = deactivateTarget.id;

    setError("");
    setSuccess("");

    setBusy((previous) => ({
      ...previous,
      [id]: true,
    }));

    try {
      await deactivateProduct(id);

      setProducts((previous) =>
        previous.map((product) =>
          product.id === id ? { ...product, available: false } : product,
        ),
      );

      setSuccess(`${deactivateTarget.name} has been deactivated.`);

      setDeactivateTarget(null);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy((previous) => ({
        ...previous,
        [id]: false,
      }));
    }
  };

  // ==========================================================================
  // FILTERS AND SUMMARY
  // ==========================================================================

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query);

      const matchesType = typeFilter === "ALL" || product.type === typeFilter;

      const matchesAvailability =
        availabilityFilter === "ALL" ||
        (availabilityFilter === "AVAILABLE" && product.available !== false) ||
        (availabilityFilter === "INACTIVE" && product.available === false);

      return matchesSearch && matchesType && matchesAvailability;
    });
  }, [products, search, typeFilter, availabilityFilter]);

  const summary = useMemo(
    () => ({
      total: products.length,
      available: products.filter((product) => product.available !== false)
        .length,
      inactive: products.filter((product) => product.available === false)
        .length,
      bundles: products.filter((product) => product.type === "BUNDLE").length,
    }),
    [products],
  );

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <Box sx={{ py: 1, minHeight: 0 }}>
      {/* Page heading */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            Product Management
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Create, edit, and manage your store products.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={
              refreshing ? (
                <CircularProgress size={16} />
              ) : (
                <RefreshCw size={16} />
              )
            }
            disabled={refreshing}
            onClick={() => loadProducts(true)}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<Plus size={17} />}
            onClick={openCreateDialog}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Add Product
          </Button>
        </Stack>
      </Stack>

      {/* Feedback */}
      {error && (
        <Alert
          severity="error"
          onClose={() => setError("")}
          sx={{ mb: 2, borderRadius: "8px" }}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          onClose={() => setSuccess("")}
          sx={{ mb: 2, borderRadius: "8px" }}
        >
          {success}
        </Alert>
      )}

      {imageError && (
        <Alert
          severity="error"
          onClose={() => setImageError("")}
          sx={{ mb: 2, borderRadius: "8px" }}
        >
          {imageError}
        </Alert>
      )}

      {/* Summary cards */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        {[
          {
            label: "Total Products",
            value: summary.total,
            icon: Package,
          },
          {
            label: "Available",
            value: summary.available,
            icon: Power,
          },
          {
            label: "Inactive",
            value: summary.inactive,
            icon: X,
          },
          {
            label: "Bundles",
            value: summary.bundles,
            icon: Layers3,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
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
              <Stack
                direction="row"
                sx={{
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1.5,
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {item.label}
                </Typography>

                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "8px",
                    bgcolor: "action.hover",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon size={18} />
                </Box>
              </Stack>

              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {item.value}
              </Typography>
            </Paper>
          );
        })}
      </Box>

      {/* Search and filters */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          border: 1,
          borderColor: "divider",
          borderRadius: "10px",
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 1fr) 190px 190px",
            },
            gap: 2,
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={18} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            select
            fullWidth
            size="small"
            label="Product type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            {PRODUCT_TYPES.map((type) => (
              <MenuItem key={type.value} value={type.value}>
                {type.label}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            fullWidth
            size="small"
            label="Availability"
            value={availabilityFilter}
            onChange={(event) => setAvailabilityFilter(event.target.value)}
          >
            {AVAILABILITY_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Paper>

      {/* Product list heading */}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          Products
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {filteredProducts.length}{" "}
          {filteredProducts.length === 1 ? "product" : "products"}
        </Typography>
      </Stack>

      {/* Product list */}
      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: "10px",
          overflow: "hidden",
        }}
      >
        {loading ? (
          <Box
            sx={{
              minHeight: 240,
              display: "grid",
              placeItems: "center",
            }}
          >
            <CircularProgress />
          </Box>
        ) : filteredProducts.length === 0 ? (
          <Box
            sx={{
              textAlign: "center",
              py: 6,
              px: 2,
            }}
          >
            <Package
              size={36}
              style={{
                opacity: 0.45,
                marginBottom: 12,
              }}
            />

            <Typography sx={{ fontWeight: 700 }}>No products found</Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {products.length === 0
                ? "Start by adding your first product."
                : "Try changing your search or filters."}
            </Typography>
          </Box>
        ) : (
          <Stack divider={<Divider />}>
            {filteredProducts.map((product) => (
              <CardContent
                key={product.id}
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  "&:last-child": { pb: 2.5 },
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "64px minmax(0, 1fr)",
                      md: "76px minmax(0, 1fr) auto",
                    },
                    gap: 2,
                    alignItems: "center",
                  }}
                >
                  {/* Product image */}
                  <Box
                    sx={{
                      width: { xs: 64, sm: 76 },
                      height: { xs: 64, sm: 76 },
                      borderRadius: "9px",
                      bgcolor: "action.hover",
                      overflow: "hidden",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {product.imageUrl ? (
                      <Box
                        component="img"
                        src={product.imageUrl}
                        alt={product.name}
                        sx={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <ImageIcon size={24} color="gray" />
                    )}
                  </Box>

                  {/* Product information */}
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="subtitle1"
                      sx={{
                        overflowWrap: "anywhere",
                        fontWeight: 750,
                      }}
                    >
                      {product.name}
                    </Typography>

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        mt: 0.3,
                        overflow: "hidden",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {product.description || "No description provided."}
                    </Typography>

                    {product.type === "BUNDLE" &&
                      product.bundleItems?.length > 0 && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", mt: 0.5 }}
                        >
                          {product.bundleItems.length} included product
                          {product.bundleItems.length !== 1 ? "s" : ""}
                        </Typography>
                      )}

                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{
                        mt: 1,
                        flexWrap: "wrap",
                        rowGap: 0.75,
                      }}
                    >
                      <Chip
                        label={
                          product.type === "BUNDLE" ? "Bundle" : "Single Item"
                        }
                        size="small"
                        variant="outlined"
                        sx={{ fontWeight: 600 }}
                      />

                      <Chip
                        label={
                          product.available !== false ? "Available" : "Inactive"
                        }
                        size="small"
                        color={
                          product.available !== false ? "success" : "default"
                        }
                        sx={{ fontWeight: 600 }}
                      />
                    </Stack>

                    <Typography
                      variant="subtitle1"
                      sx={{
                        mt: 1,
                        display: {
                          xs: "block",
                          md: "none",
                        },
                        fontWeight: 800,
                      }}
                    >
                      {formatPrice(product.price)}
                    </Typography>
                  </Box>

                  {/* Price and actions */}
                  <Stack
                    spacing={1}
                    sx={{
                      alignItems: {
                        xs: "flex-start",
                        md: "flex-end",
                      },
                      gridColumn: {
                        xs: "1 / -1",
                        md: "auto",
                      },
                    }}
                  >
                    <Typography
                      variant="h6"
                      sx={{
                        display: {
                          xs: "none",
                          md: "block",
                        },
                        fontWeight: 800,
                      }}
                    >
                      {formatPrice(product.price)}
                    </Typography>

                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Pencil size={15} />}
                        onClick={() => openEditDialog(product)}
                        sx={{
                          borderRadius: "8px",
                          textTransform: "none",
                          fontWeight: 600,
                        }}
                      >
                        Edit
                      </Button>

                      {product.available !== false && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          startIcon={
                            isBusy(product.id) ? (
                              <CircularProgress size={14} />
                            ) : (
                              <Power size={15} />
                            )
                          }
                          disabled={isBusy(product.id)}
                          onClick={() => setDeactivateTarget(product)}
                          sx={{
                            borderRadius: "8px",
                            textTransform: "none",
                            fontWeight: 600,
                          }}
                        >
                          Deactivate
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </Box>
              </CardContent>
            ))}
          </Stack>
        )}
      </Paper>

      {/* ================================================================== */}
      {/* ADD / EDIT PRODUCT DIALOG                                         */}
      {/* ================================================================== */}

      <Dialog
        open={open}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        fullScreen={false}
        disableRestoreFocus
        slotProps={{
          paper: {
            sx: {
              borderRadius: {
                xs: "12px",
                sm: "14px",
              },
              m: {
                xs: 1.5,
                sm: 3,
              },
              width: "100%",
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
          <DialogTitle component="div" sx={{ pb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {editing ? "Edit Product" : "Add Product"}
            </Typography>

            <Typography variant="body2" color="text.secondary">
              {editing
                ? "Update the product information below."
                : "Enter the details for your new product."}
            </Typography>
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
            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: "8px" }}>
                {error}
              </Alert>
            )}

            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Product Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                fullWidth
                size="small"
                disabled={isBusy(editingId || "new")}
              />

              <TextField
                label="Description"
                name="description"
                value={form.description}
                onChange={handleChange}
                fullWidth
                multiline
                minRows={3}
                size="small"
                disabled={isBusy(editingId || "new")}
              />

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: {
                    xs: "1fr",
                    sm: "1fr 1fr",
                  },
                  gap: 2,
                }}
              >
                <TextField
                  label="Price (PHP)"
                  name="price"
                  type="number"
                  value={form.price}
                  onChange={handleChange}
                  required
                  fullWidth
                  size="small"
                  slotProps={{
                    htmlInput: {
                      min: 0,
                      step: "0.01",
                    },
                  }}
                  disabled={isBusy(editingId || "new")}
                />

                <TextField
                  select
                  label="Product Type"
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  fullWidth
                  size="small"
                  disabled={isBusy(editingId || "new")}
                >
                  {PRODUCT_TYPES.filter((type) => type.value !== "ALL").map(
                    (type) => (
                      <MenuItem key={type.value} value={type.value}>
                        {type.label}
                      </MenuItem>
                    ),
                  )}
                </TextField>
              </Box>

              {/* ======================================================== */}
              {/* BUNDLE COMPONENTS                                        */}
              {/* ======================================================== */}

              {form.type === "BUNDLE" && (
                <Box
                  sx={{
                    p: 1.75,
                    border: 1,
                    borderColor: "divider",
                    borderRadius: "8px",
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
                      <Package size={25} color="#9e9e9e" />

                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          mt: 1,
                        }}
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
                        // Keep an already-selected inactive product
                        // available in the editor when editing a bundle.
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
                                xs: "minmax(0, 1fr) 90px 40px",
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
                              disabled={isBusy(editingId || "new")}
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
                              disabled={isBusy(editingId || "new")}
                            />

                            <IconButton
                              color="error"
                              aria-label="Remove bundle item"
                              onClick={() => removeBundleItem(index)}
                              disabled={isBusy(editingId || "new")}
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
                    disabled={isBusy(editingId || "new") || !canAddBundleItem}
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

              {/* ======================================================== */}
              {/* IMAGE UPLOAD                                             */}
              {/* ======================================================== */}

              <Box
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "8px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  mb: 1,
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700 }}>
                  Product Image
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  JPEG, PNG, WEBP · Max 5 MB · Max 2000×2000 px
                </Typography>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  disabled={isBusy(editingId || "new")}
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
                  {editingId
                    ? currentImageUrl
                      ? "Current image shown below. Upload a new image to replace it, or remove it."
                      : "No existing image. Upload an image for this product."
                    : form.image
                      ? `Selected: ${form.image.name}`
                      : "No image selected."}
                </Typography>

                {editingId && currentImageUrl && form.removeImage === false && (
                  <Button
                    size="small"
                    variant="text"
                    color="error"
                    startIcon={<Delete size={16} />}
                    onClick={handleRemoveImage}
                    disabled={isBusy(editingId || "new")}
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
                        p: 1,
                        border: 1,
                        borderColor: "divider",
                        borderRadius: "6px",
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: "block",
                          mb: 1,
                        }}
                      >
                        Image Preview
                      </Typography>

                      <Box
                        component="img"
                        src={previewUrl || currentImageUrl}
                        alt="Product preview"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                        sx={{
                          display: "block",
                          width: "100%",
                          maxHeight: 160,
                          objectFit: "contain",
                          borderRadius: "6px",
                        }}
                      />
                    </Box>
                  )}
              </Box>

              {/* ======================================================== */}
              {/* CATEGORY                                                 */}
              {/* ======================================================== */}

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
                    size="small"
                    disabled={isBusy(editingId || "new")}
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

              {/* ======================================================== */}
              {/* AVAILABILITY                                             */}
              {/* ======================================================== */}

              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  borderRadius: "8px",
                }}
              >
                <FormControlLabel
                  control={
                    <Switch
                      checked={Boolean(form.available)}
                      onChange={handleAvailabilityChange}
                      disabled={isBusy(editingId || "new")}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        Available for ordering
                      </Typography>

                      <Typography variant="caption" color="text.secondary">
                        {form.available
                          ? "Customers can order this product."
                          : "This product will be unavailable for ordering."}
                      </Typography>
                    </Box>
                  }
                  sx={{ m: 0 }}
                />
              </Paper>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <Button
              color="inherit"
              onClick={closeDialog}
              disabled={isBusy(editingId || "new")}
              sx={{ textTransform: "none" }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              type="submit"
              disabled={
                isBusy(editingId || "new") ||
                !form.name.trim() ||
                form.price === "" ||
                Number(form.price) < 0 ||
                !Number.isFinite(Number(form.price)) ||
                bundleFormInvalid
              }
              startIcon={
                isBusy(editingId || "new") ? (
                  <CircularProgress size={15} color="inherit" />
                ) : editing ? (
                  <Pencil size={15} />
                ) : (
                  <Plus size={16} />
                )
              }
              sx={{
                borderRadius: "8px",
                textTransform: "none",
                fontWeight: 700,
              }}
            >
              {editing ? "Save Changes" : "Create Product"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* ================================================================== */}
      {/* DEACTIVATION CONFIRMATION                                         */}
      {/* ================================================================== */}

      <Dialog
        open={Boolean(deactivateTarget)}
        onClose={() => {
          if (!deactivateTarget || !isBusy(deactivateTarget.id)) {
            setDeactivateTarget(null);
          }
        }}
        fullWidth
        maxWidth="xs"
        disableRestoreFocus
      >
        <DialogTitle component="div" sx={{ fontWeight: 800 }}>
          Deactivate Product?
        </DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to deactivate{" "}
            <strong>{deactivateTarget?.name}</strong>? Customers will no longer
            be able to order this product. Existing order history will remain
            unchanged.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            color="inherit"
            onClick={() => setDeactivateTarget(null)}
            disabled={deactivateTarget ? isBusy(deactivateTarget.id) : false}
            sx={{ textTransform: "none" }}
          >
            Keep Product
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDeactivate}
            disabled={deactivateTarget ? isBusy(deactivateTarget.id) : false}
            startIcon={
              deactivateTarget && isBusy(deactivateTarget.id) ? (
                <CircularProgress size={15} color="inherit" />
              ) : (
                <Power size={15} />
              )
            }
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Deactivate
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
