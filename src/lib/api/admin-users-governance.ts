import { apiRequest } from "@/lib/api/client";
import type {
  AdminCandidateActionLogItem,
  AdminCandidateApplicationEntry,
  AdminCandidateDetailResponse,
  AdminCandidateListItem,
  AdminCvAnalysisDetailResponse,
  AdminCvAnalysisListItem,
  CrossRealmUserListItem,
  CvIntelligenceTelemetryResponse,
} from "@/types/admin-users-governance";

export const adminUsersGovernanceApi = {
  /* --- Candidate Governance (/admin/candidates/*) --- */
  listCandidates: (params?: {
    profile_status?: "DRAFT" | "ACTIVE";
    experience_mode?: "FRESHER" | "EXPERIENCED";
    account_status?: "ACTIVE" | "SUSPENDED";
    city?: string;
    min_completeness?: number;
    has_cv?: boolean;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.profile_status) qs.set("profile_status", params.profile_status);
    if (params?.experience_mode)
      qs.set("experience_mode", params.experience_mode);
    if (params?.account_status) qs.set("account_status", params.account_status);
    if (params?.city?.trim()) qs.set("city", params.city.trim());
    if (typeof params?.min_completeness === "number")
      qs.set("min_completeness", String(params.min_completeness));
    if (typeof params?.has_cv === "boolean")
      qs.set("has_cv", String(params.has_cv));
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: AdminCandidateListItem[];
    }>(`/admin/candidates?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  getCandidateDetail: (profileId: string) =>
    apiRequest<AdminCandidateDetailResponse>(`/admin/candidates/${profileId}`, {
      method: "GET",
      realm: "admin",
    }),

  getCandidateActions: (profileId: string) =>
    apiRequest<AdminCandidateActionLogItem[]>(
      `/admin/candidates/${profileId}/actions`,
      {
        method: "GET",
        realm: "admin",
      }
    ),

  moderateCandidateProfile: (
    profileId: string,
    payload: { profile_status: "ACTIVE" | "DRAFT"; reason?: string }
  ) =>
    apiRequest<AdminCandidateDetailResponse>(
      `/admin/candidates/${profileId}/status`,
      {
        method: "PATCH",
        body: payload,
        realm: "admin",
      }
    ),

  updateCandidateUserAccountStatus: (
    userId: string,
    payload: { account_status: "ACTIVE" | "SUSPENDED"; reason: string }
  ) =>
    apiRequest<{
      user_id: string;
      email: string;
      account_status: string;
    }>(`/admin/candidates/users/${userId}/status`, {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),

  /* --- Candidate ATS / Job Applications (via User 360° & ATS Governance) --- */
  getCandidateApplications: async (
    userId: string,
    profileId: string
  ): Promise<{
    total: number;
    items: AdminCandidateApplicationEntry[];
  }> => {
    try {
      const dossier = await apiRequest<{
        applications?: AdminCandidateApplicationEntry[];
        recent_applications?: AdminCandidateApplicationEntry[];
      }>(`/admin/users/${userId}`, {
        method: "GET",
        realm: "admin",
      });
      const list = dossier.applications ?? dossier.recent_applications ?? [];
      return { total: list.length, items: list };
    } catch {
      return apiRequest<{
        total: number;
        items: AdminCandidateApplicationEntry[];
      }>(`/admin/candidates/${profileId}/applications`, {
        method: "GET",
        realm: "admin",
      });
    }
  },

  /* --- CV Intelligence Governance (/admin/cv-intelligence/*) --- */
  getCvTelemetry: () =>
    apiRequest<CvIntelligenceTelemetryResponse>(
      "/admin/cv-intelligence/telemetry",
      {
        method: "GET",
        realm: "admin",
      }
    ),

  listCvAnalyses: (params?: {
    is_readable?: boolean;
    max_quality?: number;
    max_match?: number;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (typeof params?.is_readable === "boolean")
      qs.set("is_readable", String(params.is_readable));
    if (typeof params?.max_quality === "number")
      qs.set("max_quality", String(params.max_quality));
    if (typeof params?.max_match === "number")
      qs.set("max_match", String(params.max_match));
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 40));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: AdminCvAnalysisListItem[];
    }>(`/admin/cv-intelligence/analyses?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  getCvAnalysisDetail: (profileId: string) =>
    apiRequest<AdminCvAnalysisDetailResponse>(
      `/admin/cv-intelligence/profiles/${profileId}`,
      {
        method: "GET",
        realm: "admin",
      }
    ),

  forceReanalyzeCv: (profileId: string) =>
    apiRequest<AdminCvAnalysisDetailResponse>(
      `/admin/cv-intelligence/profiles/${profileId}/reanalyze`,
      {
        method: "POST",
        realm: "admin",
      }
    ),

  /* --- Cross-Realm Users & Account Actions (/admin/users/*) --- */
  listPlatformUsers: (params?: {
    account_status?: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";
    role?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.account_status) qs.set("account_status", params.account_status);
    if (params?.role) qs.set("role", params.role);
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: CrossRealmUserListItem[];
    }>(`/admin/users?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  updateUserAccountStatus: (
    userId: string,
    payload: { account_status: "ACTIVE" | "SUSPENDED"; reason: string }
  ) =>
    apiRequest<{
      user_id: string;
      email: string;
      account_status: string;
    }>(`/admin/users/${userId}/status`, {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),

  revokeUserSessions: (userId: string) =>
    apiRequest<{ message: string }>(`/admin/users/${userId}/revoke-sessions`, {
      method: "POST",
      realm: "admin",
    }),
};