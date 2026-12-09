import { apiRequest } from "@/lib/api/client";
import type {
  AiMatchedJobCard,
  PublicJobDetail,
  PublicJobSearchParams,
  PublicJobSearchResponse,
} from "@/types/public-jobs";

function buildPublicJobsQuery(params: PublicJobSearchParams): string {
  const sp = new URLSearchParams();
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.location && params.location.trim()) {
    sp.set("location", params.location.trim());
  }
  if (params.workplace_type) sp.set("workplace_type", params.workplace_type);
  if (params.experience_range) {
    sp.set("experience_range", params.experience_range);
  }
  if (params.department && params.department.trim()) {
    sp.set("department", params.department.trim());
  }
  if (params.employment_type) {
    sp.set("employment_type", params.employment_type);
  }
  if (typeof params.min_salary_lpa === "number" && params.min_salary_lpa >= 0) {
    sp.set("min_salary_lpa", String(params.min_salary_lpa));
  }
  if (typeof params.limit === "number") sp.set("limit", String(params.limit));
  if (typeof params.offset === "number") sp.set("offset", String(params.offset));
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const publicJobsApi = {
  browseJobs: (
    params: PublicJobSearchParams = {},
    signal?: AbortSignal
  ): Promise<PublicJobSearchResponse> => {
    const qs = buildPublicJobsQuery(params);
    return apiRequest<PublicJobSearchResponse>(`/public/jobs${qs}`, {
      method: "GET",
      realm: "platform",
      signal,
    });
  },

  getJobDetail: (
    jobId: string,
    signal?: AbortSignal
  ): Promise<PublicJobDetail> =>
    apiRequest<PublicJobDetail>(`/public/jobs/${jobId}`, {
      method: "GET",
      realm: "platform",
      signal,
    }),

  getSimilarJobs: (
    jobId: string,
    signal?: AbortSignal
  ): Promise<{ items: PublicJobSearchResponse["items"] }> =>
    apiRequest<{ items: PublicJobSearchResponse["items"] }>(
      `/platform/public/jobs/${jobId}/similar`,
      {
        method: "GET",
        realm: "platform",
        signal,
      }
    ),

  getAiMatchedJobs: (
    limit = 20
  ): Promise<{ total_matched?: number; items: AiMatchedJobCard[] }> =>
    apiRequest<{ total_matched?: number; items: AiMatchedJobCard[] }>(
      `/platform/candidate/jobs/ai-match?limit=${limit}`,
      {
        method: "GET",
        realm: "platform",
      }
    ),

  applyToJob: (
    jobId: string,
    payload?: { cover_note?: string }
  ): Promise<{ application_id?: string; status?: string; message?: string }> =>
    apiRequest<{ application_id?: string; status?: string; message?: string }>(
      `/platform/candidate/jobs/${jobId}/apply`,
      {
        method: "POST",
        body: payload ?? {},
        realm: "platform",
      }
    ),

  toggleSaveJob: (
    jobId: string,
    currentlySaved = false
  ): Promise<{ is_saved?: boolean; saved_job_id?: string; message?: string }> =>
    apiRequest<{ is_saved?: boolean; saved_job_id?: string; message?: string }>(
      `/platform/candidate/saved-jobs/${jobId}`,
      {
        method: currentlySaved ? "DELETE" : "POST",
        realm: "platform",
      }
    ),
};