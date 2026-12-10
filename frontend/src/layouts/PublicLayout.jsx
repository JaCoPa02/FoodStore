import { Navigate } from "react-router";

import MainLayout from "./MainLayout";
import { useAuth } from "../features/auth/context/AuthContext";

export default function PublicLayout() {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated) {
    switch (user?.role) {
      case "STAFF":
        return <Navigate to="/staff/dashboard" replace />;

      case "CHEF":
        return <Navigate to="/chef/dashboard" replace />;

      case "ADMIN":
        return <Navigate to="/admin/dashboard" replace />;

      default:
        break;
    }
  }

  return <MainLayout />;
}
