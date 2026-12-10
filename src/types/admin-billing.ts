export interface AdminBillingSummary {
  total_revenue_inr: number;
  monthly_revenue_inr: number;
  total_refunded_inr: number;
  total_gst_collected_inr: number;
  paid_orders_count: number;
  active_paid_subscriptions: number;
  active_trials_count: number;
  expired_trials_count: number;
  pending_gst_verifications: number;
  active_coupons_count: number;
}

// --- Plans & Pricing ---
export interface AdminBillingPlan {
  id: string;
  code: string;
  name: string;
  tagline: string | null;
  price_monthly_inr: number;
  price_annual_inr: number;
  trial_days: number;
  job_post_credits: number;
  resume_unlock_credits: number;
  validity_days: number;
  features_json: string[];
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
  active_subscribers: number;
  created_at: string;
}

export interface AdminPlansListResponse {
  total: number;
  items: AdminBillingPlan[];
}

export interface AdminPlanCreatePayload {
  code: string;
  name: string;
  tagline?: string | null;
  price_monthly_inr: number;
  price_annual_inr: number;
  trial_days: number;
  job_post_credits: number;
  resume_unlock_credits: number;
  validity_days: number;
  features_json: string[];
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
}

export type AdminPlanUpdatePayload = Partial<Omit<AdminPlanCreatePayload, "code">>;

// --- Subscriptions & Trials ---
export type SubscriptionStatus =
  | "TRIAL_ACTIVE"
  | "TRIAL_EXPIRED"
  | "ACTIVE"
  | "EXPIRED"
  | "CANCELLED";

export interface AdminSubscriptionItem {
  subscription_id: string;
  company_id: string;
  company_name: string;
  company_email: string | null;
  initiated_by_user_id: string | null;
  initiated_by_email: string | null;
  plan_code: string;
  plan_name: string;
  billing_cycle: string;
  status: SubscriptionStatus;
  is_trial: boolean;
  trial_started_at: string | null;
  trial_ends_at: string | null;
  current_period_start: string;
  current_period_end: string;
  reminder_count: number;
  last_reminder_sent_at: string | null;
  created_at: string;
}

export interface AdminSubscriptionsListResponse {
  total: number;
  limit: number;
  offset: number;
  items: AdminSubscriptionItem[];
}

export interface AdminSubscriptionActionPayload {
  action: "EXTEND_DAYS" | "ACTIVATE" | "CANCEL" | "SEND_REMINDER";
  extend_days?: number;
  reason: string;
}

export interface AdminSubscriptionActionResponse {
  subscription_id: string;
  status: string;
  current_period_end: string;
  trial_ends_at: string | null;
  email_sent: boolean;
}

// --- Payments, Tax Invoices & Refunds ---
export type PaymentStatus =
  | "CREATED"
  | "PAID"
  | "FAILED"
  | "REFUND_INITIATED"
  | "REFUNDED";

export interface AdminPaymentItem {
  payment_id: string;
  payment_code: string;
  cashfree_order_id: string;
  cashfree_payment_id: string | null;
  company_id: string;
  company_name: string;
  company_email: string | null;
  initiated_by_user_id: string | null;
  initiated_by_email: string | null;
  plan_code: string;
  plan_name: string;
  billing_cycle: string;
  is_trial_payment: boolean;
  base_amount_inr: number;
  discount_amount_inr: number;
  taxable_amount_inr: number;
  cgst_amount_inr: number;
  sgst_amount_inr: number;
  igst_amount_inr: number;
  total_amount_inr: number;
  status: PaymentStatus;
  refund_id: string | null;
  refund_reason: string | null;
  paid_at: string | null;
  created_at: string;
  invoice_id: string | null;
  invoice_number: string | null;
  invoice_type: "B2B_TAX_INVOICE" | "B2C_TAX_INVOICE" | null;
  invoice_status: "ISSUED" | "VOIDED_REFUNDED" | null;
  itc_eligible: boolean;
  buyer_gstin: string | null;
}

export interface AdminPaymentsListResponse {
  total: number;
  limit: number;
  offset: number;
  items: AdminPaymentItem[];
}

export interface AdminRefundPayload {
  reason: string;
  revoke_subscription_and_credits: boolean;
}

export interface AdminRefundResponse {
  payment_id: string;
  payment_code: string;
  status: string;
  refund_id: string;
  refunded_amount_inr: number;
  email_sent: boolean;
}

// --- GST Verification Queue ---
export type GstVerificationStatus =
  | "NOT_APPLICABLE"
  | "PENDING_ADMIN_REVIEW"
  | "VERIFIED"
  | "REJECTED";

export interface AdminGstVerificationItem {
  company_id: string;
  company_name: string;
  company_email: string | null;
  gstin: string | null;
  legal_business_name: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  state_code: string | null;
  pincode: string | null;
  gst_verification_status: GstVerificationStatus;
  rejection_reason: string | null;
  verified_at: string | null;
  updated_at: string;
  latest_paid_order: {
    payment_id: string;
    payment_code: string;
    total_amount_inr: number;
    invoice_number: string | null;
  } | null;
}

export interface AdminGstVerificationsListResponse {
  total: number;
  limit: number;
  offset: number;
  items: AdminGstVerificationItem[];
}

export interface AdminGstReviewPayload {
  decision: "VERIFIED" | "REJECTED";
  rejection_reason?: string;
  auto_refund_paid_b2b_orders: boolean;
}

export interface AdminGstReviewResponse {
  company_id: string;
  gstin: string | null;
  gst_verification_status: GstVerificationStatus;
  rejection_reason?: string;
  refunded_payments: AdminRefundResponse[];
}

// --- Credit Wallets & Ledger ---
export interface AdminCreditWalletItem {
  company_id: string;
  company_name: string;
  company_email: string | null;
  job_credits_balance: number;
  resume_credits_balance: number;
  updated_at: string;
}

export interface AdminCreditLedgerItem {
  id: string;
  company_id: string;
  company_name: string;
  credit_type: "JOB_CREDIT" | "RESUME_CREDIT";
  delta: number;
  balance_after: number;
  reason: string;
  reference_id: string | null;
  created_at: string;
}

export interface AdminCreditsResponse {
  total: number;
  wallets: AdminCreditWalletItem[];
  recent_ledger: AdminCreditLedgerItem[];
}

export interface AdminCreditAdjustPayload {
  credit_type: "JOB_CREDIT" | "RESUME_CREDIT";
  delta: number;
  reason: string;
}

// --- Promo Coupons ---
export interface AdminCouponItem {
  id: string;
  code: string;
  description: string | null;
  discount_type: "PERCENT" | "FLAT_INR";
  discount_value: number;
  max_discount_inr: number | null;
  min_order_inr: number;
  usage_limit: number | null;
  used_count: number;
  valid_until: string | null;
  show_at_checkout: boolean;
  is_active: boolean;
  is_suspended: boolean;
  suspended_reason: string | null;
  suspended_at: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
}

export interface AdminCouponsListResponse {
  total: number;
  items: AdminCouponItem[];
}

export interface AdminCouponCreatePayload {
  code: string;
  description?: string | null;
  discount_type: "PERCENT" | "FLAT_INR";
  discount_value: number;
  max_discount_inr?: number | null;
  min_order_inr: number;
  usage_limit?: number | null;
  valid_until?: string | null;
  show_at_checkout: boolean;
  is_active: boolean;
}

export type AdminCouponUpdatePayload = Partial<Omit<AdminCouponCreatePayload, "code">>;

export interface AdminCouponSuspendPayload {
  suspend: boolean;
  reason?: string;
}

export interface AdminCouponDeleteResponse {
  id: string;
  code: string;
  delete_mode: "HARD_DELETED" | "SOFT_DELETED";
}