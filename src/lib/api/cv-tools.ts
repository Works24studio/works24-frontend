import { apiRequest } from "@/lib/api/client";
import { TOKEN_STORAGE_KEYS, useAuthStore } from "@/store/auth-store";
import type {
  CvQualityScoreResponse,
  CvSyncApplyPayload,
  CvSyncApplyResponse,
  CvSyncComparisonResponse,
} from "@/types/cv-tools";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "https://works24-api.onrender.com/api/v1";

export const cvToolsApi = {
  getQualityScore: (params?: { forceReparse?: boolean; jobId?: string | null }) => {
    const search = new URLSearchParams();
    if (params?.forceReparse) search.set("force_reparse", "true");
    if (params?.jobId) search.set("job_id", params.jobId);
    const qs = search.toString() ? `?${search.toString()}` : "";
    return apiRequest<CvQualityScoreResponse>(`/platform/cv-tools/quality${qs}`, {
      method: "GET",
      realm: "platform",
    });
  },

  getSyncComparison: () =>
    apiRequest<CvSyncComparisonResponse>("/platform/cv-tools/sync", {
      method: "GET",
      realm: "platform",
    }),

  applySyncUpdates: (payload: CvSyncApplyPayload) =>
    apiRequest<CvSyncApplyResponse>("/platform/cv-tools/sync/apply", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  getJsonReport: (jobId?: string | null) => {
    const qs = jobId
      ? `?format=json&job_id=${encodeURIComponent(jobId)}`
      : "?format=json";
    return apiRequest<{
      quality: CvQualityScoreResponse;
      sync: CvSyncComparisonResponse["sync_report"];
    }>(`/platform/cv-tools/report/download${qs}`, {
      method: "GET",
      realm: "platform",
    });
  },

  downloadPdfReport: async (
    jobId?: string | null,
    fallbackName = "Candidate"
  ): Promise<void> => {
    const store = useAuthStore.getState();
    const token =
      store.platformAccessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem(TOKEN_STORAGE_KEYS.PLATFORM_ACCESS)
        : null);

    const qs = jobId
      ? `?format=pdf&job_id=${encodeURIComponent(jobId)}`
      : "?format=pdf";
    const res = await fetch(
      `${API_BASE_URL}/platform/cv-tools/report/download${qs}`,
      {
        method: "GET",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );

    if (!res.ok) {
      let msg = "Unable to download Works24 Pulse PDF report right now.";
      try {
        const err = await res.json();
        if (typeof err?.detail === "string") msg = err.detail;
      } catch {
        // ignore parse failure
      }
      throw new Error(msg);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const fileName =
      match?.[1] || `Works24_Pulse_Report_${fallbackName}.pdf`;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  },
};