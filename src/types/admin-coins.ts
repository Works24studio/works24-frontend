export interface AdminCoinsSummaryResponse {
  total_revenue_inr: number;
  total_coins_sold: number;
  total_coins_spent: number;
  unlocked_other_profiles: number;
  active_wallets: number;
  paid_orders_count: number;
}

export interface AdminCoinOrderItem {
  id: string;
  user_id: string;
  user_email: string;
  pack_code: string;
  coins_count: number;
  amount_inr: number;
  cashfree_order_id: string;
  cashfree_payment_id: string | null;
  payment_status: "CREATED" | "PAID" | "FAILED" | string;
  credited_at: string | null;
  created_at: string;
}

export interface AdminCoinOrdersListResponse {
  total: number;
  limit: number;
  offset: number;
  items: AdminCoinOrderItem[];
}

export interface AdminCoinWalletItem {
  user_id: string;
  user_email: string;
  balance: number;
  updated_at: string;
}

export interface AdminCoinTransactionItem {
  id: string;
  user_id: string;
  user_email: string;
  tx_type: "CREDIT_PURCHASE" | "DEBIT_UNLOCK" | "ADMIN_ADJUST" | string;
  coins_delta: number;
  balance_after: number;
  payment_order_id: string | null;
  description: string;
  created_at: string;
}

export interface AdminCoinWalletsResponse {
  total: number;
  wallets: AdminCoinWalletItem[];
  recent_transactions: AdminCoinTransactionItem[];
}

export interface AdminCoinAdjustPayload {
  coins_delta: number;
  reason: string;
}

export interface AdminCoinAdjustResponse {
  user_id: string;
  balance_after: number;
  coins_delta: number;
  transaction_id: string;
}