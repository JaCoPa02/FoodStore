import { Navigate, useLocation } from "react-router";

import { useAuth } from "../features/auth/context/AuthContext";

/**
 * Role-based route guard.
 *
 * Renders `children` only when the user is authenticated and their role is
 * included in the `roles` array. Unauthenticated users are sent to login;
 * authenticated users without a permitted role are sent to the home page.
 */
export default function RequireRole({ children, roles }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
