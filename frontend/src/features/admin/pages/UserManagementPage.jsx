import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  Avatar,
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
  Users,
  RefreshCw,
  X,
  UserRound,
  ShieldCheck,
} from "lucide-react";

import {
  getAdminAccounts,
  createAdminAccount,
  updateAdminAccount,
  deactivateAdminAccount,
} from "../../../services/adminService";

const ROLES = [
  { value: "STAFF", label: "Staff" },
  { value: "CHEF", label: "Chef" },
];

const EMPTY_FORM = {
  fullName: "",
  email: "",
  password: "",
  role: "STAFF",
  enabled: true,
};

function getInitials(name) {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function UserManagementPage() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState({});

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const isEditing = editingId !== null;
  const formKey = editingId ?? "new";

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminAccounts();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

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

  const openEditDialog = (account) => {
    setEditingId(account.id);
    setForm({
      fullName: account.fullName || "",
      email: account.email || "",
      password: "",
      role: account.role || "STAFF",
      enabled: account.enabled !== false,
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
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      role: form.role,
      enabled: form.enabled,
    };

    // Only send a password when creating a new account.
    if (!isEditing) {
      payload.password = form.password;
    }

    try {
      if (isEditing) {
        await updateAdminAccount(editingId, payload);
        setSuccess("Account updated successfully.");
      } else {
        await createAdminAccount(payload);
        setSuccess("Account created successfully.");
      }

      setOpen(false);
      resetForm();
      await loadAccounts();
    } catch (err) {
      setError(err.message || "Unable to save account.");
    } finally {
      setBusy((previous) => ({ ...previous, [formKey]: false }));
    }
  };

  const handleDeactivate = async (account) => {
    if (account.enabled === false) return;

    const confirmed = window.confirm(
      `Deactivate the account for ${account.fullName || account.email}?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");
    setBusy((previous) => ({ ...previous, [account.id]: true }));

    try {
      await deactivateAdminAccount(account.id);

      setAccounts((previous) =>
        previous.map((item) =>
          item.id === account.id ? { ...item, enabled: false } : item,
        ),
      );

      setSuccess("Account deactivated successfully.");
    } catch (err) {
      setError(err.message || "Unable to deactivate account.");
    } finally {
      setBusy((previous) => ({ ...previous, [account.id]: false }));
    }
  };

  const staffCount = accounts.filter(
    (account) => account.role === "STAFF",
  ).length;

  const chefCount = accounts.filter(
    (account) => account.role === "CHEF",
  ).length;

  const activeCount = accounts.filter(
    (account) => account.enabled !== false,
  ).length;

  const inactiveCount = accounts.length - activeCount;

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
            sx={{ fontWeight: 800, letterSpacing: -0.8 }}
          >
            User Management
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Create and manage staff and chef accounts.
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
          Add Account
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
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <AccountSummary
          label="Total Accounts"
          value={accounts.length}
          icon={Users}
          color="primary"
        />
        <AccountSummary
          label="Staff Members"
          value={staffCount}
          icon={UserRound}
          color="info"
        />
        <AccountSummary
          label="Chefs"
          value={chefCount}
          icon={ShieldCheck}
          color="success"
        />
        <AccountSummary
          label="Active Accounts"
          value={activeCount}
          icon={Users}
          color="success"
          secondary={`${inactiveCount} inactive`}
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
                All Accounts
              </Typography>
              <Typography variant="body2" color="text.secondary">
                View account information and manage account status.
              </Typography>
            </Box>

            <IconButton
              onClick={loadAccounts}
              disabled={loading}
              size="small"
              aria-label="Refresh accounts"
            >
              <RefreshCw size={18} />
            </IconButton>
          </Stack>

          {loading ? (
            <Box sx={{ display: "grid", placeItems: "center", py: 6 }}>
              <CircularProgress size={28} />
            </Box>
          ) : accounts.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 6 }}>
              <Users size={34} color="#9e9e9e" />
              <Typography sx={{ fontWeight: 700, mt: 1 }}>
                No accounts found
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Create a staff or chef account to get started.
              </Typography>
              <Button
                onClick={openCreateDialog}
                startIcon={<Plus size={17} />}
                sx={{ mt: 2, textTransform: "none" }}
              >
                Add Account
              </Button>
            </Box>
          ) : (
            <Stack
              divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}
            >
              {accounts.map((account) => {
                const active = account.enabled !== false;
                const isChef = account.role === "CHEF";

                return (
                  <Box
                    key={account.id}
                    sx={{
                      py: 2,
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      flexWrap: { xs: "wrap", sm: "nowrap" },
                    }}
                  >
                    <Avatar
                      sx={{
                        width: 43,
                        height: 43,
                        flexShrink: 0,
                        bgcolor: isChef ? "success.light" : "primary.light",
                        color: isChef ? "success.dark" : "primary.dark",
                        fontSize: 13,
                        fontWeight: 800,
                      }}
                    >
                      {getInitials(account.fullName || account.email)}
                    </Avatar>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        sx={{ fontWeight: 750, overflowWrap: "anywhere" }}
                      >
                        {account.fullName || "Unnamed Account"}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ overflowWrap: "anywhere" }}
                      >
                        {account.email}
                      </Typography>
                    </Box>

                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{ flexShrink: 0, alignItems: "center" }}
                    >
                      <Chip
                        label={account.role}
                        size="small"
                        variant="outlined"
                        color={isChef ? "success" : "primary"}
                        sx={{ fontWeight: 700 }}
                      />

                      <Chip
                        label={active ? "Active" : "Inactive"}
                        size="small"
                        color={active ? "success" : "default"}
                        sx={{ fontWeight: 700 }}
                      />
                    </Stack>

                    <Stack direction="row" spacing={0.75}>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<Pencil size={14} />}
                        onClick={() => openEditDialog(account)}
                        sx={{ textTransform: "none", borderRadius: 1.25 }}
                      >
                        Edit
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        disabled={!active || Boolean(busy[account.id])}
                        loading={Boolean(busy[account.id])}
                        onClick={() => handleDeactivate(account)}
                        sx={{ textTransform: "none", borderRadius: 1.25 }}
                      >
                        Deactivate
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
                    fontWeight: 800,
                  }}
                >
                  {isEditing ? "Edit Account" : "Create Account"}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isEditing
                    ? "Update the staff or chef account information."
                    : "Create an account for a FoodStore team member."}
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
                label="Full Name"
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                required
                fullWidth
                autoFocus
                disabled={Boolean(busy[formKey])}
              />

              <TextField
                label="Email Address"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
                fullWidth
                disabled={Boolean(busy[formKey])}
              />

              {!isEditing && (
                <TextField
                  label="Temporary Password"
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  fullWidth
                  disabled={Boolean(busy[formKey])}
                  helperText="Provide the initial password for this account."
                />
              )}

              <TextField
                select
                label="Account Role"
                name="role"
                value={form.role}
                onChange={handleChange}
                fullWidth
                disabled={Boolean(busy[formKey])}
              >
                {ROLES.map((role) => (
                  <MenuItem key={role.value} value={role.value}>
                    {role.label}
                  </MenuItem>
                ))}
              </TextField>

              {isEditing && (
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
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700
                      }}
                    >
                      Account status
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Current account availability.
                    </Typography>
                  </Box>

                  <Chip
                    label={form.enabled ? "Active" : "Inactive"}
                    color={form.enabled ? "success" : "default"}
                    onClick={() =>
                      setForm((previous) => ({
                        ...previous,
                        enabled: !previous.enabled,
                      }))
                    }
                    sx={{ cursor: "pointer", fontWeight: 700 }}
                  />
                </Box>
              )}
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
                !form.fullName.trim() ||
                !form.email.trim() ||
                (!isEditing && !form.password) ||
                Boolean(busy[formKey])
              }
              loading={Boolean(busy[formKey])}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              {isEditing ? "Save Changes" : "Create Account"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

function AccountSummary({ label, value, icon: Icon, color, secondary }) {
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

      <Box sx={{ minWidth: 0 }}>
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
        {secondary && (
          <Typography variant="caption" color="text.secondary">
            {secondary}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}
