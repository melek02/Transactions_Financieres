import { useQuery } from "@tanstack/react-query";
import { usersApi } from "../api/users";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { Search } from "lucide-react";
import { useState } from "react";

export function UsersPage() {
  const [search, setSearch] = useState("");
  const { data: users, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: usersApi.getAll,
  });

  const filteredUsers = users?.filter(
    (user) =>
      user.cin.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()) ||
      user.first_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2 bg-gradient-to-r from-[#5b21b6] to-[#a78bfa] bg-clip-text font-bold text-transparent">
          User Directory
        </h1>
        <p className="text-gray-600">Manage and monitor all registered users</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-[#c4b5fd]" />
            <Input
              placeholder="Search by CIN, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-gray-600">Loading users...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>CIN</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone Number</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium text-[#5b21b6]">{user.cin}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.first_name || "N/A"}</TableCell>
                    <TableCell>
                      {user.is_superuser ? (
                        <Badge variant="default">Superuser</Badge>
                      ) : user.is_staff ? (
                        <Badge variant="secondary">Staff</Badge>
                      ) : (
                        <Badge variant="outline">User</Badge>
                      )}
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
