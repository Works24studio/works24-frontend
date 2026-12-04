export type AdminQueueKey =
  | "dashboard"
  | "verifications"
  | "jobs"
  | "support"
  | "users"
  | "staff"
  | "audit-logs";

export interface AdminNavItem {
  key: AdminQueueKey;
  href: string;
  label: string;
  shortLabel: string;
  requiredPermission?: string;
}

export interface AdminDashboardStats {
  pending_company_verifications: number;
  pending_job_reviews: number;
  open_support_tickets: number;
  sla_breached_tickets: number;
  active_users_count: number;
}