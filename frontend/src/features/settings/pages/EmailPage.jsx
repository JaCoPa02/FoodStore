import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { AtSign, MailCheck } from "lucide-react";
import { useAuth } from "../../auth/context/AuthContext";

import sanitizeError from "../../../utils/sanitizeError";

export default function EmailPage() {
  const { user, changeEmail, verifyEmailChange, refreshUser } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [code, setCode] = useState("");
  const [verifyError, setVerifyError] = useState("");

  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      borderRadius: "8px",
    },
  };

  const handleRequestChange = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await changeEmail({
        currentPassword,
        newEmail,
      });

      if (result?.requiresCode === true) {
        setPendingEmail(result?.email || newEmail);
        setCode("");
        setVerifyError("");
        setDialogOpen(true);
        setCurrentPassword("");
        setNewEmail("");
      } else {
        setSuccess(result?.message || "Email change requested.");
      }
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setVerifyLoading(true);
    setVerifyError("");

    try {
      await verifyEmailChange({
        newEmail: pendingEmail,
        code,
      });

      setDialogOpen(false);
      setSuccess("Your email address has been updated successfully.");
      await refreshUser();
    } catch (err) {
      setVerifyError(sanitizeError(err));
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <>
      <Stack spacing={2}>
        <Box sx={{ mb: 0.5 }}>
          <Typography variant="h6" fontWeight={750}>
            Email Address
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
            Manage the email address connected to your FoodStore account.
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
              <AtSign size={18} />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={700}>
                Current Email
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Your currently registered email address.
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{
              p: 1.75,
              bgcolor: "action.hover",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">
                Registered email
              </Typography>
              <Typography
                variant="body2"
                fontWeight={600}
                sx={{ overflowWrap: "anywhere" }}
              >
                {user?.email || "Not available"}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                color: user?.emailVerified ? "success.main" : "warning.main",
              }}
            >
              <MailCheck size={16} />
              <Typography variant="caption" fontWeight={600}>
                {user?.emailVerified ? "Verified" : "Not verified"}
              </Typography>
            </Box>
          </Box>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2.5 },
            border: 1,
            borderColor: "divider",
            borderRadius: "8px",
          }}
        >
          <Typography variant="subtitle1" fontWeight={700}>
            Request Email Change
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.4, mb: 2.25 }}
          >
            Confirm your password and enter the new email address. We'll send a
            verification code to that address.
          </Typography>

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

          <Box component="form" onSubmit={handleRequestChange}>
            <Stack spacing={2}>
              <TextField
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                autoComplete="current-password"
                size="small"
                fullWidth
                required
                disabled={loading}
                sx={fieldSx}
              />

              <TextField
                label="New Email Address"
                type="email"
                value={newEmail}
                onChange={(event) => {
                  setNewEmail(event.target.value);
                  setError("");
                  setSuccess("");
                }}
                autoComplete="email"
                size="small"
                fullWidth
                required
                disabled={loading}
                sx={fieldSx}
              />

              <Box>
                <Button
                  type="submit"
                  variant="contained"
                  size="small"
                  disabled={loading || !currentPassword || !newEmail}
                  sx={{
                    minHeight: 36,
                    minWidth: 160,
                    borderRadius: "8px",
                    textTransform: "none",
                    fontWeight: 600,
                    boxShadow: "none",
                  }}
                >
                  {loading ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    "Request Email Change"
                  )}
                </Button>
              </Box>
            </Stack>
          </Box>
        </Paper>
      </Stack>

      <Dialog
        open={dialogOpen}
        onClose={() => {
          if (!verifyLoading) setDialogOpen(false);
        }}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: { borderRadius: "8px" },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Verify New Email</DialogTitle>

        <DialogContent>
          <DialogContentText>
            A six-digit verification code was sent to{" "}
            <Box
              component="span"
              sx={{ color: "text.primary", fontWeight: 600 }}
            >
              {pendingEmail}
            </Box>
            . Enter the code to complete your email change.
          </DialogContentText>

          {verifyError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {verifyError}
            </Alert>
          )}

          <Box component="form" id="verify-email-form" onSubmit={handleVerify}>
            <TextField
              label="Verification Code"
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                setVerifyError("");
              }}
              inputProps={{
                maxLength: 6,
                inputMode: "numeric",
              }}
              autoComplete="one-time-code"
              placeholder="000000"
              size="small"
              fullWidth
              required
              disabled={verifyLoading}
              sx={{ mt: 2, ...fieldSx }}
            />
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            color="inherit"
            onClick={() => setDialogOpen(false)}
            disabled={verifyLoading}
            sx={{ borderRadius: "8px", textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="verify-email-form"
            variant="contained"
            disabled={verifyLoading || code.length !== 6}
            sx={{
              minWidth: 110,
              borderRadius: "8px",
              textTransform: "none",
              boxShadow: "none",
            }}
          >
            {verifyLoading ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              "Verify Email"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
