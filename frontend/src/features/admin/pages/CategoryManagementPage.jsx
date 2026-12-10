import { useCallback, useEffect, useState } from "react";

import {
  Alert,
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
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { Plus, Pencil, Tag, Power, X, RefreshCw } from "lucide-react";

import {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
} from "../../../services/adminService";

const EMPTY_FORM = {
  name: "",
  description: "",
  active: true,
};

export default function CategoryManagementPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState({});

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const isEditing = editingId !== null;
  const formKey = editingId ?? "new";

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const openCreateDialog = () => {
    resetForm();
    setError("");
    setSuccess("");
    setOpen(true);
  };

  const openEditDialog = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || "",
      description: category.description || "",
      active: category.active !== false,
    });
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy((previous) => ({ ...previous, [formKey]: true }));

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      active: form.active,
    };

    try {
      if (isEditing) {
        await updateAdminCategory(editingId, payload);
        setSuccess("Category updated successfully.");
      } else {
        await createAdminCategory(payload);
        setSuccess("Category created successfully.");
      }

      setOpen(false);
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to save category.");
    } finally {
      setBusy((previous) => ({ ...previous, [formKey]: false }));
    }
  };

  const handleToggle = async (category) => {
    const id = category.id;
    const nextActive = category.active === false;

    setError("");
    setSuccess("");
    setBusy((previous) => ({ ...previous, [id]: true }));

    try {
      await updateAdminCategory(id, { active: nextActive });

      setCategories((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, active: nextActive } : item,
        ),
      );

      setSuccess(
        nextActive
          ? "Category activated successfully."
          : "Category deactivated successfully.",
      );
    } catch (err) {
      setError(err.message || "Unable to update category.");
    } finally {
      setBusy((previous) => ({ ...previous, [id]: false }));
    }
  };

  const activeCount = categories.filter(
    (category) => category.active !== false,
  ).length;

  const inactiveCount = categories.length - activeCount;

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
            Categories
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Organize the products available in your FoodStore menu.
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
          Add Category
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
        <SummaryCard
          label="Total Categories"
          value={categories.length}
          icon={Tag}
          color="primary"
        />
        <SummaryCard
          label="Active Categories"
          value={activeCount}
          icon={Power}
          color="success"
        />
        <SummaryCard
          label="Inactive Categories"
          value={inactiveCount}
          icon={Tag}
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
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                }}
              >
                All Categories
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Manage category details and availability.
              </Typography>
            </Box>

            <IconButton
              onClick={loadCategories}
              disabled={loading}
              size="small"
              aria-label="Refresh categories"
            >
              <RefreshCw size={18} />
            </IconButton>
          </Stack>

          {loading ? (
            <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
              <CircularProgress size={28} />
            </Box>
          ) : categories.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <Tag size={34} color="#9e9e9e" />
              <Typography sx={{ mt: 1, fontWeight: 700 }}>
                No categories yet
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Create your first category to organize your products.
              </Typography>
              <Button
                onClick={openCreateDialog}
                startIcon={<Plus size={17} />}
                sx={{ mt: 2, textTransform: "none" }}
              >
                Add Category
              </Button>
            </Box>
          ) : (
            <Stack
              divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}
            >
              {categories.map((category) => {
                const active = category.active !== false;

                return (
                  <Box
                    key={category.id}
                    sx={{
                      py: 2,
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                      flexWrap: { xs: "wrap", sm: "nowrap" },
                    }}
                  >
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                        borderRadius: 1.5,
                        bgcolor: "action.hover",
                        color: "text.secondary",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <Tag size={20} />
                    </Box>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        sx={{ fontWeight: 750, overflowWrap: "anywhere" }}
                      >
                        {category.name}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          mt: 0.25,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {category.description || "No description provided"}
                      </Typography>
                    </Box>

                    <Chip
                      label={active ? "Active" : "Inactive"}
                      color={active ? "success" : "default"}
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />

                    <Stack direction="row" spacing={0.75}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Pencil size={15} />}
                        onClick={() => openEditDialog(category)}
                        sx={{ textTransform: "none", borderRadius: 1.25 }}
                      >
                        Edit
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        color={active ? "error" : "success"}
                        disabled={Boolean(busy[category.id])}
                        loading={Boolean(busy[category.id])}
                        onClick={() => handleToggle(category)}
                        sx={{ textTransform: "none", borderRadius: 1.25 }}
                      >
                        {active ? "Deactivate" : "Activate"}
                      </Button>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </CardContent>
      </Paper>

      <Dialog
        open={open}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            sx: { borderRadius: 2.5 },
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
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 800
                  }}
                >
                  {isEditing ? "Edit Category" : "Create Category"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEditing
                    ? "Update the information for this category."
                    : "Add a new category to your product menu."}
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

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Category Name"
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
                minRows={3}
                disabled={Boolean(busy[formKey])}
              />

              <Box
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "divider",
                  borderRadius: 1.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="body2" sx={{fontWeight: 700}}>
                    Category status
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Inactive categories can be hidden from customers.
                  </Typography>
                </Box>

                <Chip
                  label={form.active ? "Active" : "Inactive"}
                  color={form.active ? "success" : "default"}
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      active: !previous.active,
                    }))
                  }
                  sx={{ cursor: "pointer", fontWeight: 700 }}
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
              disabled={!form.name.trim() || Boolean(busy[formKey])}
              loading={Boolean(busy[formKey])}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              {isEditing ? "Save Changes" : "Create Category"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

function SummaryCard({ label, value, icon: Icon, color }) {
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
        <Typography
          variant="h5"
          sx={{
            fontWeight: 850
          }}
        >
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}
