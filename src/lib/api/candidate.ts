import { apiBlobRequest, apiRequest } from "@/lib/api/client";
import type {
  CandidateEngagementSummary,
  CandidateFormOptions,
  CandidateProfileSelf,
} from "@/types/candidate";
import type {
  CvQualityScoreResponse,
  CvSyncApplyPayload,
  CvSyncApplyResponse,
  CvSyncComparisonResponse,
} from "@/types/cv-tools";

export interface CandidateApplicationItem {
  application_id: string;
  status: string;
  applied_at: string;
  job: {
    id?: string;
    job_id?: string;
    slug?: string;
    job_title: string;
    hiring_organisation_display: string;
    job_location?: string | null;
    workplace_type?: string;
    salary_min_lpa?: number | null;
    salary_max_lpa?: number | null;
  };
}

export interface PaginatedCandidateApplications {
  total: number;
  items: CandidateApplicationItem[];
}

export const candidateApplicationsApi = {
  listMyApplications: (
    statusFilter?: string,
    limit = 100,
    offset = 0
  ): Promise<PaginatedCandidateApplications> => {
    const sp = new URLSearchParams();
    if (statusFilter) sp.set("status", statusFilter);
    sp.set("limit", String(limit));
    sp.set("offset", String(offset));

    return apiRequest<PaginatedCandidateApplications>(
      `/platform/candidate/applications?${sp.toString()}`,
      {
        method: "GET",
        realm: "platform",
      }
    );
  },
};

export const candidateApi = {
  getFormOptions: () =>
    apiRequest<CandidateFormOptions>("/platform/candidate/form-options", {
      method: "GET",
      realm: "platform",
      skipAuth: true,
    }),

  getMyProfile: () =>
    apiRequest<CandidateProfileSelf>("/platform/candidate/profile", {
      method: "GET",
      realm: "platform",
      redirectGuestOn401: true,
    }),

  saveDraft: (payload: Record<string, unknown>) =>
    apiRequest<{ message: string; profile: CandidateProfileSelf }>(
      "/platform/candidate/profile/draft",
      {
        method: "PUT",
        body: payload,
        realm: "platform",
      }
    ),

  submitProfile: (payload: Record<string, unknown>) =>
    apiRequest<CandidateProfileSelf>("/platform/candidate/profile", {
      method: "PUT",
      body: payload,
      realm: "platform",
    }),

  downloadProfileCv: async (
    payload?: Record<string, unknown>
  ): Promise<{ filename: string }> => {
    const { blob, headers } = await apiBlobRequest(
      "/platform/candidate/profile/download-cv",
      {
        method: "POST",
        body: payload ?? {},
        realm: "platform",
      }
    );

    const disposition = headers.get("content-disposition") || "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || "Works24_ATS_CV.pdf";

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    return { filename };
  },

  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<{
      photo_url: string;
      message: string;
    }>("/platform/candidate/photo", {
      method: "POST",
      body: formData,
      realm: "platform",
    });
  },

  removePhoto: () =>
    apiRequest<{
      photo_url: null;
      message: string;
    }>("/platform/candidate/photo", {
      method: "DELETE",
      realm: "platform",
    }),

  uploadCv: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<{
      filename: string;
      uploaded_at: string;
      completeness_score: number;
      message: string;
    }>("/platform/candidate/cv", {
      method: "POST",
      body: formData,
      realm: "platform",
    });
  },

  getCvViewUrl: () =>
    apiRequest<{
      filename: string;
      signed_url: string;
      expires_in_seconds: number;
    }>("/platform/candidate/cv/view", {
      method: "GET",
      realm: "platform",
    }),

  removeCv: () =>
    apiRequest<{
      has_cv: boolean;
      completeness_score: number;
      message: string;
    }>("/platform/candidate/cv", {
      method: "DELETE",
      realm: "platform",
    }),

  getEngagementSummary: () =>
    apiRequest<CandidateEngagementSummary>(
      "/platform/candidate/engagement/summary",
      {
        method: "GET",
        realm: "platform",
        redirectGuestOn401: true,
      }
    ),

  getCvQualityScore: (forceReparse = false) =>
    apiRequest<CvQualityScoreResponse>(
      `/platform/cv-tools/quality?force_reparse=${forceReparse}`,
      {
        method: "GET",
        realm: "platform",
        redirectGuestOn401: true,
      }
    ),

  getCvSyncComparison: () =>
    apiRequest<CvSyncComparisonResponse>("/platform/cv-tools/sync", {
      method: "GET",
      realm: "platform",
      redirectGuestOn401: true,
    }),

  applyCvSyncChanges: (payload: CvSyncApplyPayload) =>
    apiRequest<CvSyncApplyResponse>("/platform/cv-tools/sync/apply", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),
};