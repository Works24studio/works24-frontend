import { apiRequest } from "@/lib/api/client";

export interface AdminBusinessOverview {
  total_candidates: number;
  total_employers: number;
  total_consultancies: number;
  active_jobs: number;
  total_applications: number;
  successful_hiring: number;
  paid_subscribers: number;
  monthly_revenue_inr: number;
  resume_downloads: number;
  ai_matches: number;
  pending_approvals: number;
  active_users_today: number;
}

export const adminOverviewApi = {
  getBusinessOverview: () =>
    apiRequest<AdminBusinessOverview>("/admin/overview", {
      method: "GET",
      realm: "admin",
    }),
};