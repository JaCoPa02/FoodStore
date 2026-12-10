import { useEffect, useRef, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Container,
  FormControlLabel,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";

import { useAuth } from "../context/AuthContext";

import sanitizeError from "../../../utils/sanitizeError";

/* =========================================
   ANIMATION SETTINGS
========================================= */

const PANEL_DURATION = 700;

// Seconds a customer must wait between resend requests for the same email.
const RESEND_COOLDOWN_SECONDS = 60;

const FORM_CROSSFADE_START = 0;
const FORM_CROSSFADE_DURATION = PANEL_DURATION;

const PROMO_FADE_OUT_DURATION = 240;
const PROMO_FADE_IN_DURATION = 420;
const PROMO_REVEAL_DELAY = 30;

/* =========================================
   FORM PANEL BACKGROUND
========================================= */

const getFormPanelBackground = (theme) => {
  const isDark = theme.palette.mode === "dark";

  return {
    backgroundColor: theme.palette.background.paper,

    backgroundImage: `
      linear-gradient(
        132deg,
        transparent 0%,
        transparent 72%,
        rgba(11, 21, 55, ${isDark ? 0.95 : 0.12}) 72.2%,
        rgba(11, 21, 55, ${isDark ? 0.95 : 0.12}) 77%,
        transparent 77.2%
      ),
      linear-gradient(
        132deg,
        transparent 0%,
        transparent 78%,
        rgba(19, 168, 224, ${isDark ? 0.85 : 0.65}) 78.2%,
        rgba(19, 168, 224, ${isDark ? 0.85 : 0.65}) 81%,
        transparent 81.2%
      ),
      linear-gradient(
        312deg,
        transparent 0%,
        transparent 83%,
        rgba(11, 21, 55, ${isDark ? 0.9 : 0.1}) 83.2%,
        rgba(11, 21, 55, ${isDark ? 0.9 : 0.1}) 87%,
        transparent 87.2%
      ),
      linear-gradient(
        312deg,
        transparent 0%,
        transparent 88%,
        rgba(19, 168, 224, ${isDark ? 0.85 : 0.65}) 88.2%,
        rgba(19, 168, 224, ${isDark ? 0.85 : 0.65}) 91%,
        transparent 91.2%
      )
    `,

    backgroundRepeat: "no-repeat",
    backgroundSize: "100% 100%",
  };
};

/* =========================================
   SCROLLBAR HIDING
========================================= */

const hideScrollbars = {
  scrollbarWidth: "none",
  msOverflowStyle: "none",

  "&::-webkit-scrollbar": {
    display: "none",
    width: 0,
    height: 0,
  },
};

/* =========================================
   THEME-AWARE FORM STYLES
========================================= */

const getFieldSx = (theme) => ({
  "& .MuiOutlinedInput-root": {
    borderRadius: 1,
    backgroundColor: theme.palette.action.hover,

    "& fieldset": {
      borderColor: theme.palette.divider,
    },

    "&:hover fieldset": {
      borderColor: theme.palette.primary.main,
    },

    "&.Mui-focused fieldset": {
      borderColor: theme.palette.primary.main,
      borderWidth: 1,
    },
  },

  "& .MuiInputBase-input": {
    color: theme.palette.text.primary,
  },

  "& .MuiInputLabel-root": {
    color: theme.palette.text.secondary,
  },

  "& .MuiInputLabel-root.Mui-focused": {
    color: theme.palette.primary.main,
  },

  "& .MuiFormHelperText-root": {
    color: theme.palette.text.secondary,
    ml: 1.5,
  },
});

const getSubmitButtonSx = (theme) => ({
  py: 1.45,
  borderRadius: 2,
  fontWeight: 700,
  fontSize: "0.95rem",
  textTransform: "none",

  backgroundColor: theme.palette.primary.main,
  boxShadow: "none",

  "&:hover": {
    backgroundColor: theme.palette.primary.dark,
    boxShadow: `0 5px 18px ${theme.palette.primary.main}35`,
  },

  "&.Mui-disabled": {
    backgroundColor: theme.palette.action.disabledBackground,
  },
});

/* =========================================
   FORM HEADING
========================================= */

function FormHeading({ eyebrow, title, description }) {
  const theme = useTheme();

  return (
    <Box>
      <Typography
        variant="overline"
        sx={{
          display: "block",
          color: theme.palette.primary.main,
          fontWeight: 800,
          letterSpacing: 2,
          lineHeight: 1.5,
          mb: 1,
        }}
      >
        {eyebrow}
      </Typography>

      <Typography
        variant="h4"
        sx={{
          color: theme.palette.text.primary,
          fontSize: {
            xs: "1.7rem",
            sm: "1.85rem",
            lg: "2rem",
          },
          letterSpacing: "-0.7px",
          lineHeight: 1.2,
          mb: 1,
          fontWeight: 800
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          color: theme.palette.text.secondary,
          fontSize: "0.95rem",
          lineHeight: 1.6,
        }}
      >
        {description}
      </Typography>
    </Box>
  );
}

/* =========================================
   LOGIN FORM
========================================= */

function LoginForm({
  onSubmit,
  formData,
  onChange,
  error,
  isSubmitting,
  registrationSuccess,
  onSwitch,
  trustBrowser,
  onTrustBrowserChange,
}) {
  const theme = useTheme();

  return (
    <Stack spacing={{ xs: 2.5, sm: 3 }}>
      <FormHeading
        eyebrow="WELCOME TO FOODSTORE"
        title="Welcome back"
        description="Sign in to your account to continue ordering."
      />

      {registrationSuccess && (
        <Alert severity="success">
          Your account has been created successfully. You can now sign in.
        </Alert>
      )}

      {error && <Alert severity="error">{error}</Alert>}

      <Box component="form" onSubmit={onSubmit}>
        <Stack spacing={2.5}>
          <TextField
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={onChange}
            placeholder="you@example.com"
            autoComplete="email"
            required
            fullWidth
            disabled={isSubmitting}
            sx={getFieldSx(theme)}
          />

          <TextField
            label="Password"
            name="password"
            type="password"
            value={formData.password}
            onChange={onChange}
            autoComplete="current-password"
            required
            fullWidth
            disabled={isSubmitting}
            sx={getFieldSx(theme)}
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={trustBrowser}
                onChange={onTrustBrowserChange}
                disabled={isSubmitting}
                color="primary"
                inputProps={{ "aria-label": "Trust this browser for 7 days" }}
              />
            }
            label="Trust this browser for 7 days"
            labelPlacement="end"
            sx={{ mt: 1, ml: 0 }}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={isSubmitting}
            sx={getSubmitButtonSx(theme)}
          >
            {isSubmitting ? "Signing In..." : "Sign In"}
          </Button>
        </Stack>
      </Box>

      <Stack spacing={1.5} sx={{ alignItems: "center" }}>
        <Typography
          sx={{
            color: theme.palette.text.primary,
            fontSize: "0.875rem",
            textAlign: "center",
          }}
        >
          Don't have an account?{" "}
          <Link
            component="button"
            type="button"
            onClick={onSwitch}
            underline="hover"
            sx={{
              color: theme.palette.primary.main,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Create an account
          </Link>
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: theme.palette.text.secondary,
          }}
        >
          <Link
            component={RouterLink}
            to="/"
            underline="hover"
            sx={{
              color: theme.palette.text.secondary,

              "&:hover": {
                color: theme.palette.text.primary,
              },
            }}
          >
            Continue as a guest
          </Link>
        </Typography>
      </Stack>
    </Stack>
  );
}

/* =========================================
   REGISTER FORM
========================================= */

function RegisterForm({
  onSubmit,
  formData,
  onChange,
  error,
  isSubmitting,
  onSwitch,
}) {
  const theme = useTheme();

  return (
    <Stack spacing={{ xs: 2.5, sm: 3 }}>
      <FormHeading
        eyebrow="GET STARTED"
        title="Create your account"
        description="Join FoodStore and make ordering easier."
      />

      {error && <Alert severity="error">{error}</Alert>}

      <Box component="form" onSubmit={onSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Full Name"
            name="fullName"
            value={formData.fullName}
            onChange={onChange}
            autoComplete="name"
            required
            fullWidth
            disabled={isSubmitting}
            sx={getFieldSx(theme)}
          />

          <TextField
            label="Email Address"
            name="email"
            type="email"
            value={formData.email}
            onChange={onChange}
            autoComplete="email"
            required
            fullWidth
            disabled={isSubmitting}
            sx={getFieldSx(theme)}
          />

          <TextField
            label="Password"
            name="password"
            type="password"
            value={formData.password}
            onChange={onChange}
            autoComplete="new-password"
            helperText="Must contain at least 8 characters."
            required
            fullWidth
            disabled={isSubmitting}
            sx={getFieldSx(theme)}
          />

          <TextField
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={onChange}
            autoComplete="new-password"
            required
            fullWidth
            disabled={isSubmitting}
            sx={getFieldSx(theme)}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={isSubmitting}
            sx={getSubmitButtonSx(theme)}
          >
            {isSubmitting ? "Creating Account..." : "Create Account"}
          </Button>
        </Stack>
      </Box>

      <Stack spacing={1.5} sx={{ alignItems: "center" }}>
        <Typography
          sx={{
            color: theme.palette.text.primary,
            fontSize: "0.875rem",
            textAlign: "center",
          }}
        >
          Already have an account?{" "}
          <Link
            component="button"
            type="button"
            onClick={onSwitch}
            underline="hover"
            sx={{
              color: theme.palette.primary.main,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Sign In
          </Link>
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: theme.palette.text.secondary,
          }}
        >
          <Link
            component={RouterLink}
            to="/"
            underline="hover"
            sx={{
              color: theme.palette.text.secondary,

              "&:hover": {
                color: theme.palette.text.primary,
              },
            }}
          >
            Continue as a guest
          </Link>
        </Typography>
      </Stack>
    </Stack>
  );
}

/* =========================================
   PROMOTIONAL SLIDING PANEL
========================================= */

function PromoPanel({ mode }) {
  const [displayedMode, setDisplayedMode] = useState(mode);
  const [contentVisible, setContentVisible] = useState(true);

  const displayedModeRef = useRef(mode);
  const transitionTimer = useRef(null);
  const revealTimer = useRef(null);

  const isRegister = displayedMode === "register";

  const content = isRegister
    ? {
        image: "/auth_img/rightside.jpg",
        title: "Good food brings people together.",
        description:
          "Discover delicious meals, explore new flavors, and enjoy convenient ordering with FoodStore.",
      }
    : {
        image: "/auth_img/leftside.jpg",
        title: "Your next favorite meal awaits.",
        description:
          "Create an account and make your food ordering experience easier and more enjoyable.",
      };

  useEffect(() => {
    if (mode === displayedModeRef.current) return;

    clearTimeout(transitionTimer.current);
    clearTimeout(revealTimer.current);

    setContentVisible(false);

    transitionTimer.current = setTimeout(() => {
      displayedModeRef.current = mode;
      setDisplayedMode(mode);

      revealTimer.current = setTimeout(() => {
        setContentVisible(true);
      }, PROMO_REVEAL_DELAY);
    }, PROMO_FADE_OUT_DURATION);

    return () => {
      clearTimeout(transitionTimer.current);
      clearTimeout(revealTimer.current);
    };
  }, [mode]);

  useEffect(() => {
    return () => {
      clearTimeout(transitionTimer.current);
      clearTimeout(revealTimer.current);
    };
  }, []);

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        color: "#FFFFFF",
        bgcolor: "#031832",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url("${content.image}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",

          opacity: contentVisible ? 1 : 0,

          transition: contentVisible
            ? `opacity ${PROMO_FADE_IN_DURATION}ms ease`
            : `opacity ${PROMO_FADE_OUT_DURATION}ms ease`,
        }}
      />

      <Box
        sx={{
          position: "absolute",
          inset: 0,

          background: `
            linear-gradient(
              180deg,
              rgba(3, 24, 52, 0.35) 0%,
              rgba(3, 24, 52, 0.05) 35%,
              rgba(3, 15, 36, 0.55) 65%,
              rgba(2, 12, 30, 0.94) 100%
            )
          `,
        }}
      />

      <Box
        sx={{
          position: "absolute",
          top: { lg: 35, xl: 42 },
          left: 0,
          right: 0,
          zIndex: 1,

          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        <Typography
          sx={{
            fontSize: { lg: "2.2rem", xl: "2.5rem" },
            lineHeight: 1,
          }}
        >
          ♧
        </Typography>

        <Typography
          variant="h5"
          sx={{
            fontSize: { lg: "1.5rem", xl: "1.8rem", fontWeight: 800, letterSpacing: 3 },
          }}
        >
          FOODSTORE
        </Typography>
      </Box>

      <Box
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: { lg: 55, xl: 75 },
          zIndex: 1,

          px: { lg: 3, xl: 5 },
          textAlign: "center",

          opacity: contentVisible ? 1 : 0,
          transform: contentVisible ? "translateY(0)" : "translateY(14px)",

          transition: contentVisible
            ? `
                opacity ${PROMO_FADE_IN_DURATION}ms ease,
                transform ${PROMO_FADE_IN_DURATION}ms cubic-bezier(0.22, 1, 0.36, 1)
              `
            : `
                opacity ${PROMO_FADE_OUT_DURATION}ms ease,
                transform ${PROMO_FADE_OUT_DURATION}ms ease
              `,
        }}
      >
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            fontSize: { lg: "1.8rem", xl: "2.1rem" },
            textShadow: "0 3px 12px rgba(0,0,0,0.45)",
            mb: 2,
            lineHeight: 1.2,
            fontWeight: 800,
          }}
        >
          {content.title}
        </Typography>

        <Typography
          sx={{
            color: "rgba(255,255,255,0.92)",
            maxWidth: 390,
            mx: "auto",
            lineHeight: 1.7,
            fontSize: { lg: "0.9rem", xl: "1rem" },
            textShadow: "0 2px 8px rgba(0,0,0,0.5)",
          }}
        >
          {content.description}
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            mt: { lg: 3, xl: 5 },
          }}
        >
          <Box
            sx={{
              height: "1px",
              width: 45,
              bgcolor: "rgba(255,255,255,0.7)",
            }}
          />

          <Typography
            variant="caption"
            sx={{
              color: "rgba(255,255,255,0.9)",
              letterSpacing: 3,
              whiteSpace: "nowrap",
              fontSize: "0.65rem",
            }}
          >
            MADE FOR FOOD LOVERS
          </Typography>

          <Box
            sx={{
              height: "1px",
              width: 45,
              bgcolor: "rgba(255,255,255,0.7)",
            }}
          />
        </Box>
      </Box>
    </Box>
  );
}

/* =========================================
   VERIFICATION CODE FORM
========================================= */

function VerificationCodeForm({
  email,
  code,
  onChangeCode,
  error,
  isVerifying,
  resendCountdown,
  onVerify,
  onResend,
  onSignIn,
  showSignIn,
  trustBrowser,
  onTrustBrowserChange,
}) {
  const theme = useTheme();

  return (
    <Stack spacing={{ xs: 2.5, sm: 3 }}>
      <FormHeading
        eyebrow="VERIFY YOUR EMAIL"
        title={showSignIn ? "Email verified" : "Enter your code"}
        description={
          showSignIn
            ? "Your email address has been verified. You can now sign in to your account."
            : `A 6-digit code was sent to ${email}. Enter it below to verify your email address.`
        }
      />

      {error && <Alert severity="error">{error}</Alert>}

      {!showSignIn && (
        <Box component="form" onSubmit={onVerify}>
          <Stack spacing={2}>
            <TextField
              label="Verification Code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={onChangeCode}
              autoComplete="one-time-code"
              placeholder="######"
              required
              fullWidth
              disabled={isVerifying}
              sx={getFieldSx(theme)}
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={trustBrowser}
                  onChange={onTrustBrowserChange}
                  disabled={isVerifying}
                  color="primary"
                  inputProps={{ "aria-label": "Trust this browser for 7 days" }}
                />
              }
              label="Trust this browser for 7 days"
              labelPlacement="end"
              sx={{ mt: 1, ml: 0 }}
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={isVerifying || code.length !== 6}
              sx={getSubmitButtonSx(theme)}
            >
              {isVerifying ? "Verifying..." : "Verify Code"}
            </Button>
          </Stack>
        </Box>
      )}

      {showSignIn && (
        <Alert severity="success">
          Your email address has been verified. You can now sign in.
        </Alert>
      )}

      <Stack spacing={1} sx={{ alignItems: "center" }}>
        {!showSignIn && resendCountdown > 0 && (
          <Typography
            sx={{
              color: theme.palette.text.secondary,
              fontSize: "0.875rem",
            }}
          >
            A new code can be sent in {resendCountdown} seconds
          </Typography>
        )}

        {!showSignIn && (
          <Button
            type="button"
            onClick={onResend}
            disabled={resendCountdown > 0 || isVerifying}
            sx={{
              color: theme.palette.primary.main,
              fontWeight: 600,
              cursor: "pointer",
              textTransform: "none",
              fontSize: "0.875rem",
              p: 0,
              minWidth: 0,
              boxShadow: "none",
              "&:hover": {
                backgroundColor: "transparent",
              },
            }}
          >
            {resendCountdown > 0
              ? `Resend code in ${resendCountdown}s`
              : "Resend code"}
          </Button>
        )}

        {showSignIn && (
          <Button
            type="button"
            onClick={onSignIn}
            variant="outlined"
            fullWidth
            disabled={isVerifying}
            sx={{
              mt: 2,
              border: `1px solid ${theme.palette.divider}`,
              color: theme.palette.primary.main,
              fontWeight: 600,
              textTransform: "none",
              fontSize: "0.95rem",
              py: 1.45,
              "&:hover": {
                borderColor: theme.palette.primary.main,
              },
            }}
          >
            Sign in to your account
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

/* =========================================
   AUTH PAGE
========================================= */

function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();

  const {
    signIn,
    signUp,
    confirmVerificationCode,
    requestVerificationCode,
    isAuthenticated,
    isLoading,
    refreshUser,
  } = useAuth();

  const initialMode = location.pathname === "/register" ? "register" : "login";

  const [mode, setMode] = useState(initialMode);
  const [formDisplayMode, setFormDisplayMode] = useState(initialMode);
  const [formFadeStarted, setFormFadeStarted] = useState(false);

  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
  });

  const [registerData, setRegisterData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [loginError, setLoginError] = useState("");
  const [registerError, setRegisterError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [trustBrowser, setTrustBrowser] = useState(false);

  const formFadeTimer = useRef(null);
  const formFinishTimer = useRef(null);
  const countdownTimer = useRef(null);

  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationComplete, setVerificationComplete] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [verificationSource, setVerificationSource] = useState("login");

  const registrationSuccess = location.state?.registered === true;
  const verificationSuccess = location.state?.verified === true;
  const isRegister = mode === "register";

  const clearFormTimers = () => {
    clearTimeout(formFadeTimer.current);
    clearTimeout(formFinishTimer.current);
    clearInterval(countdownTimer.current);

    formFadeTimer.current = null;
    formFinishTimer.current = null;
    countdownTimer.current = null;
  };

  const startModeTransition = (nextMode) => {
    if (nextMode === mode) return;

    clearFormTimers();

    setMode(nextMode);
    setFormFadeStarted(false);

    formFadeTimer.current = setTimeout(() => {
      setFormFadeStarted(true);

      formFinishTimer.current = setTimeout(() => {
        setFormDisplayMode(nextMode);
        setFormFadeStarted(false);

        formFadeTimer.current = null;
        formFinishTimer.current = null;
      }, FORM_CROSSFADE_DURATION);
    }, FORM_CROSSFADE_START);
  };

  useEffect(() => {
    // The verification screen is not tied to the /login or /register route.
    if (mode === "verify") return;

    const nextMode = location.pathname === "/register" ? "register" : "login";

    if (nextMode !== mode) {
      clearFormTimers();

      setMode(nextMode);
      setFormDisplayMode(nextMode);
      setFormFadeStarted(false);
    }
  }, [location.pathname, mode]);

  useEffect(() => {
    return () => {
      clearFormTimers();
    };
  }, []);

  // Redirect already-authenticated users away from the login page.
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const switchMode = (nextMode) => {
    if ((isSubmitting || isVerifying) || nextMode === mode) return;

    if (nextMode === "verify") {
      setMode("verify");
      setFormDisplayMode("verify");
      setFormFadeStarted(false);
      return;
    }

    startModeTransition(nextMode);

    navigate(nextMode === "register" ? "/register" : "/login", {
      state: null,
    });
  };

  const handleLoginChange = (event) => {
    const { name, value } = event.target;

    setLoginData((current) => ({
      ...current,
      [name]: value,
    }));

    setLoginError("");
  };

  const handleRegisterChange = (event) => {
    const { name, value } = event.target;

    setRegisterData((current) => ({
      ...current,
      [name]: value,
    }));

    setRegisterError("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    setLoginError("");
    setIsSubmitting(true);

    try {
      const result = await signIn(
        {
          email: loginData.email.trim(),
          password: loginData.password,
        },
        { trustBrowser }
      );

      // OTC login: server requires a verification code before establishing session.
      if (result?.requiresCode === true) {
        setLoginError("");
        setVerificationEmail(loginData.email.trim());
        setVerificationSource("login");
        setVerificationComplete(false);
        setMode("verify");
        setFormDisplayMode("verify");
        setFormFadeStarted(false);
        return;
      }

      const redirectTo = location.state?.from?.pathname || "/";

      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error.status === 403) {
        // The account exists but its email is not verified yet.
        // The backend sent a REGISTRATION-purpose verification code, so the
        // verification step must use REGISTRATION purpose to match it.
        setLoginError("");
        setVerificationEmail(loginData.email.trim());
        setVerificationSource("register");
        setVerificationComplete(false);
        setMode("verify");
        setFormDisplayMode("verify");
        setFormFadeStarted(false);
      } else {
        setLoginError(sanitizeError(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    setRegisterError("");

    if (registerData.password !== registerData.confirmPassword) {
      setRegisterError("Passwords do not match.");
      return;
    }

    if (registerData.password.length < 8) {
      setRegisterError("Password must contain at least 8 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      await signUp({
        fullName: registerData.fullName.trim(),
        email: registerData.email.trim(),
        password: registerData.password,
      });

      setVerificationEmail(registerData.email.trim());
      setVerificationSource("register");
      setVerificationComplete(false);
      setMode("verify");
      setFormDisplayMode("verify");
      setFormFadeStarted(false);
    } catch (error) {
      setRegisterError(sanitizeError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();

    setVerificationError("");
    setIsVerifying(true);

    try {
      const purpose = verificationSource === "login" ? "LOGIN" : "REGISTRATION";
      await confirmVerificationCode({
        email: verificationEmail,
        code: verificationCode,
        purpose: purpose,
        trustBrowser: purpose === "LOGIN" ? trustBrowser : false,
      });

      if (purpose === "LOGIN") {
        // OTC login: backend established session, sync auth state and redirect home.
        await refreshUser();
        navigate("/", { replace: true });
      } else {
        // Registration: show "sign in" button.
        setVerificationComplete(true);
      }
    } catch (error) {
      setVerificationError(sanitizeError(error));
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0 || isVerifying) return;

    setVerificationError("");

    try {
      await requestVerificationCode({ email: verificationEmail, purpose: verificationSource });
      setResendCountdown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setVerificationError(sanitizeError(error));
    }
  };

  const goToSignIn = () => {
    setLoginData((current) => ({
      ...current,
      email: verificationEmail,
      password: "",
    }));
    setVerificationComplete(false);
    navigate("/login", {
      replace: true,
      state: {
        verified: true,
        email: verificationEmail,
      },
    });
    setMode("login");
    setFormDisplayMode("login");
    setFormFadeStarted(false);
  };

  useEffect(() => {
    if (resendCountdown > 0) {
      countdownTimer.current = setInterval(() => {
        setResendCountdown((current) =>
          current <= 1 ? 0 : current - 1,
        );
      }, 1000);
    } else {
      clearInterval(countdownTimer.current);
      countdownTimer.current = null;
    }

    return () => clearInterval(countdownTimer.current);
  }, [resendCountdown]);

  /* -----------------------------------------
     DESKTOP FORM PANEL
  ------------------------------------------ */

  const formSx = (formMode) => {
    const isVisible = formFadeStarted
      ? formMode === mode
      : formMode === formDisplayMode;

    const isInteractive = !formFadeStarted && formMode === formDisplayMode;

    return {
      ...getFormPanelBackground(theme),
      ...hideScrollbars,

      position: "absolute",
      top: 0,
      width: "50%",
      height: "100%",

      display: "flex",
      alignItems: "center",
      justifyContent: "center",

      p: { lg: 3.5, xl: 5 },

      overflowY: "auto",
      overflowX: "hidden",

      zIndex: 1,

      opacity: isVisible ? 1 : 0,
      pointerEvents: isInteractive ? "auto" : "none",

      transition: `opacity ${FORM_CROSSFADE_DURATION}ms ease`,
    };
  };

  /* -----------------------------------------
     VERIFICATION FORM PANEL (DESKTOP)
  ------------------------------------------ */

  const verifyPanelSx = (side) => ({
    ...getFormPanelBackground(theme),
    ...hideScrollbars,

    position: "absolute",
    top: 0,
    width: "50%",
    height: "100%",
    [side]: 0,

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    p: { lg: 3.5, xl: 5 },

    overflowY: "auto",
    overflowX: "hidden",

    zIndex: 3,

    opacity: 1,
    pointerEvents: "auto",
  });

  /* -----------------------------------------
     RESPONSIVE FORM
  ------------------------------------------ */

  const renderCurrentForm = () => {
    if (mode === "verify") {
      return (
        <VerificationCodeForm
          email={verificationEmail}
          code={verificationCode}
          onChangeCode={(event) => {
            setVerificationCode(event.target.value);
            setVerificationError("");
          }}
          error={verificationError}
          isVerifying={isVerifying}
          resendCountdown={resendCountdown}
          onVerify={handleVerify}
          onResend={handleResend}
          onSignIn={goToSignIn}
          showSignIn={verificationComplete}
          trustBrowser={trustBrowser}
          onTrustBrowserChange={() => setTrustBrowser((prev) => !prev)}
        />
      );
    }

    if (isRegister) {
      return (
        <RegisterForm
          onSubmit={handleRegister}
          formData={registerData}
          onChange={handleRegisterChange}
          error={registerError}
          isSubmitting={isSubmitting}
          onSwitch={() => switchMode("login")}
        />
      );
    }

    return (
      <LoginForm
        onSubmit={handleLogin}
        formData={loginData}
        onChange={handleLoginChange}
        error={loginError}
        isSubmitting={isSubmitting}
        registrationSuccess={registrationSuccess}
        verificationSuccess={verificationSuccess}
        onSwitch={() => switchMode("register")}
        trustBrowser={trustBrowser}
        onTrustBrowserChange={() => setTrustBrowser((prev) => !prev)}
      />
    );
  };

  return (
    <Container
      maxWidth={false}
      sx={{
        ...hideScrollbars,

        width: "100%",
        height: "100%",
        minHeight: "100%",
        boxSizing: "border-box",

        py: {
          xs: 2,
          sm: 3,
          md: 4,
          lg: 4,
          xl: 7,
        },

        px: {
          xs: 1.5,
          sm: 3,
          md: 4,
          lg: 4,
          xl: 3,
        },

        display: "flex",
        justifyContent: "center",

        alignItems: {
          xs: "flex-start",
          lg: "center",
        },

        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      {/* =====================================
          LARGE DESKTOP AUTHENTICATION WINDOW
      ====================================== */}

      <Paper
        elevation={0}
        sx={{
          display: {
            xs: "none",
            lg: "flex",
          },

          position: "relative",
          width: "100%",
          maxWidth: 1050,

          height: {
            lg: "min(640px, calc(100dvh - 64px))",
            xl: 680,
          },

          minHeight: {
            lg: 560,
            xl: 620,
          },

          overflow: "hidden",
          borderRadius: 1,
          border: 1,
          borderColor: "divider",

          backgroundColor: theme.palette.background.paper,

          boxShadow: "none",
          flexShrink: 0,
        }}
      >
{mode === "verify" ? (
          <>
            {verificationSource === "register" ? (
              <>
                <Box sx={{ ...verifyPanelSx("left"), zIndex: 3 }}>
                  <Box
                    width="100%"
                    sx={{
                      maxWidth: 390,
                    }}
                  >
                    <VerificationCodeForm
                      email={verificationEmail}
                      code={verificationCode}
                      onChangeCode={(event) => {
                        setVerificationCode(event.target.value);
                        setVerificationError("");
                      }}
                      error={verificationError}
                      isVerifying={isVerifying}
                      resendCountdown={resendCountdown}
                      onVerify={handleVerify}
                      onResend={handleResend}
                      onSignIn={goToSignIn}
                      showSignIn={verificationComplete}
                      trustBrowser={trustBrowser}
                      onTrustBrowserChange={() => setTrustBrowser((prev) => !prev)}
                    />
                  </Box>
                </Box>

                <Box
                  sx={{
                    ...formSx("login"),
                    right: 0,
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                >
                  <Box
                    width="100%"
                    sx={{
                      maxWidth: 390,
                    }}
                  >
                    <LoginForm
                      onSubmit={handleLogin}
                      formData={loginData}
                      onChange={handleLoginChange}
                      error={loginError}
                      isSubmitting={isSubmitting}
                      registrationSuccess={registrationSuccess}
                      verificationSuccess={verificationSuccess}
                      onSwitch={() => switchMode("register")}
                      trustBrowser={trustBrowser}
                      onTrustBrowserChange={() => setTrustBrowser((prev) => !prev)}
                    />
                  </Box>
                </Box>
              </>
            ) : (
              <>
                <Box
                  sx={{
                    ...formSx("register"),
                    left: 0,
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                >
                  <Box
                    width="100%"
                    sx={{
                      maxWidth: 390,
                    }}
                  >
                    <RegisterForm
                      onSubmit={handleRegister}
                      formData={registerData}
                      onChange={handleRegisterChange}
                      error={registerError}
                      isSubmitting={isSubmitting}
                      onSwitch={() => switchMode("login")}
                    />
                  </Box>
                </Box>

                <Box sx={{ ...verifyPanelSx("right"), zIndex: 3 }}>
                  <Box
                    width="100%"
                    sx={{
                      maxWidth: 390,
                    }}
                  >
                    <VerificationCodeForm
                      email={verificationEmail}
                      code={verificationCode}
                      onChangeCode={(event) => {
                        setVerificationCode(event.target.value);
                        setVerificationError("");
                      }}
                      error={verificationError}
                      isVerifying={isVerifying}
                      resendCountdown={resendCountdown}
                      onVerify={handleVerify}
                      onResend={handleResend}
                      onSignIn={goToSignIn}
                      showSignIn={verificationComplete}
                      trustBrowser={trustBrowser}
                      onTrustBrowserChange={() => setTrustBrowser((prev) => !prev)}
                    />
                  </Box>
                </Box>
              </>
            )}

            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "50%",
                height: "100%",
                zIndex: 2,
                overflow: "hidden",

                transform:
                  verificationSource === "register"
                    ? "translateX(100%)"
                    : "translateX(0)",

                transition: `
                  transform ${PANEL_DURATION}ms
                  cubic-bezier(0.65, 0, 0.35, 1)
                `,

                willChange: "transform",
              }}
            >
              <PromoPanel mode={verificationSource} />
            </Box>
          </>
        ) : (
          <>
            {/* REGISTER FORM - LEFT */}
            <Box
              sx={{
                ...formSx("register"),
                left: 0,
              }}
            >
              <Box
                width="100%"
                sx={{
                  maxWidth: 390,
                }}
              >
                <RegisterForm
                  onSubmit={handleRegister}
                  formData={registerData}
                  onChange={handleRegisterChange}
                  error={registerError}
                  isSubmitting={isSubmitting}
                  onSwitch={() => switchMode("login")}
                />
              </Box>
            </Box>

            {/* LOGIN FORM - RIGHT */}
            <Box
              sx={{
                ...formSx("login"),
                right: 0,
              }}
            >
              <Box
                width="100%"
                sx={{
                  maxWidth: 390,
                }}
              >
                <LoginForm
                  onSubmit={handleLogin}
                  formData={loginData}
                  onChange={handleLoginChange}
                  error={loginError}
                  isSubmitting={isSubmitting}
                  registrationSuccess={registrationSuccess}
                  verificationSuccess={verificationSuccess}
                  onSwitch={() => switchMode("register")}
                  trustBrowser={trustBrowser}
                  onTrustBrowserChange={() => setTrustBrowser((prev) => !prev)}
                />
              </Box>
            </Box>

            {/* SLIDING FOODSTORE PANEL */}
            <Box
              sx={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "50%",
                height: "100%",
                zIndex: 2,
                overflow: "hidden",

                transform: isRegister ? "translateX(100%)" : "translateX(0)",

                transition: `
                  transform ${PANEL_DURATION}ms
                  cubic-bezier(0.65, 0, 0.35, 1)
                `,

                willChange: "transform",
              }}
            >
              <PromoPanel mode={mode} />
            </Box>
          </>
        )}
      </Paper>

      {/* =====================================
          MOBILE / TABLET / SMALL LAPTOP
      ====================================== */}

      <Paper
        elevation={0}
        sx={{
          ...getFormPanelBackground(theme),
          ...hideScrollbars,

          display: {
            xs: "block",
            lg: "none",
          },

          width: "100%",

          maxWidth: {
            xs: 440,
            sm: 480,
            md: 520,
          },

          p: {
            xs: 2.5,
            sm: 3.5,
            md: 4,
          },

          my: {
            xs: 0,
            sm: "auto",
          },

          borderRadius: 1,
          border: 1,
          borderColor: "divider",

          boxShadow: "none",
          flexShrink: 0,
        }}
      >
        <Box
          key={mode}
          sx={{
            animation: "mobileAuthFade 450ms ease",

            "@keyframes mobileAuthFade": {
              from: {
                opacity: 0,
                transform: "translateY(12px)",
              },

              to: {
                opacity: 1,
                transform: "translateY(0)",
              },
            },
          }}
        >
          {renderCurrentForm()}
        </Box>
      </Paper>
    </Container>
  );
}

export default AuthPage;
