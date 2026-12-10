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

// Accepted image types and the 5 MB limit mirror backend validation
// (FileStorageService). Frontend validation is for UX; backend is authoritative.
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_DIMENSION = 2000; // pixels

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
      // Non-fatal: categories are optional for product creation.
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Revoke object URLs for image previews to free memory.
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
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
      available: Boolean(product.available),
      removeImage: false,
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

  const closeDialog = () => {
    if (isBusy(editingId || "new")) return;

    setOpen(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;

    setImageError(null);
    setImageInfo(null);

    if (!file) {
      setForm((prev) => ({ ...prev, image: null, removeImage: false }));
      setPreviewUrl(null);
      return;
    }

    // Validate file type (MIME type from the browser).
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setImageError(
        "Unsupported file type. Only JPEG, PNG, and WEBP images are allowed."
      );
      event.target.value = "";
      return;
    }

    // Validate file size.
    if (file.size > MAX_IMAGE_SIZE) {
      setImageError(
        `File too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Maximum size is 5 MB.`
      );
      event.target.value = "";
      return;
    }

    // Read the file to validate dimensions and generate a preview.
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      if (
        img.width > MAX_IMAGE_DIMENSION ||
        img.height > MAX_IMAGE_DIMENSION
      ) {
        URL.revokeObjectURL(objectUrl);
        setImageError(
          `Image dimensions (${img.width}x${img.height}px) exceed the maximum of ${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION}px.`
        );
        setForm((prev) => ({ ...prev, image: null }));
        setPreviewUrl(null);
        return;
      }
      setImageInfo({ width: img.width, height: img.height, size: file.size });
      setPreviewUrl(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setImageError("Unable to read the image file. It may be corrupted.");
      setForm((prev) => ({ ...prev, image: null }));
      setPreviewUrl(null);
    };
    img.src = objectUrl;

    setForm((prev) => ({ ...prev, image: file, removeImage: false }));
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({ ...prev, image: null, removeImage: true }));
    setPreviewUrl(null);
    setImageError(null);
    setImageInfo(null);
  };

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
    setForm((prev) => ({
      ...prev,
      available: event.target.checked,
    }));
  };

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

    setBusy((prev) => ({
      ...prev,
      [busyKey]: true,
    }));

    // Auto-create the category if the user typed a new name that doesn't exist yet.
    let categoryId = form.categoryId ? Number(form.categoryId) : undefined;

    if (!categoryId && selectedCategory.trim()) {
      const existing = categories.find(
        (c) => c.name.toLowerCase() === selectedCategory.trim().toLowerCase(),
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
          setBusy((prev) => ({
            ...prev,
            [busyKey]: false,
          }));
          setError(sanitizeError(err));
          return;
        }
      }
    }

    try {
      const payload = {
        request: {
          name: form.name.trim(),
          description: form.description.trim(),
          price: Number(form.price),
          type: form.type,
          categoryId,
          available: Boolean(form.available),
          removeImage: form.removeImage,
        },
        image: form.image,
      };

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
      setBusy((prev) => ({
        ...prev,
        [busyKey]: false,
      }));
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;

    const id = deactivateTarget.id;

    setError("");
    setSuccess("");

    setBusy((prev) => ({
      ...prev,
      [id]: true,
    }));

    try {
      await deactivateProduct(id);

      setProducts((prev) =>
        prev.map((product) =>
          product.id === id ? { ...product, available: false } : product,
        ),
      );

      setSuccess(`${deactivateTarget.name} has been deactivated.`);
      setDeactivateTarget(null);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setBusy((prev) => ({
        ...prev,
        [id]: false,
      }));
    }
  };

  const isBusy = (id) => Boolean(busy[id]);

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
        (availabilityFilter === "AVAILABLE" && product.available) ||
        (availabilityFilter === "INACTIVE" && !product.available);

      return matchesSearch && matchesType && matchesAvailability;
    });
  }, [products, search, typeFilter, availabilityFilter]);

  const summary = useMemo(
    () => ({
      total: products.length,
      available: products.filter((product) => product.available).length,
      inactive: products.filter((product) => !product.available).length,
      bundles: products.filter((product) => product.type === "BUNDLE").length,
    }),
    [products],
  );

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
          <Typography variant="h4" sx={{
            fontWeight: 800
          }}>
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

              <Typography variant="h5" sx={{
                fontWeight: 800
              }}>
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
        <Typography variant="subtitle1" sx={{
          fontWeight: 700
        }}>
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
          <Box sx={{ textAlign: "center", py: 6, px: 2 }}>
            <Package size={36} style={{ opacity: 0.45, marginBottom: 12 }} />

            <Typography sx={{
              fontWeight: 700
            }}>No products found</Typography>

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
                      sx={{ overflowWrap: "anywhere", fontWeight: 750 }}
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

                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{ mt: 1, flexWrap: "wrap", rowGap: 0.75 }}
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
                        label={product.available ? "Available" : "Inactive"}
                        size="small"
                        color={product.available ? "success" : "default"}
                        sx={{ fontWeight: 600 }}
                      />
                    </Stack>

                    <Typography
                      variant="subtitle1"
                      sx={{
                        mt: 1,
                        display: { xs: "block", md: "none" },
                        fontWeight: 800
                      }}
                    >
                      {formatPrice(product.price)}
                    </Typography>
                  </Box>

                  {/* Price and actions */}
                  <Stack
                    spacing={1}
                    sx={{
                      alignItems: { xs: "flex-start", md: "flex-end" },
                      gridColumn: { xs: "1 / -1", md: "auto" },
                    }}
                  >
                    <Typography
                      variant="h6"
                      sx={{ display: { xs: "none", md: "block" }, fontWeight: 800 }}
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

                      {product.available && (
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

      {/* Add/Edit Product Dialog */}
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
              borderRadius: { xs: "12px", sm: "14px" },
              m: { xs: 1.5, sm: 3 },
              width: "100%",
            },
          },
        }}
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle component="div" sx={{ pb: 1 }}>
            <Typography variant="h6" sx={{
              fontWeight: 800
            }}>
              {editing ? "Edit Product" : "Add Product"}
            </Typography>

            <Typography variant="body2" color="text.secondary">
              {editing
                ? "Update the product information below."
                : "Enter the details for your new product."}
            </Typography>
          </DialogTitle>

          <DialogContent>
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

              {/* Image upload section */}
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
                  sx={{
                    width: "100%",
                    mb: 1,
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
                    {imageInfo.width}×{imageInfo.height} px · {(imageInfo.size / 1024).toFixed(1)} KB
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
                    sx={{ textTransform: "none", alignSelf: "flex-start" }}
                  >
                    Remove Image
                  </Button>
                )}

                {(form.image || currentImageUrl || previewUrl) && !form.removeImage && (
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
                      sx={{ display: "block", mb: 1 }}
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

              <Autocomplete
                freeSolo
                value={selectedCategory}
                options={categories}
                loading={categoriesLoading}
                getOptionLabel={(option) =>
                  typeof option === "string" ? option : option?.name ?? ""
                }
                onChange={(event, value) => {
                  if (value === null) {
                    setSelectedCategory("");
                    setForm((previous) => ({ ...previous, categoryId: "" }));
                    return;
                  }

                  if (typeof value === "string") {
                    const trimmed = value.trim();
                    if (!trimmed) {
                      setSelectedCategory("");
                      setForm((previous) => ({ ...previous, categoryId: "" }));
                      return;
                    }

                    const existing = categories.find(
                      (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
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
                      (c) =>
                        c.name.toLowerCase() === value.trim().toLowerCase(),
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
                      (c) => c.name.toLowerCase() === value.trim().toLowerCase(),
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
                  sx={{ mt: 1, textTransform: "none", fontWeight: 700 }}
                >
                  {creatingCategory ? "Creating..." : `Create "${newCategoryName}"`}
                </Button>
              )}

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
                      <Typography variant="body2" sx={{
                        fontWeight: 700
                      }}>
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
                form.price === ""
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

      {/* Deactivation confirmation */}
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
        disableBackdropClick={isBusy(deactivateTarget?.id)}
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
