import { apiClient } from "./client";

export type TransactionType = "DEBIT" | "CREDIT" | "TRANSFER";

// ← backend uses VALIDEE / EN_ATTENTE / ANNULEE — not PENDING/COMPLETED/FAILED
export type TransactionStatus = "VALIDEE" | "EN_ATTENTE" | "ANNULEE";

export interface Transaction {
  transaction_id: string;
  account_id: string;
  source_account_id: string | null;
  destination_account_id: string | null;
  transaction_type: TransactionType;
  amount: string;
  transaction_date: string;
  description: string;
  status: TransactionStatus;
}

export interface CreateTransactionData {
  account_id: string;
  source_account_id: string;
  destination_account_id: string;
  transaction_type: TransactionType;
  amount: string;
  description?: string;
  status?: TransactionStatus;
}

export interface UpdateTransactionData {
  amount?: string;
  description?: string;
  status?: TransactionStatus;
  transaction_type?: TransactionType;
}

export const transactionsApi = {
  // GET /api/transactions/
  getAll: async (): Promise<Transaction[]> => {
    const { data } = await apiClient.get("/transactions/");
    return data;
  },

  // GET /api/transactions/{id}/
  getById: async (id: string): Promise<Transaction> => {
    const { data } = await apiClient.get(`/transactions/${id}/`);
    return data;
  },

  // POST /api/transactions/
  create: async (txData: CreateTransactionData): Promise<Transaction> => {
    const { data } = await apiClient.post("/transactions/", txData);
    return data;
  },

  // PUT /api/transactions/{id}/
  update: async (id: string, updateData: UpdateTransactionData): Promise<Transaction> => {
    const { data } = await apiClient.put(`/transactions/${id}/`, updateData);
    return data;
  },

  // DELETE /api/transactions/{id}/
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/transactions/${id}/`);
  },

  // Helper — filter transactions for a specific account
  getByAccountId: async (accountId: string): Promise<Transaction[]> => {
    const all = await transactionsApi.getAll();
    return all.filter((t) => t.account_id === accountId);
  },
};