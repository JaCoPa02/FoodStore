import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  login,
  register,
  verifyCode,
  resendCode,
  getCurrentUser,
  logout,
  updateProfile,
  changePassword,
  changeEmail,
  verifyEmailChange,
} from "../../../services/authService";

import sanitizeError from "../../../utils/sanitizeError";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  /* -------------------------------------------
     Restore authenticated session
  -------------------------------------------- */

  const refreshUser = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);

    try {
      const currentUser = await getCurrentUser();

      setUser(currentUser);

      return currentUser;
    } catch (error) {
      setUser(null);
      setAuthError(sanitizeError(error));

      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser().catch(() => {
      // Initial session check failed.
    });
  }, [refreshUser]);

  /* -------------------------------------------
     Login
  -------------------------------------------- */

  const signIn = useCallback(async (credentials) => {
    setAuthError(null);

    const account = await login(credentials);

    // If OTC login requires a code, don't set user yet —
    // the caller will show the verification screen.
    if (account?.requiresCode === true) {
        return account;
    }

    setUser(account);

    return account;
  }, []);

  /* -------------------------------------------
     Registration
  -------------------------------------------- */

  const signUp = useCallback(async (data) => {
    setAuthError(null);

    // Registration creates the account but does not
    // automatically authenticate the customer. The customer must verify
    // their email before signing in.
    return register(data);
  }, []);

  /* -------------------------------------------
     Email verification
  -------------------------------------------- */

  const confirmVerificationCode = useCallback(
    async ({ email, code, purpose }) => verifyCode({ email, code, purpose }),
    []
  );

  const requestVerificationCode = useCallback(async ({ email, purpose }) => resendCode({ email, purpose }), []);

  /* -------------------------------------------
     Logout
  -------------------------------------------- */

  const signOut = useCallback(async () => {
    setAuthError(null);

    await logout();

    setUser(null);
  }, []);

  /* -------------------------------------------
     Profile & Security
  -------------------------------------------- */

  const updateUserProfile = useCallback(async ({ fullName }) => {
    setAuthError(null);

    const updated = await updateProfile({ fullName: fullName.trim() });
    setUser(updated);

    return updated;
  }, []);

  const changeUserPassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      setAuthError(null);

      await changePassword({ currentPassword, newPassword });

      // Re-fetch user to refresh session state.
      await refreshUser();
    },
    [refreshUser]
  );

  const changeUserEmail = useCallback(
    async ({ currentPassword, newEmail }) => {
      setAuthError(null);

      const result = await changeEmail({ currentPassword, newEmail });

      return result;
    },
    []
  );

  const verifyUserEmailChange = useCallback(
    async ({ newEmail, code }) => {
      setAuthError(null);

      await verifyEmailChange({ newEmail, code });

      await refreshUser();
    },
    [refreshUser]
  );

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      authError,
      signIn,
      signUp,
      confirmVerificationCode,
      requestVerificationCode,
      signOut,
      refreshUser,
      updateProfile: updateUserProfile,
      changePassword: changeUserPassword,
      changeEmail: changeUserEmail,
      verifyEmailChange: verifyUserEmailChange,
    }),
    [
      user,
      isLoading,
      authError,
      signIn,
      signUp,
      confirmVerificationCode,
      requestVerificationCode,
      signOut,
      refreshUser,
      updateUserProfile,
      changeUserPassword,
      changeUserEmail,
      verifyUserEmailChange,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* -------------------------------------------
   Authentication hook
-------------------------------------------- */

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }

  return context;
}
