import { apiRequest } from "@/lib/api/client";
import type {
  AdminApplicationDetailResponse,
  AdminApplicationOverrideRequest,
  AdminApplicationsListResponse,
  AdminApplicationTelemetryResponse,
} from "@/types/admin-applications";

export interface ListAdminApplicationsParams {
  status?: string;
  company_id?: string;
  job_id?: string;
  min_match_score?: number;
  q?: string;
  limit?: number;
  offset?: number;
}

function buildQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      sp.set(key, String(val));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const adminApplicationsApi = {
  getTelemetry(): Promise<AdminApplicationTelemetryResponse> {
    return apiRequest<AdminApplicationTelemetryResponse>(
      "/admin/applications/telemetry",
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  listApplications(
    params: ListAdminApplicationsParams = {}
  ): Promise<AdminApplicationsListResponse> {
    const qs = buildQueryString(params as Record<string, unknown>);
    return apiRequest<AdminApplicationsListResponse>(
      `/admin/applications${qs}`,
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  getApplicationDetail(
    applicationId: string
  ): Promise<AdminApplicationDetailResponse> {
    return apiRequest<AdminApplicationDetailResponse>(
      `/admin/applications/${applicationId}`,
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  overrideApplicationStatus(
    applicationId: string,
    payload: AdminApplicationOverrideRequest
  ): Promise<AdminApplicationDetailResponse> {
    return apiRequest<AdminApplicationDetailResponse>(
      `/admin/applications/${applicationId}/override`,
      {
        method: "POST",
        realm: "admin",
        body: payload,
      }
    );
  },
};