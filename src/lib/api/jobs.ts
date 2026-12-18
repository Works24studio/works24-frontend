import { apiRequest } from "@/lib/api/client";
import type {
  PaginatedPublicJobsResponse,
  PublicJobCard,
  PublicJobDetail,
  PublicJobSearchParams,
} from "@/types/jobs";

export const publicJobsApi = {
  searchJobs: (params: PublicJobSearchParams) => {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    if (params.location) query.set("location", params.location);
    if (params.state) query.set("state", params.state);
    if (params.sort_by) query.set("sort_by", params.sort_by);
    if (params.workplace_type) query.set("workplace_type", params.workplace_type);
    if (params.experience_range)
      query.set("experience_range", params.experience_range);
    if (params.department) query.set("department", params.department);
    if (params.employment_type)
      query.set("employment_type", params.employment_type);
    if (params.min_salary_lpa !== undefined) {
      query.set("min_salary_lpa", String(params.min_salary_lpa));
    }
    query.set("limit", String(params.limit ?? 25));
    query.set("offset", String(params.offset ?? 0));

    return apiRequest<PaginatedPublicJobsResponse>(
      `/public/jobs?${query.toString()}`,
      {
        method: "GET",
        realm: "platform",
      }
    );
  },

  getJobDetail: (jobId: string) =>
    apiRequest<PublicJobDetail>(`/public/jobs/${jobId}`, {
      method: "GET",
      realm: "platform",
    }),

  getSimilarJobs: (jobId: string, limit = 4) =>
    apiRequest<PublicJobCard[]>(
      `/platform/public/jobs/${jobId}/similar?limit=${limit}`,
      {
        method: "GET",
        realm: "platform",
      }
    ),
};

export const candidateJobActionsApi = {
  getAiMatchedJobs: (limit = 20) =>
    apiRequest<{ total_matched: number; items: PublicJobCard[] }>(
      `/platform/candidate/jobs/ai-match?limit=${limit}`,
      {
        method: "GET",
        realm: "platform",
        redirectGuestOn401: true,
      }
    ),

  toggleSaveJob: async (jobId: string, currentlySaved: boolean) => {
    const res = await apiRequest<{
      is_saved?: boolean;
      message?: string;
      saved_job_id?: string;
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

  applyToJob: (jobId: string, payload?: { cover_note?: string }) =>
    apiRequest<{ application_id: string; status: string; message: string }>(
      `/platform/candidate/jobs/${jobId}/apply`,
      {
        method: "POST",
        body: payload ?? {},
        realm: "platform",
        redirectGuestOn401: true,
      }
    ),
};