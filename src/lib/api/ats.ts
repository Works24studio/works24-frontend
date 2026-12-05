import { apiRequest } from "@/lib/api/client";
import type {
  AtsApplicantItem,
  AtsApplicationStatus,
  AtsStageTransitionPayload,
  RankedJobApplicantsResponse,
} from "@/types/ats";

export const employerAtsApi = {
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