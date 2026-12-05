export type ApplicationStageStatus =
  | "APPLIED"
  | "VIEWED"
  | "SHORTLISTED"
  | "INTERVIEW_SCHEDULED"
  | "OFFERED"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export interface AdminApplicationTelemetryResponse {
  total_applications: number;
  applied_count: number;
  viewed_count: number;
  shortlisted_count: number;
  interview_scheduled_count: number;
  offered_count: number;
  hired_count: number;
  rejected_count: number;
  withdrawn_count: number;
  average_ai_match_score: number | null;
}

export interface AdminApplicationListItem {
  application_id: string;
  status: ApplicationStageStatus | string;
  ai_match_score: number;
  job_id: string;
  job_title: string;
  company_id: string;
  company_name: string;
  hiring_account_type?: string | null;
  client_company_name?: string | null;
  is_client_confidential: boolean;
  candidate_profile_id: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone?: string | null;
  applied_at: string;
  updated_at: string;
}

export interface AdminApplicationsListResponse {
  total: number;
  limit: number;
  offset: number;
  items: AdminApplicationListItem[];
}

export interface AdminApplicationTimelineEvent {
  event_id: string;
  from_status: string | null;
  to_status: string;
  actor_user_id: string | null;
  note: string | null;
  email_dispatched: boolean;
  timestamp: string;
}

export interface AdminApplicationDetailResponse
  extends AdminApplicationListItem {
  ai_match_summary: string | null;
  skill_gap_snapshot: {
    matched_skills?: string[];
    missing_skills?: string[];
    [key: string]: unknown;
  };
  cover_note: string | null;
  expected_ctc_lpa: number | null;
  notice_period_days: number | null;
  cv_filename_snapshot: string | null;
  cv_signed_download_url: string | null;
  viewed_at: string | null;
  shortlisted_at: string | null;
  interview_scheduled_at: string | null;
  interview_details: {
    scheduled_for?: string;
    mode?: string;
    meeting_link_or_address?: string;
    interviewer_name?: string;
    [key: string]: unknown;
  } | null;
  rejection_reason: string | null;
  recruiter_internal_notes: string | null;
  timeline: AdminApplicationTimelineEvent[];
}

export interface AdminApplicationOverrideRequest {
  action: "FORCE_REJECT" | "REOPEN_TO_APPLIED";
  reason: string;
}