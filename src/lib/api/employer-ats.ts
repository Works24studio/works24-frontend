import { apiRequest } from "@/lib/api/client";
import type {
  AtsApplicantItem,
  AtsApplicationStatus,
  AtsStageTransitionPayload,
  CompanyTalentPoolResponse,
  RankedJobApplicantsResponse,
} from "@/types/ats";

export const employerAtsApi = {
  searchCompanyTalentPool: (params: {
    q?: string;
    job_id?: string;
    status?: AtsApplicationStatus | "";
    experience_mode?: "FRESHER" | "EXPERIENCED" | "";
    city?: string;
    min_match_score?: number;
    sort_by?: "ai_match_score" | "applied_at";
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams({
      sort_by: params.sort_by ?? "ai_match_score",
      limit: String(params.limit ?? 25),
      offset: String(params.offset ?? 0),
    });
    if (params.q?.trim()) query.set("q", params.q.trim());
    if (params.job_id) query.set("job_id", params.job_id);
    if (params.status) query.set("status", params.status);
    if (params.experience_mode) query.set("experience_mode", params.experience_mode);
    if (params.city?.trim()) query.set("city", params.city.trim());
    if (params.min_match_score != null) {
      query.set("min_match_score", String(params.min_match_score));
    }

    return apiRequest<CompanyTalentPoolResponse>(
      `/platform/employer/applications?${query.toString()}`,
      { method: "GET", realm: "platform" }
    );
  },

  listJobApplicants: (params: {
    jobId: string;
    status?: AtsApplicationStatus | "ALL";
    sortBy?: "ai_match_score" | "applied_at";
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams({
      sort_by: params.sortBy ?? "ai_match_score",
      limit: String(params.limit ?? 25),
      offset: String(params.offset ?? 0),
    });
    if (params.status && params.status !== "ALL") {
      query.set("status", params.status);
    }
    return apiRequest<RankedJobApplicantsResponse>(
      `/platform/employer/jobs/${params.jobId}/applications?${query.toString()}`,
      { method: "GET", realm: "platform" }
    );
  },

  openApplicantDetail: (applicationId: string) =>
    apiRequest<AtsApplicantItem>(
      `/platform/employer/applications/${applicationId}`,
      {
        method: "GET",
        realm: "platform",
      }
    ),

  transitionStage: (
    applicationId: string,
    payload: AtsStageTransitionPayload
  ) =>
    apiRequest<AtsApplicantItem>(
      `/platform/employer/applications/${applicationId}/stage`,
      {
        method: "PATCH",
        body: payload,
        realm: "platform",
      }
    ),
};