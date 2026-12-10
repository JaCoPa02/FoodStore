import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
  Divider,
} from "@mui/material";

import { KeyRound, ShieldCheck } from "lucide-react";
import { useAuth } from "../../auth/context/AuthContext";

import sanitizeError from "../../../utils/sanitizeError";

export default function SecurityPage() {
  const { changePassword } = useAuth();

  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (formData.newPassword !== formData.confirmPassword) {
      setError("Your new password and confirmation do not match.");
      return;
    }

    if (formData.currentPassword === formData.newPassword) {
      setError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    setLoading(true);

    try {
      await changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setSuccess("Your password has been changed successfully.");
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
    }
  };

  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      borderRadius: "8px",
    },
  };

  return (
    <Stack spacing={2}>
      <Box sx={{ mb: 0.5 }}>
        <Typography variant="h6" fontWeight={750}>
          Password & Security
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
          Update your password to keep your account secure.
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 2.5 },
          border: 1,
          borderColor: "divider",
          borderRadius: "8px",
        }}
      >
        <Box
          sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 2.25 }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              display: "grid",
              placeItems: "center",
              borderRadius: "8px",
              bgcolor: "action.selected",
              color: "primary.main",
            }}
          >
            <KeyRound size={18} />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              Change Password
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Enter your current password and choose a new one.
            </Typography>
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Current Password"
              name="currentPassword"
              type="password"
              value={formData.currentPassword}
              onChange={handleChange}
              autoComplete="current-password"
              size="small"
              fullWidth
              required
              disabled={loading}
              sx={fieldSx}
            />

            <Divider />

            <TextField
              label="New Password"
              name="newPassword"
              type="password"
              value={formData.newPassword}
              onChange={handleChange}
              autoComplete="new-password"
              size="small"
              fullWidth
              required
              disabled={loading}
              sx={fieldSx}
            />

            <TextField
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              size="small"
              fullWidth
              required
              disabled={loading}
              sx={fieldSx}
            />

            <Box
              sx={{
                display: "flex",
                alignItems: { xs: "flex-start", sm: "center" },
                flexDirection: { xs: "column", sm: "row" },
                gap: 1.5,
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                <ShieldCheck size={15} />
                <Typography variant="caption" color="text.secondary">
                  Choose a password you don't use elsewhere.
                </Typography>
              </Box>

              <Button
                type="submit"
                variant="contained"
                size="small"
                disabled={
                  loading ||
                  !formData.currentPassword ||
                  !formData.newPassword ||
                  !formData.confirmPassword
                }
                sx={{
                  minHeight: 36,
                  minWidth: 140,
                  borderRadius: "8px",
                  textTransform: "none",
                  fontWeight: 600,
                  boxShadow: "none",
                }}
              >
                {loading ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  "Update Password"
                )}
              </Button>
            </Box>
          </Stack>
        </Box>
      </Paper>
    </Stack>
  );
}
