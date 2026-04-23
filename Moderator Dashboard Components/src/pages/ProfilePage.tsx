import { useAuth } from "../hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { User, Mail, Phone, Shield } from "lucide-react";

export function ProfilePage() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2 bg-gradient-to-r from-[#5b21b6] to-[#a78bfa] bg-clip-text font-bold text-transparent">
          My Profile
        </h1>
        <p className="text-gray-600">View your account information</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-[#f5f3ff] p-4">
              <div className="rounded-full bg-gradient-to-br from-[#a78bfa] to-[#c4b5fd] p-3">
                <User className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-gray-600">CIN</p>
                <p className="font-semibold text-[#5b21b6]">{user.cin}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-[#f5f3ff] p-4">
              <div className="rounded-full bg-gradient-to-br from-[#93c5fd] to-[#bfdbfe] p-3">
                <Mail className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-gray-600">Email</p>
                <p className="font-semibold text-[#5b21b6]">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-[#f5f3ff] p-4">
              <div className="rounded-full bg-gradient-to-br from-[#86efac] to-[#bbf7d0] p-3">
                <Phone className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-gray-600">Phone Number</p>
                <p className="font-semibold text-[#5b21b6]">
                  {user.first_name || "Not provided"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-[#f5f3ff] p-4">
              <div className="rounded-full bg-gradient-to-br from-[#fde047] to-[#fef08a] p-3">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="mb-2 text-gray-600">Role</p>
                <div className="flex gap-2">
                  {user.is_superuser && <Badge variant="default">Superuser</Badge>}
                  {user.is_staff && <Badge variant="secondary">Staff</Badge>}
                  {!user.is_staff && !user.is_superuser && (
                    <Badge variant="outline">Regular User</Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-gradient-to-br from-[#f5f3ff] to-[#faf8ff] p-4">
              <h4 className="mb-2 font-semibold text-[#5b21b6]">Account Details</h4>
              <div className="space-y-2 text-gray-700">
                <p>User ID: {user.id}</p>
                <p>Status: Active</p>
                <p>Access Level: Moderator</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
