import { apiRequest } from "@/lib/api/client";
import { TOKEN_STORAGE_KEYS, useAuthStore } from "@/store/auth-store";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

export type PlatformReportType =
  | "EMPLOYER_JOB_POSTING"
  | "EMPLOYER_JOBS_SUMMARY"
  | "EMPLOYER_CANDIDATE_REPORT"
  | "EMPLOYER_APPLICANTS_PIPELINE"
  | "EMPLOYER_INTERVIEW_REPORT"
  | "EMPLOYER_HIRING_REPORT"
  | "EMPLOYER_AI_MATCH_REPORT"
  | "EMPLOYER_RECRUITMENT_PERFORMANCE"
  | "EMPLOYER_TEAM_PERFORMANCE"
  | "EMPLOYER_RESUME_DOWNLOAD"
  | "EMPLOYER_SUBSCRIPTION_USAGE"
  | "EMPLOYER_PAYMENT_INVOICE"
  | "CANDIDATE_APPLICATIONS_HISTORY"
  | "CANDIDATE_PROFILE_READINESS";

export type ReportDatePreset =
  | "ALL"
  | "TODAY"
  | "LAST_7_DAYS"
  | "LAST_30_DAYS"
  | "THIS_MONTH"
  | "CUSTOM";

export type ReportExportFormat = "xlsx" | "pdf" | "csv";

export interface ReportOptionItem {
  report_type: PlatformReportType;
  title: string;
  description: string;
  priority?: "Essential" | "Advanced";
  restricted?: boolean;
}

export interface ReportOptionsResponse {
  employer_reports: ReportOptionItem[];
  candidate_reports: ReportOptionItem[];
  supported_formats: ReportExportFormat[];
}

export interface ReportFilterParams {
  report_type: PlatformReportType;
  format?: ReportExportFormat;
  company_id?: string | null;
  job_id?: string | null;
  department?: string | null;
  location?: string | null;
  job_status?: string | null;
  recruiter_id?: string | null;
  date_preset?: ReportDatePreset;
  date_from?: string | null;
  date_to?: string | null;
}

export interface ReportPreviewResponse {
  report_type: string;
  title: string;
  subtitle: string;
  company_name: string;
  generated_at: string;
  headers: string[];
  rows: string[][];
  total_rows: number;
  summary_metrics: Array<{ label: string; value: string | number }>;
}

export const reportsApi = {
  getOptions: () =>
    apiRequest<ReportOptionsResponse>("/platform/reports/options", {
      method: "GET",
      realm: "platform",
    }),

  previewReport: (params: ReportFilterParams) =>
    apiRequest<ReportPreviewResponse>("/platform/reports/preview", {
      method: "POST",
      realm: "platform",
      body: {
        ...params,
        format: params.format || "xlsx",
        company_id: params.company_id ?? useAuthStore.getState().activeCompanyId ?? null,
      },
    }),

  downloadReport: async (params: ReportFilterParams): Promise<void> => {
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

    const format = params.format || "xlsx";
    const res = await fetch(`${API_BASE_URL}/platform/reports/generate`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        report_type: params.report_type,
        format,
        company_id: companyId || null,
        job_id: params.job_id || null,
        department: params.department || null,
        location: params.location || null,
        job_status: params.job_status || null,
        recruiter_id: params.recruiter_id || null,
        date_preset: params.date_preset || "ALL",
        date_from: params.date_from || null,
        date_to: params.date_to || null,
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
      match?.[1] || `Works24_Report_${params.report_type}.${format}`;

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