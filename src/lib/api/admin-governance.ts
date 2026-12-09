import { apiRequest } from "@/lib/api/client";
import type {
  AdminAgencyClientItem,
  AdminAuditLogItem,
  AdminCompanyDetailResponse,
  AdminCompanyListItem,
  AdminJobDetailResponse,
  AdminJobListItem,
  AdminJobModerationDecision,
  AdminJobTelemetryResponse,
  AdminResdexUserItem,
  AdminUserDossier,
  AdminUserPermanentDeleteResponse,
  AdminUserStatusMutationResponse,
  JobAtsPipelineSnapshot,
} from "@/types/admin-governance";

export const adminGovernanceApi = {
  // ── Employer & Agency Governance (/admin/employers*) ────────────────────────
  listEmployers: (params?: {
    verification_status?: "PENDING" | "VERIFIED" | "REJECTED";
    account_type?: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
    profile_status?: "DRAFT" | "ACTIVE";
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.verification_status)
      qs.set("verification_status", params.verification_status);
    if (params?.account_type) qs.set("account_type", params.account_type);
    if (params?.profile_status) qs.set("profile_status", params.profile_status);
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: AdminCompanyListItem[];
    }>(`/admin/employers?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  getEmployerDetail: (companyId: string) =>
    apiRequest<AdminCompanyDetailResponse>(`/admin/employers/${companyId}`, {
      method: "GET",
      realm: "admin",
    }),

  verifyEmployer: (
    companyId: string,
    payload: {
      status: "VERIFIED" | "REJECTED" | "PENDING";
      rejection_reason?: string | null;
    }
  ) =>
    apiRequest<AdminCompanyDetailResponse>(
      `/admin/employers/${companyId}/verify`,
      {
        method: "PATCH",
        body: payload,
        realm: "admin",
      }
    ),

  verifyAgencyClient: (clientId: string, isVerified: boolean) =>
    apiRequest<AdminAgencyClientItem>(
      `/admin/employers/agency-clients/${clientId}/verify`,
      {
        method: "PATCH",
        body: { is_verified: isVerified },
        realm: "admin",
      }
    ),

  // ── Job Moderation & ATS Pipeline Snapshot (/admin/jobs*) ──────────────────
  getJobTelemetry: () =>
    apiRequest<AdminJobTelemetryResponse>("/admin/jobs/telemetry", {
      method: "GET",
      realm: "admin",
    }),

  listJobs: (params?: {
    status?: string;
    hiring_account_type?: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
    company_id?: string;
    include_ats?: boolean;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "ALL")
      qs.set("status", params.status);
    if (params?.hiring_account_type)
      qs.set("hiring_account_type", params.hiring_account_type);
    if (params?.company_id) qs.set("company_id", params.company_id);
    if (params?.include_ats) qs.set("include_ats", "true");
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: AdminJobListItem[];
    }>(`/admin/jobs?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  getJobAtsSummary: (jobId: string) =>
    apiRequest<JobAtsPipelineSnapshot>(`/admin/jobs/${jobId}/ats-summary`, {
      method: "GET",
      realm: "admin",
    }),

  getJobDetail: (jobId: string) =>
    apiRequest<AdminJobDetailResponse>(`/admin/jobs/${jobId}`, {
      method: "GET",
      realm: "admin",
    }),

  moderateJob: (
    jobId: string,
    payload: {
      decision: AdminJobModerationDecision;
      moderation_notes?: string | null;
    }
  ) =>
    apiRequest<AdminJobDetailResponse>(`/admin/jobs/${jobId}/moderate`, {
      method: "POST",
      body: payload,
      realm: "admin",
    }),

  // ── User Governance, Suspension Revoke & Permanent Deletion (/admin/users*) ─
  listUsersForResdex: (params?: {
    role?: string;
    account_status?: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.account_status) qs.set("account_status", params.account_status);
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 40));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: AdminResdexUserItem[];
    }>(`/admin/users?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  getUserDossier: (userId: string) =>
    apiRequest<AdminUserDossier>(`/admin/users/${userId}`, {
      method: "GET",
      realm: "admin",
    }),

  updateUserAccountStatus: (
    userId: string,
    payload: { account_status: "ACTIVE" | "SUSPENDED"; reason: string }
  ) =>
    apiRequest<AdminUserStatusMutationResponse>(
      `/admin/users/${userId}/status`,
      {
        method: "PATCH",
        body: payload,
        realm: "admin",
      }
    ),

  revokeUserSuspension: (userId: string, reason: string) =>
    apiRequest<AdminUserStatusMutationResponse>(
      `/admin/users/${userId}/revoke-suspension`,
      {
        method: "POST",
        body: { reason },
        realm: "admin",
      }
    ),

  permanentlyDeleteUser: (
    userId: string,
    payload: { confirm_email: string; reason: string }
  ) =>
    apiRequest<AdminUserPermanentDeleteResponse>(`/admin/users/${userId}`, {
      method: "DELETE",
      body: payload,
      realm: "admin",
    }),

  revokeUserSessions: (userId: string) =>
    apiRequest<{ message: string }>(`/admin/users/${userId}/revoke-sessions`, {
      method: "POST",
      realm: "admin",
    }),

  listAuditLogs: (params?: {
    resource_type?: string;
    action?: string;
    actor_user_id?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.resource_type) qs.set("resource_type", params.resource_type);
    if (params?.action) qs.set("action", params.action);
    if (params?.actor_user_id) qs.set("actor_user_id", params.actor_user_id);
    qs.set("limit", String(params?.limit ?? 50));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: AdminAuditLogItem[];
    }>(`/admin/audit-logs?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },
};