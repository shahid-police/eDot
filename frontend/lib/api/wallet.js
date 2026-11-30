import { savedRequest } from "./saved";

export function getWallet() {
  return savedRequest("/api/v1/customers/me/wallet");
}

export function getWalletTransactions(page = 1, pageSize = 20) {
  return savedRequest(`/api/v1/customers/me/wallet/transactions?page=${page}&pageSize=${pageSize}`);
}
