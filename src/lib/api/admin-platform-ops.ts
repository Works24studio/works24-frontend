import { apiRequest } from "@/lib/api/client";

export interface AiFeatureBreakdownItem {
  feature: string;
  total_runs: number;
  estimated_tokens: number;
  estimated_cost_inr: number;
  status: string;
}

export interface AiUsageSummaryResponse {
  total_candidate_profiles: number;
  resumes_uploaded_count: number;
  resumes_parsed_count: number;
  resumes_unreadable_count: number;
  total_ai_match_evaluations: number;
  strong_matches_count: number;
  moderate_matches_count: number;
  average_ai_match_score: number;
  average_cv_quality_score: number;
  estimated_total_tokens: number;
  estimated_total_cost_inr: number;
  feature_breakdown: AiFeatureBreakdownItem[];
}

export interface PlatformSettingsPayload {
  auto_approve_verified_employer_jobs: boolean;
  min_ai_match_badge_score: number;
  support_sla_hours: number;
  max_cv_upload_mb: number;
  candidate_registration_open: boolean;
  employer_registration_open: boolean;
  require_work_email_otp: boolean;
  maintenance_banner_message: string;
}

export const adminPlatformOpsApi = {
  getAiUsageSummary: () =>
    apiRequest<AiUsageSummaryResponse>("/admin/ai/usage-summary", {
      method: "GET",
      realm: "admin",
    }),

  getPlatformSettings: () =>
    apiRequest<PlatformSettingsPayload>("/admin/settings", {
      method: "GET",
      realm: "admin",
    }),

  updatePlatformSettings: (payload: PlatformSettingsPayload) =>
    apiRequest<PlatformSettingsPayload>("/admin/settings", {
      method: "PUT",
      realm: "admin",
      body: payload,
    }),
};