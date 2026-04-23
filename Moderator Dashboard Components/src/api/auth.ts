import { apiClient } from "./client";

export interface LoginCredentials {
  cin: string;
  password: string;
}

export interface RegisterData {
  cin: string;
  email: string;
  password: string;
  phone_number: string;
}

// Backend returns tokens nested under data.tokens
export interface AuthResponse {
  message: string;
  user: User;
  tokens: {
    access: string;
    refresh: string;
  };
}

export interface User {
  id: number;
  cin: string;           // stored as username in Django
  email: string;
  phone_number: string;  // stored as first_name in Django
  is_staff: boolean;
  date_joined?: string;
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    window.alert(credentials.cin);
    window.alert(credentials.password);
    const { data } = await apiClient.post("/auth/login/?cin=emine&password=12345678", {"cin": "emine","password": "12345678"});
    // Save tokens after login
    window.alert(data.tokens.access);
    localStorage.setItem("access_token", data.tokens.access);
    localStorage.setItem("refresh_token", data.tokens.refresh);
    localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  register: async (registerData: RegisterData): Promise<AuthResponse> => {
    const { data } = await apiClient.post("/auth/register/", registerData);
    // Save tokens after register
    localStorage.setItem("access_token", data.tokens.access);
    localStorage.setItem("refresh_token", data.tokens.refresh);
    localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  logout: async (): Promise<void> => {
    const refresh = localStorage.getItem("refresh_token");
    try {
      await apiClient.post("/auth/logout/", { refresh });
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
    }
  },

  getMe: async (): Promise<User> => {
    const { data } = await apiClient.get("/auth/me/");
    return data;
  },

  // Helper — get user from localStorage without API call
  getCurrentUser: (): User | null => {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem("access_token");
  },
};