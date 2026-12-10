import { createBrowserRouter, Navigate, Outlet } from "react-router";

import PublicLayout from "../layouts/PublicLayout";
import StaffLayout from "../layouts/StaffLayout";
import ChefLayout from "../layouts/ChefLayout";
import AdminLayout from "../layouts/AdminLayout";

import RequireRole from "./RequireRole";

// Customer pages
import HomePage from "../features/home/pages/HomePage";
import ProductsPage from "../features/products/pages/ProductsPage";
import MyOrdersPage from "../features/orders/pages/MyOrdersPage";

// Authentication
import AuthPage from "../features/auth/pages/AuthPage";

// Customer settings
import SettingsLayout from "../features/settings/SettingsLayout";
import ProfilePage from "../features/settings/pages/ProfilePage";
import SecurityPage from "../features/settings/pages/SecurityPage";
import EmailPage from "../features/settings/pages/EmailPage";

// Staff pages
import StaffDashboard from "../features/staff/pages/StaffDashboard";
import StaffOrdersPage from "../features/staff/pages/StaffOrdersPage";
import StaffOrderDetailsPage from "../features/staff/pages/StaffOrderDetailsPage";
import StaffProductsPage from "../features/staff/pages/StaffProductsPage";
import StaffCreateOrderPage from "../features/staff/pages/StaffCreateOrderPage";
import PickupVerificationPage from "../features/staff/pages/PickupVerificationPage";

// Chef pages
import ChefDashboard from "../features/chef/pages/ChefDashboard";
import KitchenQueuePage from "../features/chef/pages/KitchenQueuePage";
import KitchenOrderDetailsPage from "../features/chef/pages/KitchenOrderDetailsPage";

// Admin pages
import AdminDashboard from "../features/admin/pages/AdminDashboard";
import UserManagementPage from "../features/admin/pages/UserManagementPage";
import ProductManagementPage from "../features/admin/pages/ProductManagementPage";
import CategoryManagementPage from "../features/admin/pages/CategoryManagementPage";

const router = createBrowserRouter([
  // =========================================================
  // CUSTOMER / GUEST WEBSITE
  // =========================================================
  {
    path: "/",
    element: <PublicLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: "products",
        element: <ProductsPage />,
      },
      {
        path: "orders",
        element: <MyOrdersPage />,
      },
      {
        path: "login",
        element: <AuthPage />,
      },
      {
        path: "register",
        element: <AuthPage />,
      },
      {
        path: "settings",
        element: <SettingsLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/settings/profile" replace />,
          },
          {
            path: "profile",
            element: <ProfilePage />,
          },
          {
            path: "security",
            element: <SecurityPage />,
          },
          {
            path: "email",
            element: <EmailPage />,
          },
        ],
      },
    ],
  },

  // =========================================================
  // STAFF PORTAL
  // STAFF ONLY
  // =========================================================
  {
    path: "/staff",
    element: (
      <RequireRole roles={["STAFF"]}>
        <StaffLayout>
          <Outlet />
        </StaffLayout>
      </RequireRole>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/staff/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <StaffDashboard />,
      },
      {
        path: "orders",
        element: <StaffOrdersPage />,
      },
      {
        path: "orders/:orderId",
        element: <StaffOrderDetailsPage />,
      },
      {
        path: "products",
        element: <StaffProductsPage />,
      },
      {
        path: "orders/create",
        element: <StaffCreateOrderPage />,
      },
      {
        path: "pickup-verification",
        element: <PickupVerificationPage />,
      },
    ],
  },

  // =========================================================
  // CHEF / KITCHEN PORTAL
  // CHEF ONLY
  // =========================================================
  {
    path: "/chef",
    element: (
      <RequireRole roles={["CHEF"]}>
        <ChefLayout>
          <Outlet />
        </ChefLayout>
      </RequireRole>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/chef/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <ChefDashboard />,
      },
      {
        path: "queue",
        element: <KitchenQueuePage />,
      },
      {
        path: "orders/:orderId",
        element: <KitchenOrderDetailsPage />,
      },
    ],
  },

  // =========================================================
  // ADMIN PORTAL
  // ADMIN ONLY
  // =========================================================
  {
    path: "/admin",
    element: (
      <RequireRole roles={["ADMIN"]}>
        <AdminLayout>
          <Outlet />
        </AdminLayout>
      </RequireRole>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/admin/dashboard" replace />,
      },
      {
        path: "dashboard",
        element: <AdminDashboard />,
      },
      {
        path: "users",
        element: <UserManagementPage />,
      },
      {
        path: "products",
        element: <ProductManagementPage />,
      },
      {
        path: "categories",
        element: <CategoryManagementPage />,
      },
    ],
  },

  // =========================================================
  // FALLBACK
  // =========================================================
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);

export default router;
