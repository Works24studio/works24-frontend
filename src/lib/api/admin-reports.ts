import { apiRequest, TOKEN_STORAGE_KEYS } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

export type AdminReportCategoryKey =
  | "BUSINESS_GROWTH"
  | "EMPLOYER_CONSULTANCY"
  | "CANDIDATE"
  | "JOBS_RECRUITMENT"
  | "REVENUE_SUBSCRIPTIONS"
  | "AI_RESUME_DB"
  | "ADMIN_SECURITY";

export type AdminDatePreset =
  | "ALL"
  | "TODAY"
  | "YESTERDAY"
  | "LAST_7_DAYS"
  | "LAST_30_DAYS"
  | "MONTHLY"
  | "YEARLY"
  | "CUSTOM";

export type AdminExportFormat = "xlsx" | "pdf" | "csv";

export interface AdminReportCatalogItem {
  key: string;
  category: AdminReportCategoryKey;
  title: string;
  description: string;
}

export interface AdminReportsCatalogResponse {
  categories: Array<{ key: AdminReportCategoryKey; label: string }>;
  reports: AdminReportCatalogItem[];
  supported_formats: AdminExportFormat[];
}

export interface AdminReportQueryParams {
  report_key: string;
  format?: AdminExportFormat;
  date_preset?: AdminDatePreset;
  date_from?: string | null;
  date_to?: string | null;
  location?: string | null;
  industry?: string | null;
  account_type?: string | null;
  status?: string | null;
  plan?: string | null;
  mask_pii?: boolean;
}

export interface AdminReportPreviewResponse {
  report_key: string;
  title: string;
  subtitle: string;
  generated_at: string;
  pii_masked: boolean;
  headers: string[];
  rows: string[][];
  total_rows: number;
  summary_metrics: Array<{ label: string; value: string | number }>;
}

export interface AdminExportHistoryItem {
  id: string;
  report_key: string;
  report_title: string;
  category: string;
  format: string;
  exported_by: string;
  exported_at: string;
}

export const adminReportsApi = {
  getCatalog: () =>
    apiRequest<AdminReportsCatalogResponse>("/admin/reports/catalog", {
      method: "GET",
      realm: "admin",
    }),

  previewReport: (params: AdminReportQueryParams) =>
    apiRequest<AdminReportPreviewResponse>("/admin/reports/preview", {
      method: "POST",
      realm: "admin",
      body: {
        ...params,
        format: params.format || "xlsx",
      },
    }),

  getExportHistory: (limit = 50) =>
    apiRequest<{ total: number; items: AdminExportHistoryItem[] }>(
      `/admin/reports/export-history?limit=${limit}`,
      {
        method: "GET",
        realm: "admin",
      }
    ),

  downloadReport: async (params: AdminReportQueryParams): Promise<void> => {
    const store = useAuthStore.getState();
    const token =
      store.adminAccessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.ADMIN_ACCESS)
        : null);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const format = params.format || "xlsx";
    const res = await fetch(`${API_BASE_URL}/admin/reports/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        report_key: params.report_key,
        format,
        date_preset: params.date_preset || "ALL",
        date_from: params.date_from || null,
        date_to: params.date_to || null,
        location: params.location || null,
        industry: params.industry || null,
        account_type: params.account_type || null,
        status: params.status || null,
        plan: params.plan || null,
        mask_pii: params.mask_pii ?? true,
      }),
    });

    if (!res.ok) {
      let msg = "Failed to download report. Please try again.";
      try {
        const err = await res.json();
        if (typeof err?.detail === "string") msg = err.detail;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename =
      match?.[1] || `Works24_Admin_${params.report_key}.${format}`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  },
};