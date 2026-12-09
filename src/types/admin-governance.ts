export type GovernanceSubScreenKey =
  | "organizations"
  | "company-jobs"
  | "job-moderation"
  | "resdex"
  | "analytics";

export type VerificationStatusFilter =
  | "ALL"
  | "PENDING"
  | "VERIFIED"
  | "REJECTED";

export type AdminJobStatusFilter =
  | "ALL"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "DRAFT"
  | "REJECTED"
  | "PAUSED"
  | "CLOSED"
  | "SUSPENDED";

export type AdminJobModerationDecision =
  | "APPROVE_AND_ACTIVATE"
  | "REJECT"
  | "SUSPEND"
  | "CLOSE"
  | "REOPEN_REVIEW";

export interface AdminCompanyListItem {
  id: string;
  name: string;
  account_type: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY" | string;
  profile_status: "DRAFT" | "ACTIVE" | string;
  verification_status: "PENDING" | "VERIFIED" | "REJECTED" | string;
  city?: string | null;
  industries: string[];
  representative_name?: string | null;
  work_email?: string | null;
  work_email_verified: boolean;
  is_authorized: boolean;
  created_at: string;
}

export interface AdminCompanyMemberItem {
  membership_id: string;
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: string;
  job_title?: string | null;
  membership_status: string;
  roles: string[];
}

export interface AdminAgencyClientItem {
  id: string;
  client_name: string;
  industry?: string | null;
  city?: string | null;
  website?: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface AdminCompanyDetailResponse extends AdminCompanyListItem {
  rejection_reason?: string | null;
  representative_job_title?: string | null;
  mobile_number?: string | null;
  alternate_contact_number?: string | null;
  company_size?: string | null;
  recruitment_services: string[];
  website?: string | null;
  logo_url?: string | null;
  linkedin_url?: string | null;
  about?: string | null;
  usual_roles: string[];
  hiring_locations: string[];
  planned_hires?: number | null;
  recruiter_team_size?: string | null;
  terms_accepted_at?: string | null;
  updated_at: string;
  members: AdminCompanyMemberItem[];
  agency_clients: AdminAgencyClientItem[];
}

export interface JobAtsPipelineSnapshot {
  total_applications: number;
  applied_count: number;
  viewed_count: number;
  shortlisted_count: number;
  interview_scheduled_count: number;
  offered_count: number;
  hired_count: number;
  rejected_count: number;
  withdrawn_count: number;
  average_ai_match_score?: number | null;
}

export interface AdminJobTelemetryResponse {
  pending_review_count: number;
  published_live_count: number;
  draft_count: number;
  rejected_count: number;
  paused_or_closed_count: number;
  suspended_count: number;
}

export interface AdminJobListItem {
  job_id: string;
  slug: string;
  job_title: string;
  status: string;
  hiring_account_type: string;
  company_id: string;
  company_name: string;
  company_verification_status: string;
  client_company_name?: string | null;
  is_client_confidential: boolean;
  department?: string | null;
  workplace_type?: string | null;
  job_location?: string | null;
  experience_range?: string | null;
  salary_min_lpa?: number | null;
  salary_max_lpa?: number | null;
  application_deadline?: string | null;
  views_count: number;
  applications_count: number;
  ats_summary?: JobAtsPipelineSnapshot | null;
  created_at: string;
  updated_at: string;
}

export interface AdminJobDetailResponse extends AdminJobListItem {
  workforce_track?: string | null;
  number_of_openings: number;
  employment_type?: string | null;
  remote_location_restriction?: string | null;
  job_description?: string | null;
  target_skills: string[];
  educational_qualification?: string | null;
  max_notice_period?: string | null;
  required_languages: string[];
  industry_experience: string[];
  travel_required: boolean;
  working_days?: string | null;
  work_shift?: string | null;
  benefits_and_perks: string[];
  moderation_notes?: string | null;
  reviewed_by_admin_id?: string | null;
  reviewed_at?: string | null;
  published_at?: string | null;
  posted_by_email?: string | null;
  ats_pipeline: JobAtsPipelineSnapshot;
}

export interface AdminAuditLogItem {
  id: string;
  actor_user_id?: string | null;
  actor_email?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  created_at: string;
}

export interface AdminResdexUserItem {
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: string;
  is_verified: boolean;
  roles: string[];
  created_at: string;
}

export interface AdminUserDossier {
  user: {
    user_id: string;
    email: string;
    phone?: string | null;
    account_status: string;
    is_verified: boolean;
    created_at: string;
    role_assignments: { role: string; company_id: string | null }[];
  };
  candidate_context: {
    profile_id: string;
    full_name: string;
    experience_mode: string;
    current_city?: string | null;
    completeness_score: number;
    cv_quality_score?: number | null;
    cv_match_score?: number | null;
    total_applications: number;
  } | null;
  company_workspaces: {
    company_id: string;
    company_name: string;
    account_type: string;
    verification_status: string;
    membership_status: string;
  }[];
  support_tickets: {
    ticket_id: string;
    ticket_code: string;
    category: string;
    priority: string;
    status: string;
    subject: string;
    created_at: string;
  }[];
}

export interface AdminUserStatusMutationResponse {
  user_id: string;
  email: string;
  account_status: string;
  reason?: string;
  message?: string;
}

export interface AdminUserPermanentDeleteResponse {
  deleted_user_id: string;
  deleted_email: string;
  message: string;
}