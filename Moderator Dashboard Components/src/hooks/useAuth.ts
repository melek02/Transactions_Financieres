import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi, LoginCredentials, User } from "../api/auth";
import { useNavigate } from "react-router";

export function useAuth() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: user, isLoading } = useQuery({
    queryKey: ["user"],
    queryFn: authApi.getMe,
    retry: false,
    enabled: !!localStorage.getItem("access_token"),
  });

  const loginMutation = useMutation({
    mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
    onSuccess: (data) => {
      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);
      queryClient.invalidateQueries({ queryKey: ["user"] });
      navigate("/");
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      queryClient.clear();
      navigate("/login");
    },
  });

  const isAuthenticated = !!user && !!localStorage.getItem("access_token");

  return {
    user,
    isLoading,
    isAuthenticated,
    login: loginMutation.mutate,
    logout: logoutMutation.mutate,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
  };
}
