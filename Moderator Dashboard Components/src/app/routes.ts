import { createBrowserRouter } from "react-router";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { UsersPage } from "../pages/UsersPage";
import { AccountsPage } from "../pages/AccountsPage";
import { TransactionsPage } from "../pages/TransactionsPage";
import { ProfilePage } from "../pages/ProfilePage";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { DashboardLayout } from "../components/DashboardLayout";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: LoginPage,
  },
  {
    path: "/",
    Component: ProtectedRoute,
    children: [
      {
        path: "/",
        Component: DashboardLayout,
        children: [
          { index: true, Component: DashboardPage },
          { path: "users", Component: UsersPage },
          { path: "accounts", Component: AccountsPage },
          { path: "transactions", Component: TransactionsPage },
          { path: "profile", Component: ProfilePage },
        ],
      },
    ],
  },
]);
