import { useQuery } from "@tanstack/react-query";
import { accountsApi } from "../api/accounts";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Search } from "lucide-react";
import { useState } from "react";

export function AccountsPage() {
  const [search, setSearch] = useState("");
  const { data: accounts, isLoading } = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsApi.getAll,
  });

  const filteredAccounts = accounts?.filter(
    (account) =>
      account.rib.toLowerCase().includes(search.toLowerCase()) ||
      account.account_id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2 bg-gradient-to-r from-[#5b21b6] to-[#a78bfa] bg-clip-text font-bold text-transparent">
          Account Oversight
        </h1>
        <p className="text-gray-600">View all bank accounts and their balances</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Accounts</CardTitle>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-[#c4b5fd]" />
            <Input
              placeholder="Search by RIB or Account ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-gray-600">Loading accounts...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account ID</TableHead>
                  <TableHead>RIB</TableHead>
                  <TableHead>User ID</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Created At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAccounts?.map((account) => (
                  <TableRow key={account.account_id}>
                    <TableCell className="font-medium text-[#5b21b6]">
                      {account.account_id}
                    </TableCell>
                    <TableCell className="font-mono">{account.rib}</TableCell>
                    <TableCell>{account.user_id}</TableCell>
                    <TableCell className="font-semibold text-[#a78bfa]">
                      {parseFloat(account.balance).toFixed(2)} DT
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {new Date(account.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
