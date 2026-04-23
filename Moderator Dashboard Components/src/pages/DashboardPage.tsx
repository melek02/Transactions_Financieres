import { useQuery } from "@tanstack/react-query";
import { usersApi } from "../api/users";
import { accountsApi } from "../api/accounts";
import { transactionsApi } from "../api/transactions";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Users, CreditCard, ArrowLeftRight, TrendingUp } from "lucide-react";

export function DashboardPage() {
  const { data: users } = useQuery({
    queryKey: ["users"],
    queryFn: usersApi.getAll,
  });

  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsApi.getAll,
  });

  const { data: transactions } = useQuery({
    queryKey: ["transactions"],
    queryFn: transactionsApi.getAll,
  });

  const totalBalance = accounts?.reduce(
    (sum, acc) => sum + parseFloat(acc.balance),
    0
  ) || 0;

  const stats = [
    {
      title: "Total Users",
      value: users?.length || 0,
      icon: Users,
      color: "from-[#a78bfa] to-[#c4b5fd]",
    },
    {
      title: "Total Accounts",
      value: accounts?.length || 0,
      icon: CreditCard,
      color: "from-[#86efac] to-[#bbf7d0]",
    },
    {
      title: "Total Transactions",
      value: transactions?.length || 0,
      icon: ArrowLeftRight,
      color: "from-[#fde047] to-[#fef08a]",
    },
    {
      title: "Total Balance",
      value: `${totalBalance.toFixed(2)} DT`,
      icon: TrendingUp,
      color: "from-[#93c5fd] to-[#bfdbfe]",
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2 bg-gradient-to-r from-[#5b21b6] to-[#a78bfa] bg-clip-text font-bold text-transparent">
          Dashboard Overview
        </h1>
        <p className="text-gray-600">Monitor your banking system at a glance</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium">{stat.title}</CardTitle>
              <div className={`rounded-full bg-gradient-to-br ${stat.color} p-2`}>
                <stat.icon className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="font-bold text-[#5b21b6]">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {transactions?.slice(0, 5).map((tx) => (
                <div
                  key={tx.transaction_id}
                  className="flex items-center justify-between rounded-lg border border-[#f5f3ff] p-3"
                >
                  <div>
                    <p className="font-medium text-[#5b21b6]">{tx.transaction_type}</p>
                    <p className="text-gray-600">{tx.description}</p>
                  </div>
                  <p className="font-semibold text-[#a78bfa]">{tx.amount} DT</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-[#f5f3ff] p-3">
                <span className="text-gray-700">Pending Transactions</span>
                <span className="font-semibold text-[#fde047]">
                  {transactions?.filter((t) => t.status === "PENDING").length || 0}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#f5f3ff] p-3">
                <span className="text-gray-700">Completed Transactions</span>
                <span className="font-semibold text-[#86efac]">
                  {transactions?.filter((t) => t.status === "COMPLETED").length || 0}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#f5f3ff] p-3">
                <span className="text-gray-700">Failed Transactions</span>
                <span className="font-semibold text-[#fca5a5]">
                  {transactions?.filter((t) => t.status === "FAILED").length || 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
