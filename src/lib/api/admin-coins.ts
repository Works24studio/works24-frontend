import { apiRequest } from "@/lib/api/client";
import type {
  AdminCoinAdjustPayload,
  AdminCoinAdjustResponse,
  AdminCoinOrdersListResponse,
  AdminCoinsSummaryResponse,
  AdminCoinWalletsResponse,
} from "@/types/admin-coins";

export const adminCoinsApi = {
  getSummary: () =>
    apiRequest<AdminCoinsSummaryResponse>("/admin/coins/summary", {
      method: "GET",
      realm: "admin",
    }),

  listOrders: (params?: {
    status?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "ALL") {
      qs.set("status", params.status);
    }
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));
    return apiRequest<AdminCoinOrdersListResponse>(
      `/admin/coins/orders?${qs.toString()}`,
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  listWallets: (params?: { q?: string; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));
    return apiRequest<AdminCoinWalletsResponse>(
      `/admin/coins/wallets?${qs.toString()}`,
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  adjustWallet: (userId: string, payload: AdminCoinAdjustPayload) =>
    apiRequest<AdminCoinAdjustResponse>(
      `/admin/coins/wallets/${encodeURIComponent(userId)}/adjust`,
      {
        method: "POST",
        body: payload,
        realm: "admin",
      }
    ),
};