export interface CoinPackItem {
  pack_code: "SINGLE_1" | "FAMILY_5" | "BULK_10" | string;
  name: string;
  coins: number;
  price_inr: number;
  price_display: string;
  per_coin_inr: number;
  recommended: boolean;
}

export interface CoinPacksResponse {
  balance: number;
  packs: CoinPackItem[];
}

export interface CreateCoinOrderRequest {
  pack_code: string;
  return_document_id?: string | null;
}

export interface CreateCoinOrderResponse {
  order_id: string;
  cashfree_order_id: string;
  payment_session_id: string | null;
  cashfree_env: "SANDBOX" | "PRODUCTION" | string;
  pack_code: string;
  coins_count: number;
  amount_inr: number;
  return_document_id?: string | null;
}

export interface VerifyCoinOrderResponse {
  status: string;
  cashfree_order_id: string;
  coins_credited: number;
  balance: number;
  return_document_id?: string | null;
}

export interface CoinTransactionItem {
  id: string;
  tx_type: "CREDIT_PURCHASE" | "DEBIT_UNLOCK" | "ADMIN_ADJUST" | string;
  coins_delta: number;
  balance_after: number;
  person_profile_id?: string | null;
  payment_order_id?: string | null;
  description: string;
  created_at: string;
}

export interface CoinHistoryResponse {
  balance: number;
  total: number;
  items: CoinTransactionItem[];
}