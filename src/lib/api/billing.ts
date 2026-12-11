import { apiRequest } from "@/lib/api/client";
import { TOKEN_STORAGE_KEYS, useAuthStore } from "@/store/auth-store";
import type {
  AvailableCouponsResponse,
  BillingHistoryResponse,
  BillingPlansResponse,
  BillingStatusResponse,
  CheckoutQuoteRequest,
  CheckoutQuoteResponse,
  CreateCheckoutOrderRequest,
  CreateCheckoutOrderResponse,
  GstinLookupResponse,
  ValidateCouponResponse,
  VerifyOrderResponse,
  ActivateFreePlanResponse
} from "@/types/billing";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

function resolveActiveCompanyId(): string | null {
  const store = useAuthStore.getState();
  return (
    store.activeCompanyId ??
    store.getActiveCompany()?.company_id ??
    store.platformUser?.active_company_id ??
    store.platformUser?.companies?.[0]?.company_id ??
    null
  );
}

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_");
  return cleaned.endsWith(".pdf") ? cleaned : `${cleaned || "Works24-Tax-Invoice"}.pdf`;
}

export const platformBillingApi = {
  getPlans(companyId?: string | null): Promise<BillingPlansResponse> {
    const resolvedId = companyId ?? resolveActiveCompanyId();
    const headers: Record<string, string> = {};
    if (resolvedId) {
      headers["X-Company-ID"] = resolvedId;
    }
    return apiRequest<BillingPlansResponse>("/platform/billing/plans", {
      method: "GET",
      realm: "platform",
      skipAuth: true,
      headers,
    });
  },

  activateFreePlan(
    companyId?: string | null
  ): Promise<ActivateFreePlanResponse> {
    return apiRequest<ActivateFreePlanResponse>(
      "/platform/billing/free/activate",
      {
        method: "POST",
        realm: "platform",
        companyIdOverride: companyId ?? undefined,
      }
    );
  },

  lookupGstin(params: {
    gstin: string;
    company_name?: string;
    city?: string;
  }): Promise<GstinLookupResponse> {
    const sp = new URLSearchParams({ gstin: params.gstin.trim().toUpperCase() });
    if (params.company_name?.trim()) {
      sp.set("company_name", params.company_name.trim());
    }
    if (params.city?.trim()) {
      sp.set("city", params.city.trim());
    }
    return apiRequest<GstinLookupResponse>(
      `/platform/billing/gstin/lookup?${sp.toString()}`,
      {
        method: "GET",
        realm: "platform",
      }
    );
  },

  getStatus(companyId?: string | null): Promise<BillingStatusResponse> {
    return apiRequest<BillingStatusResponse>("/platform/billing/status", {
      method: "GET",
      realm: "platform",
      companyIdOverride: companyId ?? undefined,
    });
  },

  getAvailableCoupons(params: {
    plan_code?: string;
    billing_cycle?: "TRIAL" | "MONTHLY" | "ANNUAL";
    companyId?: string | null;
  } = {}): Promise<AvailableCouponsResponse> {
    const sp = new URLSearchParams();
    if (params.plan_code) sp.set("plan_code", params.plan_code);
    if (params.billing_cycle) sp.set("billing_cycle", params.billing_cycle);
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    return apiRequest<AvailableCouponsResponse>(
      `/platform/billing/coupons/available${qs}`,
      {
        method: "GET",
        realm: "platform",
        companyIdOverride: params.companyId ?? undefined,
      }
    );
  },

  validateCoupon(
    payload: CheckoutQuoteRequest,
    companyId?: string | null
  ): Promise<ValidateCouponResponse> {
    return apiRequest<ValidateCouponResponse>("/platform/billing/coupons/validate", {
      method: "POST",
      realm: "platform",
      companyIdOverride: companyId ?? undefined,
      body: payload,
    });
  },

  calculateQuote(
    payload: CheckoutQuoteRequest,
    companyId?: string | null
  ): Promise<CheckoutQuoteResponse> {
    return apiRequest<CheckoutQuoteResponse>("/platform/billing/checkout/quote", {
      method: "POST",
      realm: "platform",
      companyIdOverride: companyId ?? undefined,
      body: payload,
    });
  },

  createOrder(
    payload: CreateCheckoutOrderRequest,
    companyId?: string | null
  ): Promise<CreateCheckoutOrderResponse> {
    return apiRequest<CreateCheckoutOrderResponse>(
      "/platform/billing/checkout/create-order",
      {
        method: "POST",
        realm: "platform",
        companyIdOverride: companyId ?? undefined,
        body: payload,
      }
    );
  },

  verifyOrder(
    orderId: string,
    companyId?: string | null
  ): Promise<VerifyOrderResponse> {
    return apiRequest<VerifyOrderResponse>(
      `/platform/billing/orders/${encodeURIComponent(orderId)}/verify`,
      {
        method: "GET",
        realm: "platform",
        companyIdOverride: companyId ?? undefined,
      }
    );
  },

  getHistory(companyId?: string | null): Promise<BillingHistoryResponse> {
    return apiRequest<BillingHistoryResponse>("/platform/billing/history", {
      method: "GET",
      realm: "platform",
      companyIdOverride: companyId ?? undefined,
    });
  },

  async downloadInvoicePdf(
    invoiceId: string,
    fallbackFilename = "Works24-Tax-Invoice.pdf",
    companyId?: string | null
  ): Promise<void> {
    const store = useAuthStore.getState();
    const token =
      store.platformAccessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS)
        : null);
    const resolvedCompanyId = companyId ?? resolveActiveCompanyId();

    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (resolvedCompanyId) headers["X-Company-ID"] = resolvedCompanyId;

    const res = await fetch(
      `${API_BASE_URL}/platform/billing/invoices/${encodeURIComponent(invoiceId)}/download`,
      {
        method: "GET",
        headers,
      }
    );

    if (!res.ok) {
      throw new Error(`Unable to download tax invoice PDF (HTTP ${res.status}).`);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = sanitizeFilename(match?.[1] || fallbackFilename);

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};