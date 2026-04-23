import { NavLink, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { Users, CreditCard, ArrowLeftRight, LogOut, User } from "lucide-react";
import { Button } from "./ui/button";

export function DashboardLayout() {
  const { user, logout } = useAuth();

  const navItems = [
    { to: "/", icon: CreditCard, label: "Dashboard" },
    { to: "/users", icon: Users, label: "Users" },
    { to: "/accounts", icon: CreditCard, label: "Accounts" },
    { to: "/transactions", icon: ArrowLeftRight, label: "Transactions" },
    { to: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <div className="flex h-screen bg-gradient-to-br from-[#f5f3ff] to-[#faf8ff]">
      <aside className="w-64 border-r border-[#e9d5ff] bg-white/80 backdrop-blur-sm">
        <div className="flex h-full flex-col">
          <div className="border-b border-[#e9d5ff] p-6">
            <h1 className="bg-gradient-to-r from-[#a78bfa] to-[#c4b5fd] bg-clip-text font-bold text-transparent">
              Gestionnaire de Transactions
            </h1>
          </div>

          <nav className="flex-1 space-y-1 p-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                    isActive
                      ? "bg-[#f5f3ff] text-[#5b21b6]"
                      : "text-gray-700 hover:bg-[#faf8ff]"
                  }`
                }
              >
                <item.icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-[#e9d5ff] p-4">
            <div className="mb-3 rounded-lg bg-[#f5f3ff] p-3">
              <p className="font-medium text-[#5b21b6]">{user?.cin}</p>
              <p className="text-gray-600">{user?.email}</p>
            </div>
            <Button onClick={() => logout()} variant="outline" className="w-full">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
