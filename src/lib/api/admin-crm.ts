import { apiRequest } from "@/lib/api/client";
import type { AdminDashboardStats } from "@/types/admin-crm";

export const adminCrmApi = {
  getDashboardSummary: () =>
    apiRequest<AdminDashboardStats>("/admin/dashboard/summary", {
      method: "GET",
      realm: "admin",
    }),
};