import { apiRequest } from "@/lib/api/client";
import type {
  AdminTeamDashboardResponse,
  AdminTicketDetail,
  AdminTicketSummary,
  CeleryWorkerHealthResponse,
  InternalStaffMember,
  InternalStaffRoleName,
  PlatformSupportOptionsResponse,
  PlatformTicketSummary,
  PlatformTicketThread,
  SupportQueueView,
  SupportTicketPriority,
  SupportTicketStatus,
  SystemAuditLogItem,
} from "@/types/admin-support-crm";

/* --- Platform User Support APIs (/platform/support/*) --- */
export const platformSupportApi = {
  getOptions: () =>
    apiRequest<PlatformSupportOptionsResponse>("/platform/support/options", {
      method: "GET",
      realm: "platform",
    }),

  createTicket: (payload: {
    category: string;
    subject: string;
    message: string;
    priority?: SupportTicketPriority;
    company_id?: string | null;
    related_resource_type?: string;
    related_resource_id?: string | null;
  }) =>
    apiRequest<{ message: string; ticket: PlatformTicketThread }>(
      "/platform/support/tickets",
      {
        method: "POST",
        body: payload,
        realm: "platform",
      }
    ),

  listMyTickets: (params?: { status?: SupportTicketStatus; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    qs.set("limit", String(params?.limit ?? 30));
    return apiRequest<{
      total: number;
      items: PlatformTicketSummary[];
    }>(`/platform/support/tickets?${qs.toString()}`, {
      method: "GET",
      realm: "platform",
    });
  },

  getTicketThread: (ticketCode: string) =>
    apiRequest<PlatformTicketThread>(
      `/platform/support/tickets/${encodeURIComponent(ticketCode)}`,
      {
        method: "GET",
        realm: "platform",
      }
    ),

  replyToTicket: (ticketCode: string, message: string) =>
    apiRequest<PlatformTicketThread>(
      `/platform/support/tickets/${encodeURIComponent(ticketCode)}/messages`,
      {
        method: "POST",
        body: { message },
        realm: "platform",
      }
    ),

  reopenTicket: (ticketCode: string) =>
    apiRequest<PlatformTicketThread>(
      `/platform/support/tickets/${encodeURIComponent(ticketCode)}/reopen`,
      {
        method: "POST",
        realm: "platform",
      }
    ),

  closeTicket: (
    ticketCode: string,
    payload?: { csat_rating?: number; csat_feedback?: string }
  ) =>
    apiRequest<PlatformTicketThread>(
      `/platform/support/tickets/${encodeURIComponent(ticketCode)}/close`,
      {
        method: "POST",
        body: payload ?? {},
        realm: "platform",
      }
    ),
};

/* --- Admin Support CRM & Governance APIs (/admin/*) --- */
export const adminSupportCrmApi = {
  getTeamDashboard: () =>
    apiRequest<AdminTeamDashboardResponse>("/admin/support/team-dashboard", {
      method: "GET",
      realm: "admin",
    }),

  listTickets: (params?: {
    queue_view?: SupportQueueView;
    status?: SupportTicketStatus;
    priority?: SupportTicketPriority;
    category?: string;
    assigned_to_user_id?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.queue_view) qs.set("queue_view", params.queue_view);
    if (params?.status) qs.set("status", params.status);
    if (params?.priority) qs.set("priority", params.priority);
    if (params?.category) qs.set("category", params.category);
    if (params?.assigned_to_user_id)
      qs.set("assigned_to_user_id", params.assigned_to_user_id);
    if (params?.q?.trim()) qs.set("q", params.q.trim());
    qs.set("limit", String(params?.limit ?? 40));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{
      total: number;
      items: AdminTicketSummary[];
    }>(`/admin/support/tickets?${qs.toString()}`, {
      method: "GET",
      realm: "admin",
    });
  },

  getTicketDetail: (ticketId: string) =>
    apiRequest<AdminTicketDetail>(`/admin/support/tickets/${ticketId}`, {
      method: "GET",
      realm: "admin",
    }),

  assignOrEscalateTicket: (
    ticketId: string,
    payload: {
      assigned_to_user_id?: string | null;
      priority?: SupportTicketPriority | null;
    }
  ) =>
    apiRequest<AdminTicketDetail>(`/admin/support/tickets/${ticketId}/assign`, {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),

  postStaffMessage: (
    ticketId: string,
    payload: {
      message: string;
      is_internal_note: boolean;
      mark_resolved?: boolean;
    }
  ) =>
    apiRequest<AdminTicketDetail>(
      `/admin/support/tickets/${ticketId}/messages`,
      {
        method: "POST",
        body: payload,
        realm: "admin",
      }
    ),

  updateTicketStatus: (
    ticketId: string,
    payload: { status: SupportTicketStatus; internal_reason?: string }
  ) =>
    apiRequest<AdminTicketDetail>(`/admin/support/tickets/${ticketId}/status`, {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),

  /* --- Staff RBAC --- */
  listStaff: () =>
    apiRequest<{ total: number; items: InternalStaffMember[] }>("/admin/staff", {
      method: "GET",
      realm: "admin",
    }),

  createStaff: (payload: {
    email: string;
    password: string;
    role_name: InternalStaffRoleName;
  }) =>
    apiRequest<{
      user_id: string;
      email: string;
      account_status: string;
      roles: InternalStaffRoleName[];
    }>("/admin/staff", {
      method: "POST",
      body: payload,
      realm: "admin",
    }),

  updateStaffRole: (staffUserId: string, role_name: InternalStaffRoleName) =>
    apiRequest<{
      user_id: string;
      email: string;
      roles: InternalStaffRoleName[];
    }>(`/admin/staff/${staffUserId}/roles`, {
      method: "PATCH",
      body: { role_name },
      realm: "admin",
    }),

  /* --- Audit Logs & Workers --- */
  listAuditLogs: (params?: {
    action?: string;
    resource_type?: string;
    actor_user_id?: string;
    limit?: number;
    offset?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.action?.trim()) qs.set("action", params.action.trim());
    if (params?.resource_type) qs.set("resource_type", params.resource_type);
    if (params?.actor_user_id) qs.set("actor_user_id", params.actor_user_id);
    qs.set("limit", String(params?.limit ?? 60));
    qs.set("offset", String(params?.offset ?? 0));

    return apiRequest<{ total: number; items: SystemAuditLogItem[] }>(
      `/admin/audit-logs?${qs.toString()}`,
      {
        method: "GET",
        realm: "admin",
      }
    );
  },

  getWorkerHealth: async (): Promise<CeleryWorkerHealthResponse> => {
    try {
      return await apiRequest<CeleryWorkerHealthResponse>(
        "/admin/system/workers",
        {
          method: "GET",
          realm: "admin",
        }
      );
    } catch {
      return {
        active_workers: [],
        queue_depths: {
          default: -1,
          notifications: -1,
          matching: -1,
          cv_parsing: -1,
        },
        beat_schedules: [
          "auto-expire-past-deadline-jobs-daily",
          "escalate-sla-breached-tickets-every-15m",
          "send-daily-candidate-ai-digests",
          "purge-expired-refresh-tokens-weekly",
        ],
        degraded: true,
        diagnostic:
          "Worker remote-control ping unavailable under redis==5.2.1 + celery[redis]==5.4.0 (worker_enable_remote_control=False). Manual task triggers remain active.",
      };
    }
  },

  triggerWorkerTask: (
    taskAlias:
      | "auto_expire_jobs"
      | "escalate_sla_tickets"
      | "send_ai_digests"
      | "purge_tokens"
  ) =>
    apiRequest<{ task_alias: string; celery_task_id: string; status: string }>(
      `/admin/system/workers/trigger/${taskAlias}`,
      {
        method: "POST",
        realm: "admin",
      }
    ),
};