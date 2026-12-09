import { apiRequest } from "@/lib/api/client";
import type { PublicJobCard } from "@/types/jobs";

export type ApplicationStatus =
  | "APPLIED"
  | "VIEWED"
  | "SHORTLISTED"
  | "INTERVIEW_SCHEDULED"
  | "OFFERED"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export interface CandidateApplicationItem {
  application_id: string;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
  viewed_at?: string | null;
  shortlisted_at?: string | null;
  interview_scheduled_at?: string | null;
  interview_details?: {
    scheduled_for: string;
    mode: "VIDEO" | "ONSITE" | "PHONE";
    meeting_link_or_address: string;
    interviewer_name?: string | null;
  } | null;
  cv_filename_submitted?: string | null;
  ai_match_score?: number | null;
  ai_match_summary?: string | null;
  job: {
    job_id: string;
    slug: string;
    job_title: string;
    hiring_organisation_display: string;
    workplace_type: string;
    job_location?: string | null;
    salary_min_lpa?: number | null;
    salary_max_lpa?: number | null;
  };
  timeline: Array<{
    status: ApplicationStatus;
    note?: string | null;
    timestamp: string;
  }>;
}

export interface SavedJobEnrichedItem {
  saved_job_id: string;
  saved_at: string;
  personal_note?: string | null;
  is_still_accepting_applications: boolean;
  has_already_applied: boolean;
  ai_match_score: number;
  job: PublicJobCard;
}

export interface CustomJobAlertItem {
  id: string;
  alert_name: string;
  keywords: string[];
  skills: string[];
  preferred_cities: string[];
  work_modes: Array<"REMOTE" | "HYBRID" | "ONSITE">;
  employment_types: Array<"FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP">;
  min_ctc_lpa?: number | null;
  frequency: "DAILY" | "WEEKLY" | "PAUSED";
  is_active: boolean;
  current_matching_jobs_count: number;
  last_sent_at?: string | null;
  created_at: string;
}

export interface CandidateVisibilityResponse {
  visibility_mode: "ACTIVE_LOOKING" | "OPEN_TO_OFFERS" | "HIDDEN";
  blocked_company_domains: string[];
  daily_ai_digest_enabled: boolean;
  application_status_emails_enabled: boolean;
  updated_at?: string;
}

export const candidateEngagementApi = {
  listApplications: (status?: ApplicationStatus) => {
    const qs = status ? `?status=${status}` : "";
    return apiRequest<{ total: number; items: CandidateApplicationItem[] }>(
      `/platform/candidate/applications${qs}`,
      { method: "GET", realm: "platform", redirectGuestOn401: true }
    );
  },

  withdrawApplication: (applicationId: string) =>
    apiRequest<CandidateApplicationItem>(
      `/platform/candidate/applications/${applicationId}/withdraw`,
      { method: "POST", realm: "platform" }
    ),

  listSavedJobs: () =>
    apiRequest<{ total: number; items: SavedJobEnrichedItem[] }>(
      "/platform/candidate/saved-jobs?limit=50",
      { method: "GET", realm: "platform", redirectGuestOn401: true }
    ),

  saveJob: async (jobId: string) => {
    const res = await apiRequest<{
      message?: string;
      saved_job_id?: string;
      job_id?: string;
      is_saved?: boolean;
    }>(`/platform/candidate/saved-jobs/${jobId}`, {
      method: "POST",
      realm: "platform",
      redirectGuestOn401: true,
    });
    return {
      ...res,
      is_saved: typeof res?.is_saved === "boolean" ? res.is_saved : true,
    };
  },

  toggleSaveJob: async (jobId: string, currentlySaved: boolean) => {
    const res = await apiRequest<{
      message?: string;
      saved_job_id?: string;
      job_id?: string;
      is_saved?: boolean;
    }>(`/platform/candidate/saved-jobs/${jobId}`, {
      method: currentlySaved ? "DELETE" : "POST",
      realm: "platform",
      redirectGuestOn401: true,
    });
    return {
      ...res,
      is_saved:
        typeof res?.is_saved === "boolean" ? res.is_saved : !currentlySaved,
    };
  },

  removeSavedJob: (jobId: string) =>
    apiRequest<{ message: string }>(`/platform/candidate/saved-jobs/${jobId}`, {
      method: "DELETE",
      realm: "platform",
    }),

  listAlerts: () =>
    apiRequest<{ total: number; items: CustomJobAlertItem[] }>(
      "/platform/candidate/job-alerts",
      { method: "GET", realm: "platform", redirectGuestOn401: true }
    ),

  createAlert: (payload: {
    alert_name: string;
    keywords: string[];
    skills: string[];
    preferred_cities: string[];
    work_modes: Array<"REMOTE" | "HYBRID" | "ONSITE">;
    min_ctc_lpa?: number | null;
    frequency: "DAILY" | "WEEKLY" | "PAUSED";
  }) =>
    apiRequest<CustomJobAlertItem>("/platform/candidate/job-alerts", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  updateAlert: (
    alertId: string,
    payload: { frequency?: "DAILY" | "WEEKLY" | "PAUSED"; is_active?: boolean }
  ) =>
    apiRequest<CustomJobAlertItem>(`/platform/candidate/job-alerts/${alertId}`, {
      method: "PATCH",
      body: payload,
      realm: "platform",
    }),

  deleteAlert: (alertId: string) =>
    apiRequest<{ message: string }>(`/platform/candidate/job-alerts/${alertId}`, {
      method: "DELETE",
      realm: "platform",
    }),

  previewAlertJobs: (alertId: string) =>
    apiRequest<{
      alert: CustomJobAlertItem;
      matching_jobs: Array<PublicJobCard & { ai_match_score?: number }>;
    }>(`/platform/candidate/job-alerts/${alertId}/preview`, {
      method: "GET",
      realm: "platform",
    }),

  getVisibility: () =>
    apiRequest<CandidateVisibilityResponse>("/platform/candidate/visibility", {
      method: "GET",
      realm: "platform",
      redirectGuestOn401: true,
    }),

  updateVisibility: (payload: {
    visibility_mode: "ACTIVE_LOOKING" | "OPEN_TO_OFFERS" | "HIDDEN";
    blocked_company_domains: string[];
    daily_ai_digest_enabled: boolean;
    application_status_emails_enabled: boolean;
  }) =>
    apiRequest<CandidateVisibilityResponse>("/platform/candidate/visibility", {
      method: "PUT",
      body: payload,
      realm: "platform",
    }),
};