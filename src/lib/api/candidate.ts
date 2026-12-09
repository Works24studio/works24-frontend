import { apiRequest } from "@/lib/api/client";
import type {
  CandidateEngagementSummary,
  CandidateFormOptions,
  CandidateProfileSelf,
  CvQualityScoreResponse,
  CvSyncComparisonResponse,
} from "@/types/candidate";

export interface CandidateApplicationItem {
  application_id: string;
  status: string;
  applied_at: string;
  job: {
    id: string;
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

  // CV Intelligence & 100-Pt Sync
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

  applyCvSyncChanges: (payload: {
    accept_all_cv_updates?: boolean;
    use_cv_full_name?: boolean;
    add_skills?: string[];
    experience_decisions?: Array<{
      action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
      profile_experience_id?: string | null;
      cv_index?: number | null;
    }>;
    education_decisions?: Array<{
      action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
      profile_education_id?: string | null;
      cv_index?: number | null;
    }>;
  }) =>
    apiRequest<{
      message: string;
      completeness_score: number;
      total_experience_months: number;
      cv_quality_score: number | null;
      cv_match_score: number | null;
    }>("/platform/cv-tools/sync/apply", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),
};