import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "../shared/layout/AppLayout";
import { AdminRoute } from "../shared/layout/AdminRoute";
import { HomePage } from "../pages/HomePage";
import { BrowsePage } from "../pages/BrowsePage";
import { RecipeDetailsPage } from "../pages/RecipeDetailsPage";
import { AccountPage } from "../pages/AccountPage";
import { PantryPage } from "../pages/PantryPage";
import { AdminDashboardPage } from "../pages/admin/AdminDashboardPage";

export const AppRouter = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "browse", element: <BrowsePage /> },
      { path: "recipes/:recipeId", element: <RecipeDetailsPage /> },
      { path: "account", element: <AccountPage /> },
      { path: "pantry", element: <PantryPage /> },
      {
        path: "admin",
        element: <AdminRoute />,
        children: [{ index: true, element: <AdminDashboardPage /> }],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
