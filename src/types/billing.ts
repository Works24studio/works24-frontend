export type BillingCycle = "TRIAL" | "MONTHLY" | "ANNUAL";

export type EntitlementState =
  | "NO_PLAN"
  | "TRIAL_ACTIVE"
  | "TRIAL_EXPIRED"
  | "ACTIVE";

export interface BillingPlanItem {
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
}

export interface BillingPlansResponse {
  eligible_for_trial: boolean;
  trial_plan: BillingPlanItem | null;
  plans: BillingPlanItem[];
  gst_rate: number;
  seller_legal_name: string;
}

export interface AvailableCouponPromptItem {
  code: string;
  description: string;
  discount_type: "PERCENT" | "FLAT_INR";
  discount_value: number;
  max_discount_inr: number | null;
  min_order_inr: number;
  valid_until: string | null;
  meets_min_order: boolean;
  estimated_savings_inr: number;
}

export interface AvailableCouponsResponse {
  items: AvailableCouponPromptItem[];
  best_coupon_code: string | null;
}

export interface CheckoutQuoteRequest {
  plan_code: string;
  billing_cycle: BillingCycle;
  coupon_code?: string | null;
  buyer_state_code?: string | null;
  has_gst: boolean;
}

export interface CheckoutQuoteResponse {
  plan_id: string;
  plan_code: string;
  plan_name: string;
  billing_cycle: BillingCycle;
  coupon_id: string | null;
  coupon_code: string | null;
  base_amount_inr: number;
  discount_amount_inr: number;
  taxable_amount_inr: number;
  gst_rate: number;
  is_intra_state: boolean;
  cgst_amount_inr: number;
  sgst_amount_inr: number;
  igst_amount_inr: number;
  total_amount_inr: number;
  invoice_type: "B2B_TAX_INVOICE" | "B2C_TAX_INVOICE";
  itc_eligible: boolean;
}

export interface ValidateCouponResponse {
  valid: boolean;
  coupon_code: string | null;
  discount_amount_inr: number;
  taxable_amount_inr: number;
  total_amount_inr: number;
  quote: CheckoutQuoteResponse;
}

export interface EmployerGstDetailsPayload {
  has_gst: boolean;
  gstin?: string | null;
  legal_business_name?: string | null;
  address_line_1: string;
  address_line_2?: string | null;
  city: string;
  state: string;
  state_code?: string | null;
  pincode: string;
}

export interface CreateCheckoutOrderRequest {
  plan_code: string;
  billing_cycle: BillingCycle;
  coupon_code?: string | null;
  gst_details: EmployerGstDetailsPayload;
}

export interface CreateCheckoutOrderResponse {
  payment_id: string;
  payment_code: string;
  cashfree_order_id: string;
  payment_session_id: string | null;
  cashfree_env: "SANDBOX" | "PRODUCTION" | string;
  quote: CheckoutQuoteResponse;
}

export interface VerifyOrderResponse {
  status: string;
  gateway_order_status?: string;
  payment_code: string;
  invoice_number?: string | null;
  invoice_id?: string | null;
}

export interface GstinLookupResponse {
  gstin: string;
  state_code: string;
  state: string;
  pan: string;
  legal_business_name: string;
  address_line_1: string;
  city: string;
  pincode: string;
  format_valid: boolean;
  source: string;
}

export interface EmployerGstProfileSummary {
  has_gst: boolean;
  gstin: string | null;
  legal_business_name: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  city: string | null;
  state: string | null;
  state_code: string | null;
  pincode: string | null;
  gst_verification_status:
    | "NOT_APPLICABLE"
    | "PENDING_ADMIN_REVIEW"
    | "VERIFIED"
    | "REJECTED";
  rejection_reason: string | null;
}

export interface BillingStatusResponse {
  company_id: string;
  entitlement_state: EntitlementState;
  is_locked: boolean;
  lock_message: string | null;
  eligible_for_trial: boolean;
  plan_code: string | null;
  plan_name: string | null;
  is_trial: boolean;
  trial_ends_at: string | null;
  current_period_end: string | null;
  job_credits_balance: number;
  resume_credits_balance: number;
  gst_profile: EmployerGstProfileSummary | null;
}

export interface BillingHistoryItem {
  payment_id: string;
  payment_code: string;
  cashfree_order_id: string;
  cashfree_payment_id: string | null;
  initiated_by_user_id: string | null;
  plan_name: string;
  billing_cycle: string;
  base_amount_inr: number;
  discount_amount_inr: number;
  taxable_amount_inr: number;
  cgst_amount_inr: number;
  sgst_amount_inr: number;
  igst_amount_inr: number;
  total_amount_inr: number;
  status: string;
  refund_reason: string | null;
  paid_at: string | null;
  created_at: string;
  invoice_id: string | null;
  invoice_number: string | null;
  invoice_type: string | null;
  itc_eligible: boolean;
}

export interface BillingHistoryResponse {
  total: number;
  items: BillingHistoryItem[];
}

export interface ActivateFreePlanResponse {
  activated: boolean;
  plan_code: string;
  plan_name: string;
  current_period_end: string;
  job_credits_balance: number;
  resume_credits_balance: number;
  message: string;
}