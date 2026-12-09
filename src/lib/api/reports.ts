import { apiRequest } from "@/lib/api/client";
import { TOKEN_STORAGE_KEYS, useAuthStore } from "@/store/auth-store";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

export type PlatformReportType =
  | "EMPLOYER_JOBS_SUMMARY"
  | "EMPLOYER_APPLICANTS_PIPELINE"
  | "CANDIDATE_APPLICATIONS_HISTORY"
  | "CANDIDATE_PROFILE_READINESS";

export interface ReportOptionItem {
  report_type: PlatformReportType;
  title: string;
  description: string;
}

export interface ReportOptionsResponse {
  employer_reports: ReportOptionItem[];
  candidate_reports: ReportOptionItem[];
  supported_formats: Array<"pdf" | "csv">;
}

export const reportsApi = {
  getOptions: () =>
    apiRequest<ReportOptionsResponse>("/platform/reports/options", {
      method: "GET",
      realm: "platform",
    }),

  downloadReport: async (params: {
    report_type: PlatformReportType;
    format: "pdf" | "csv";
    company_id?: string | null;
    job_id?: string | null;
  }): Promise<void> => {
    const store = useAuthStore.getState();
    const token =
      store.platformAccessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS)
        : null);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const companyId = params.company_id ?? store.activeCompanyId;
    if (companyId) headers["X-Company-ID"] = companyId;

    const res = await fetch(`${API_BASE_URL}/platform/reports/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        report_type: params.report_type,
        format: params.format,
        company_id: companyId || null,
        job_id: params.job_id || null,
      }),
    });

    if (!res.ok) {
      let msg = "Failed to generate report. Please try again.";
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
      match?.[1] || `Works24_Report_${params.report_type}.${params.format}`;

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