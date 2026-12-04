export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_ON_USER"
  | "RESOLVED"
  | "CLOSED";

export type SupportTicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type SupportQueueView = "all" | "my_queue" | "unassigned" | "sla_breached";

export interface TicketAttachmentItem {
  filename: string;
  url: string;
}

/* --- Platform User Helpdesk DTOs (/api/v1/platform/support/*) --- */
export interface PlatformSupportOptionsResponse {
  categories: string[];
  priorities: SupportTicketPriority[];
  related_resource_types: string[];
}

export interface PlatformTicketSummary {
  id: string;
  ticket_code: string;
  category: string;
  priority: SupportTicketPriority;
  subject: string;
  status: SupportTicketStatus;
  requester_persona: string;
  company_name?: string | null;
  related_resource_type: string;
  related_resource_id?: string | null;
  assigned_specialist: string;
  sla_due_at?: string | null;
  resolved_at?: string | null;
  closed_at?: string | null;
  csat_rating?: number | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformTicketMessage {
  message_id: string;
  sender_type: "USER" | "SUPPORT_STAFF" | "SYSTEM";
  sender_label: string;
  body: string;
  attachments: TicketAttachmentItem[];
  created_at: string;
}

export interface PlatformTicketThread extends PlatformTicketSummary {
  messages: PlatformTicketMessage[];
}

/* --- Admin Support CRM DTOs (/api/v1/admin/support/*) --- */
export interface AdminTeamDashboardKpis {
  open_count: number;
  in_progress_count: number;
  waiting_on_user_count: number;
  unassigned_count: number;
  sla_breached_count: number;
  resolved_today_count: number;
  closed_total_count: number;
  average_csat: number | null;
}

export interface AdminAgentWorkloadItem {
  staff_user_id: string;
  email: string;
  account_status: string;
  roles: string[];
  active_tickets: number;
  resolved_tickets: number;
  sla_breached_tickets: number;
}

export interface AdminTeamDashboardResponse {
  kpis: AdminTeamDashboardKpis;
  team_workload: AdminAgentWorkloadItem[];
}

export interface AdminTicketSummary {
  id: string;
  ticket_code: string;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  category: string;
  subject: string;
  requester: {
    user_id: string;
    email: string | null;
    persona: string;
    company_id: string | null;
    company_name: string | null;
  };
  related_resource_type: string;
  related_resource_id: string | null;
  assignee: {
    user_id: string;
    email: string;
  } | null;
  first_response_at: string | null;
  sla_due_at: string | null;
  is_sla_breached: boolean;
  resolved_at: string | null;
  closed_at: string | null;
  csat_rating: number | null;
  csat_feedback: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminTicketMessage {
  message_id: string;
  sender_user_id: string | null;
  sender_type: "USER" | "SUPPORT_STAFF" | "SYSTEM";
  is_internal_note: boolean;
  body: string;
  attachments: TicketAttachmentItem[];
  created_at: string;
}

export interface AdminTicketDetail extends AdminTicketSummary {
  messages: AdminTicketMessage[];
}

/* --- Staff RBAC, Audit & Workers DTOs --- */
export type InternalStaffRoleName =
  | "SUPPORT_AGENT"
  | "SUPPORT_LEAD"
  | "SUPER_ADMIN";

export interface InternalStaffMember {
  user_id: string;
  email: string;
  account_status: string;
  is_verified: boolean;
  roles: InternalStaffRoleName[];
  created_at: string;
}

export interface SystemAuditLogItem {
  id: string;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  ip_address?: string | null;
  created_at: string;
}

export interface CeleryWorkerHealthResponse {
  active_workers: string[];
  queue_depths: Record<string, number>;
  beat_schedules: string[];
  degraded?: boolean;
  diagnostic?: string;
}