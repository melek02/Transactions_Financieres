import { apiClient } from "./client";

export interface Account {
  account_id: string;
  user_id: string;
  rib: string;
  balance: string;
  created_at: string;
}

export const accountsApi = {
  // GET /api/accounts/
  getAll: async (): Promise<Account[]> => {
    const { data } = await apiClient.get("/accounts/");
    return data;
  },

  // GET /api/accounts/{id}/
  getById: async (id: string): Promise<Account> => {
    const { data } = await apiClient.get(`/accounts/${id}/`);
    return data;
  },

  // GET /api/accounts/find-by-phone/?phone_number=XXXX
  // ← backend expects GET with query param "phone_number", not POST with body "phone"
  findByPhone: async (phone_number: string): Promise<Account> => {
    const { data } = await apiClient.get("/accounts/find-by-phone/", {
      params: { phone_number },
    });
    return data;
  },
};