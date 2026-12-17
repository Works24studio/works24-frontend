import { apiRequest } from "@/lib/api/client";
import type {
  CoinHistoryResponse,
  CoinPacksResponse,
  CreateCoinOrderRequest,
  CreateCoinOrderResponse,
  VerifyCoinOrderResponse,
} from "@/types/coins";

export const coinsApi = {
  getPacks: () =>
    apiRequest<CoinPacksResponse>("/platform/coins/packs", {
      method: "GET",
      realm: "platform",
    }),

  getHistory: (limit = 50, offset = 0) =>
    apiRequest<CoinHistoryResponse>(
      `/platform/coins/history?limit=${limit}&offset=${offset}`,
      {
        method: "GET",
        realm: "platform",
      }
    ),

  createOrder: (payload: CreateCoinOrderRequest) =>
    apiRequest<CreateCoinOrderResponse>("/platform/coins/orders", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  verifyOrder: (cashfreeOrderId: string) =>
    apiRequest<VerifyCoinOrderResponse>(
      `/platform/coins/orders/${encodeURIComponent(cashfreeOrderId)}/verify`,
      {
        method: "GET",
        realm: "platform",
      }
    ),
};