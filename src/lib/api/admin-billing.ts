import { apiRequest } from "@/lib/api/client";
import { TOKEN_STORAGE_KEYS, useAuthStore } from "@/store/auth-store";
import type {
  AdminBillingSummary,
  AdminCouponCreatePayload,
  AdminCouponDeleteResponse,
  AdminCouponsListResponse,
  AdminCouponSuspendPayload,
  AdminCouponUpdatePayload,
  AdminCreditAdjustPayload,
  AdminCreditsResponse,
  AdminGstReviewPayload,
  AdminGstReviewResponse,
  AdminGstVerificationsListResponse,
  AdminPaymentsListResponse,
  AdminPlanCreatePayload,
  AdminPlansListResponse,
  AdminPlanUpdatePayload,
  AdminRefundPayload,
  AdminRefundResponse,
  AdminSubscriptionActionPayload,
  AdminSubscriptionActionResponse,
  AdminSubscriptionsListResponse,
} from "@/types/admin-billing";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

function buildQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      sp.set(key, String(val));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function sanitizeFilename(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_");
  return cleaned.endsWith(".pdf") ? cleaned : `${cleaned || "Works24-Invoice"}.pdf`;
}

export const adminBillingApi = {
  getSummary(): Promise<AdminBillingSummary> {
    return apiRequest<AdminBillingSummary>("/admin/billing/summary", {
      method: "GET",
      realm: "admin",
    });
  },

  listPlans(): Promise<AdminPlansListResponse> {
    return apiRequest<AdminPlansListResponse>("/admin/billing/plans", {
      method: "GET",
      realm: "admin",
    });
  },

  createPlan(
    payload: AdminPlanCreatePayload
  ): Promise<{ id: string; code: string; name: string; is_active: boolean }> {
    return apiRequest("/admin/billing/plans", {
      method: "POST",
      realm: "admin",
      body: payload,
    });
  },

  updatePlan(
    planId: string,
    payload: AdminPlanUpdatePayload
  ): Promise<{ id: string; code: string; name: string; is_active: boolean }> {
    return apiRequest(`/admin/billing/plans/${encodeURIComponent(planId)}`, {
      method: "PATCH",
      realm: "admin",
      body: payload,
    });
  },

  listSubscriptions(params: {
    status?: string;
    is_trial?: boolean;
    q?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<AdminSubscriptionsListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return apiRequest<AdminSubscriptionsListResponse>(`/admin/billing/subscriptions${qs}`, {
      method: "GET",
      realm: "admin",
    });
  },

  actionSubscription(
    subscriptionId: string,
    payload: AdminSubscriptionActionPayload
  ): Promise<AdminSubscriptionActionResponse> {
    return apiRequest<AdminSubscriptionActionResponse>(
      `/admin/billing/subscriptions/${encodeURIComponent(subscriptionId)}/action`,
      {
        method: "POST",
        realm: "admin",
        body: payload,
      }
    );
  },

  listPayments(params: {
    status?: string;
    invoice_type?: string;
    q?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<AdminPaymentsListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return apiRequest<AdminPaymentsListResponse>(`/admin/billing/payments${qs}`, {
      method: "GET",
      realm: "admin",
    });
  },

  refundPayment(
    paymentId: string,
    payload: AdminRefundPayload
  ): Promise<AdminRefundResponse> {
    return apiRequest<AdminRefundResponse>(
      `/admin/billing/payments/${encodeURIComponent(paymentId)}/refund`,
      {
        method: "POST",
        realm: "admin",
        body: payload,
      }
    );
  },

  resendInvoiceEmail(
    invoiceId: string
  ): Promise<{ invoice_number: string; sent_to: string }> {
    return apiRequest(
      `/admin/billing/invoices/${encodeURIComponent(invoiceId)}/resend`,
      {
        method: "POST",
        realm: "admin",
      }
    );
  },

  async downloadInvoicePdf(
    invoiceId: string,
    fallbackFilename = "Works24-Invoice.pdf"
  ): Promise<void> {
    const store = useAuthStore.getState();
    const token =
      store.adminAccessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.ADMIN_ACCESS)
        : null);

    const res = await fetch(
      `${API_BASE_URL}/admin/billing/invoices/${encodeURIComponent(invoiceId)}/download`,
      {
        method: "GET",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );

    if (!res.ok) {
      throw new Error(`Failed to download tax invoice PDF (HTTP ${res.status}).`);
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

  listGstVerifications(params: {
    status?: string;
    q?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<AdminGstVerificationsListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return apiRequest<AdminGstVerificationsListResponse>(
      `/admin/billing/gst-verifications${qs}`,
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  reviewGstProfile(
    companyId: string,
    payload: AdminGstReviewPayload
  ): Promise<AdminGstReviewResponse> {
    return apiRequest<AdminGstReviewResponse>(
      `/admin/billing/gst-verifications/${encodeURIComponent(companyId)}/review`,
      {
        method: "POST",
        realm: "admin",
        body: payload,
      }
    );
  },

  listCredits(params: {
    q?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<AdminCreditsResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return apiRequest<AdminCreditsResponse>(`/admin/billing/credits${qs}`, {
      method: "GET",
      realm: "admin",
    });
  },

  adjustCompanyCredits(
    companyId: string,
    payload: AdminCreditAdjustPayload
  ): Promise<{
    company_id: string;
    job_credits_balance: number;
    resume_credits_balance: number;
  }> {
    return apiRequest(
      `/admin/billing/credits/${encodeURIComponent(companyId)}/adjust`,
      {
        method: "POST",
        realm: "admin",
        body: payload,
      }
    );
  },

  listCoupons(includeDeleted = false): Promise<AdminCouponsListResponse> {
    const qs = includeDeleted ? "?include_deleted=true" : "";
    return apiRequest<AdminCouponsListResponse>(`/admin/billing/coupons${qs}`, {
      method: "GET",
      realm: "admin",
    });
  },

  createCoupon(
    payload: AdminCouponCreatePayload
  ): Promise<{ id: string; code: string; is_active: boolean; show_at_checkout: boolean }> {
    return apiRequest("/admin/billing/coupons", {
      method: "POST",
      realm: "admin",
      body: payload,
    });
  },

  updateCoupon(
    couponId: string,
    payload: AdminCouponUpdatePayload
  ): Promise<{
    id: string;
    code: string;
    is_active: boolean;
    is_suspended: boolean;
    show_at_checkout: boolean;
  }> {
    return apiRequest(`/admin/billing/coupons/${encodeURIComponent(couponId)}`, {
      method: "PATCH",
      realm: "admin",
      body: payload,
    });
  },

  suspendCoupon(
    couponId: string,
    payload: AdminCouponSuspendPayload
  ): Promise<{
    id: string;
    code: string;
    is_suspended: boolean;
    suspended_reason: string | null;
  }> {
    return apiRequest(
      `/admin/billing/coupons/${encodeURIComponent(couponId)}/suspend`,
      {
        method: "POST",
        realm: "admin",
        body: payload,
      }
    );
  },

  deleteCoupon(couponId: string): Promise<AdminCouponDeleteResponse> {
    return apiRequest<AdminCouponDeleteResponse>(
      `/admin/billing/coupons/${encodeURIComponent(couponId)}`,
      {
        method: "DELETE",
        realm: "admin",
      }
    );
  },
};