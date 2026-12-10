import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { UserRound, Mail, ShieldCheck, CheckCircle2 } from "lucide-react";

import { useAuth } from "../../auth/context/AuthContext";

import sanitizeError from "../../../utils/sanitizeError";

function SectionCard({ children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 2.5 },
        border: 1,
        borderColor: "divider",
        borderRadius: "8px",
      }}
    >
      {children}
    </Paper>
  );
}

function SectionHeading({ icon, title, description }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 2.25 }}>
      <Box
        sx={{
          width: 36,
          height: 36,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          borderRadius: "8px",
          bgcolor: "action.selected",
          color: "primary.main",
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="subtitle1" fontWeight={700}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {description}
        </Typography>
      </Box>
    </Box>
  );
}

export default function ProfilePage() {
  const { user, isLoading, updateProfile } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setFullName(user?.fullName || "");
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateProfile({ fullName: fullName.trim() });
      setSuccess("Your personal information has been updated.");
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ minHeight: 220, display: "grid", placeItems: "center" }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  return (
    <Stack spacing={2}>
      <Box sx={{ mb: 0.5 }}>
        <Typography variant="h6" fontWeight={750}>
          Personal Information
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
          View and update the information associated with your account.
        </Typography>
      </Box>

      <SectionCard>
        <SectionHeading
          icon={<UserRound size={18} />}
          title="Your Profile"
          description="Update your personal details."
        />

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
              label="Full Name"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                setError("");
                setSuccess("");
              }}
              fullWidth
              required
              size="small"
              disabled={saving}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "8px",
                },
              }}
            />

            <Box>
              <Button
                type="submit"
                variant="contained"
                size="small"
                disabled={
                  saving ||
                  !fullName.trim() ||
                  fullName.trim() === user?.fullName
                }
                sx={{
                  minHeight: 36,
                  px: 2,
                  borderRadius: "8px",
                  textTransform: "none",
                  fontWeight: 600,
                  boxShadow: "none",
                }}
              >
                {saving ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  "Save Changes"
                )}
              </Button>
            </Box>
          </Stack>
        </Box>
      </SectionCard>

      <SectionCard>
        <SectionHeading
          icon={<ShieldCheck size={18} />}
          title="Account Overview"
          description="Information about your FoodStore account."
        />

        <Stack
          divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}
        >
          <Box
            sx={{ py: 1.5, display: "flex", gap: 1.5, alignItems: "center" }}
          >
            <Mail size={17} color="currentColor" />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Email address
              </Typography>
              <Typography
                variant="body2"
                fontWeight={600}
                sx={{ overflowWrap: "anywhere" }}
              >
                {user?.email || "Not available"}
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{ py: 1.5, display: "flex", gap: 1.5, alignItems: "center" }}
          >
            <CheckCircle2
              size={17}
              color={user?.emailVerified ? "#2e7d32" : "#ed6c02"}
            />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Email verification
              </Typography>
              <Typography
                variant="body2"
                fontWeight={600}
                color={user?.emailVerified ? "success.main" : "warning.main"}
              >
                {user?.emailVerified ? "Verified" : "Not verified"}
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{ py: 1.5, display: "flex", gap: 1.5, alignItems: "center" }}
          >
            <UserRound size={17} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Account role
              </Typography>
              <Typography
                variant="body2"
                fontWeight={600}
                sx={{ textTransform: "capitalize" }}
              >
                {user?.role?.toLowerCase() || "Customer"}
              </Typography>
            </Box>
          </Box>
        </Stack>
      </SectionCard>
    </Stack>
  );
}
