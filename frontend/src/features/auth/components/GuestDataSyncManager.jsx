import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";

import { useAuth } from "../context/AuthContext";
import {
  checkGuestDataStatus,
  synchronizeGuestData,
} from "../../../services/guestDataSyncApi";
import { verifyCode, resendCode } from "../../../services/authService";

import sanitizeError from "../../../utils/sanitizeError";

export default function GuestDataSyncManager() {
  const { user, confirmVerificationCode, requestVerificationCode } = useAuth();

  const checkedUserId = useRef(null);
  const countdownTimer = useRef(null);

  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Sync verification (OTC code) state
  const [syncCodeRequired, setSyncCodeRequired] = useState(false);
  const [syncVerificationEmail, setSyncVerificationEmail] = useState("");
  const [syncCode, setSyncCode] = useState("");
  const [syncCodeError, setSyncCodeError] = useState("");
  const [isVerifyingSyncCode, setIsVerifyingSyncCode] = useState(false);
  const [syncResendCountdown, setSyncResendCountdown] = useState(0);
  const [pendingCartChoice, setPendingCartChoice] = useState(null);

  useEffect(() => {
    if (!user?.id || user.role !== "CUSTOMER") {
      checkedUserId.current = null;
      return;
    }

    if (checkedUserId.current === user.id) {
      return;
    }

    checkedUserId.current = user.id;

    let cancelled = false;

    async function checkForGuestData() {
      try {
        const result = await checkGuestDataStatus();

        if (cancelled) return;

        if (result?.hasData && !result?.alreadySynchronized) {
          setStatus(result);
          setOpen(true);
        }
      } catch (err) {
        console.error("Could not check guest data:", err);
      }
    }

    checkForGuestData();

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (syncResendCountdown > 0) {
      countdownTimer.current = setInterval(() => {
        setSyncResendCountdown((current) =>
          current <= 1 ? 0 : current - 1,
        );
      }, 1000);
    } else {
      clearInterval(countdownTimer.current);
      countdownTimer.current = null;
    }

    return () => clearInterval(countdownTimer.current);
  }, [syncResendCountdown]);

  useEffect(() => {
    return () => clearInterval(countdownTimer.current);
  }, []);

  const handleClose = () => {
    if (loading) return;

    setOpen(false);
    setConfirmReplace(false);
    setStatus(null);
    setError("");
    setSuccess("");
    setSyncCodeRequired(false);
    setSyncVerificationEmail("");
    setSyncCode("");
    setSyncCodeError("");
    setIsVerifyingSyncCode(false);
    setSyncResendCountdown(0);
    setPendingCartChoice(null);
  };

  const handleSynchronize = async (cartChoice = null) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await synchronizeGuestData(cartChoice);

      // Backend returns 202 ACCEPTED when email verification is required first.
      if (result?.requiresCode === true) {
        setPendingCartChoice(cartChoice);
        setSyncVerificationEmail(result.email || "");
        setSyncCode("");
        setSyncCodeError("");
        setSyncCodeRequired(true);
        return;
      }

      setSuccess(result?.message || "Your guest data has been synchronized.");

      window.setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err) {
      setError(sanitizeError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSyncVerify = async () => {
    setSyncCodeError("");
    setIsVerifyingSyncCode(true);

    try {
      await confirmVerificationCode({
        email: syncVerificationEmail,
        code: syncCode,
        purpose: "GUEST_SYNC",
      });

      setSyncCodeRequired(false);

      // Retry the synchronization with the pending cart choice.
      if (pendingCartChoice !== null) {
        const choice = pendingCartChoice;
        setPendingCartChoice(null);
        await handleSynchronize(choice);
      } else {
        await handleSynchronize();
      }
    } catch (err) {
      setSyncCodeError(sanitizeError(err));
    } finally {
      setIsVerifyingSyncCode(false);
    }
  };

  const handleSyncResend = async () => {
    if (syncResendCountdown > 0 || isVerifyingSyncCode) return;

    setSyncCodeError("");

    try {
      await requestVerificationCode({ email: syncVerificationEmail, purpose: "GUEST_SYNC" });
      setSyncResendCountdown(60);
    } catch (err) {
      setSyncCodeError(sanitizeError(err));
    }
  };

  const handleKeepAccountCart = () => {
    handleSynchronize("KEEP_ACCOUNT_CART");
  };

  const handleKeepGuestCart = () => {
    setConfirmReplace(true);
    setError("");
  };

  const handleConfirmReplace = () => {
    handleSynchronize("KEEP_GUEST_CART");
  };

  const hasCartConflict = Boolean(status?.cartConflict);

  return (
    <>
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
        <DialogTitle>
          {confirmReplace
            ? "Replace your account cart?"
            : syncCodeRequired
            ? "Verify your email"
            : "Guest data found"}
        </DialogTitle>

        <DialogContent>
          {!confirmReplace ? (
            <>
              {syncCodeRequired ? (
                <>
                  <DialogContentText>
                    A 6-digit code was sent to {syncVerificationEmail}. Enter it
                    below to verify your email before syncing your guest data.
                  </DialogContentText>

                  {syncCodeError && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {syncCodeError}
                    </Alert>
                  )}

                  <TextField
                    label="Verification Code"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={syncCode}
                    onChange={(event) => {
                      setSyncCode(event.target.value);
                      setSyncCodeError("");
                    }}
                    autoComplete="one-time-code"
                    placeholder="######"
                    required
                    fullWidth
                    disabled={isVerifyingSyncCode}
                    autoFocus
                  />
                </>
              ) : (
                <>
                  <DialogContentText>
                    We found guest data from this browser. Would you like to transfer
                    it to your account?
                  </DialogContentText>

                  {status && (
                    <Alert
                      severity={hasCartConflict ? "warning" : "info"}
                      sx={{ mt: 2 }}
                    >
                      {status.hasCart
                        ? "Your guest shopping cart is available."
                        : "No guest shopping cart found."}

                      {status.ordersCount > 0 &&
                        ` You also have ${status.ordersCount} guest ${
                          status.ordersCount === 1 ? "order" : "orders"
                        }.`}

                      {hasCartConflict && (
                        <>
                          {" "}
                          Your account already has a cart. Choose which cart you want
                          to keep.
                        </>
                      )}
                    </Alert>
                  )}

                  {error && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {error}
                    </Alert>
                  )}

                  {success && (
                    <Alert severity="success" sx={{ mt: 2 }}>
                      {success}
                    </Alert>
                  )}
                </>
              )}
            </>
          ) : (
            <>
              <DialogContentText>
                Your existing account cart and all its items will be permanently
                removed. Your guest cart will then become your account cart.
              </DialogContentText>

              <Alert severity="warning" sx={{ mt: 2 }}>
                This action cannot be undone. Your guest orders will also be
                synchronized.
              </Alert>

              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2, flexWrap: "wrap" }}>
          {confirmReplace ? (
            <>
              <Button
                onClick={() => setConfirmReplace(false)}
                disabled={loading}
                color="inherit"
              >
                Go back
              </Button>

              <Button
                onClick={handleConfirmReplace}
                variant="contained"
                color="error"
                disabled={loading || Boolean(success)}
              >
                {loading ? (
                  <CircularProgress size={22} color="inherit" />
                ) : (
                  "Yes, replace my cart"
                )}
              </Button>
            </>
          ) : (
            <>
              {syncCodeRequired ? (
                <>
                  <Button
                    onClick={handleClose}
                    disabled={loading}
                    color="inherit"
                  >
                    Cancel
                  </Button>

                  <Button
                    onClick={handleSyncVerify}
                    variant="contained"
                    disabled={isVerifyingSyncCode || syncCode.length !== 6}
                  >
                    {isVerifyingSyncCode ? "Verifying..." : "Verify Code"}
                  </Button>

                  <Button
                    onClick={handleSyncResend}
                    disabled={syncResendCountdown > 0 || isVerifyingSyncCode}
                    color="inherit"
                    sx={{
                      p: 0,
                      textTransform: "none",
                      fontSize: "0.875rem",
                      minWidth: 0,
                      boxShadow: "none",
                      "&:hover": {
                        backgroundColor: "transparent",
                      },
                    }}
                  >
                    {syncResendCountdown > 0
                      ? `Resend code in ${syncResendCountdown}s`
                      : "Resend code"}
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={handleClose} disabled={loading} color="inherit">
                    Cancel
                  </Button>

                  {hasCartConflict ? (
                    <>
                      <Button
                        onClick={handleKeepAccountCart}
                        disabled={loading || Boolean(success)}
                        variant="outlined"
                      >
                        {loading ? (
                          <CircularProgress size={22} />
                        ) : (
                          "Keep account cart"
                        )}
                      </Button>

                      <Button
                        onClick={handleKeepGuestCart}
                        disabled={loading || Boolean(success)}
                        variant="contained"
                      >
                        Keep guest cart
                      </Button>
                    </>
                  ) : (
                    <Button
                      onClick={() => handleSynchronize()}
                      variant="contained"
                      disabled={loading || Boolean(success)}
                    >
                      {loading ? (
                        <CircularProgress size={22} color="inherit" />
                      ) : (
                        "Sync my data"
                      )}
                    </Button>
                  )}
                </>
              )}
            </>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
