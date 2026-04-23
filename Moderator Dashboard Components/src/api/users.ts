import { apiClient } from "./client";
import { User } from "./auth";

export const usersApi = {
  // GET /api/users/
  getAll: async (): Promise<User[]> => {
    const { data } = await apiClient.get("/users/");
    return data;
  },

  // GET /api/users/{id}/
  getById: async (id: string): Promise<User> => {
    const { data } = await apiClient.get(`/users/${id}/`);
    return data;
  },
};