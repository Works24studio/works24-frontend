export type CandidateProfileStatus = "DRAFT" | "ACTIVE";
export type CandidateExperienceMode = "FRESHER" | "EXPERIENCED";
export type UserAccountStatus = "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";

export interface AdminCandidateActionLogItem {
  id: string;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  ip_address?: string | null;
  created_at: string;
}

export interface AdminCandidateCvSnapshot {
  has_cv: boolean;
  cv_filename?: string | null;
  cv_uploaded_at?: string | null;
  cv_signed_view_url?: string | null;
  file_ext?: string | null;
  cv_sha256?: string | null;
  is_readable?: boolean | null;
  cv_quality_score?: number | null;
  cv_match_score?: number | null;
  sync_badge?: string | null;
  analyzed_at?: string | null;
}

export interface AdminCandidateListItem {
  profile_id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  account_status: UserAccountStatus | string;
  is_verified: boolean;
  profile_status: CandidateProfileStatus;
  experience_mode: CandidateExperienceMode;
  current_city?: string | null;
  total_experience_months: number;
  total_experience_label: string;
  completeness_score: number;
  has_cv: boolean;
  cv_quality_score?: number | null;
  cv_match_score?: number | null;
  profile_updated_at: string;
  created_at: string;
}

export interface AdminCandidateExperienceItem {
  id: string;
  company_name: string;
  job_title: string;
  employment_type?: string | null;
  start_month?: number | null;
  start_year?: number | null;
  end_month?: number | null;
  end_year?: number | null;
  is_current: boolean;
  description?: string | null;
  salary_amount?: number | null;
  salary_frequency?: string | null;
}

export interface AdminCandidateProjectItem {
  id: string;
  project_name: string;
  organisation_name?: string | null;
  start_month?: number | null;
  start_year?: number | null;
  end_month?: number | null;
  end_year?: number | null;
  is_ongoing: boolean;
  description?: string | null;
  project_url?: string | null;
}

export interface AdminCandidateEducationItem {
  id: string;
  qualification: string;
  institution: string;
  field_of_study?: string | null;
  graduation_year?: number | null;
  is_currently_studying?: boolean;
}

export interface AdminCandidateSkillItem {
  id: string;
  raw_name: string;
  canonical_name: string;
  is_pinned: boolean;
}

export interface AdminCandidateCertificationItem {
  id: string;
  certification_name: string;
  issuing_organisation?: string | null;
  issue_year?: number | null;
  credential_url?: string | null;
}

export interface AdminCandidateDetailResponse {
  profile_id: string;
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: UserAccountStatus | string;
  is_verified: boolean;

  profile_status: CandidateProfileStatus;
  experience_mode: CandidateExperienceMode;
  current_employment_status?: string | null;

  full_name: string;
  current_city?: string | null;
  headline?: string | null;
  about_me?: string | null;
  date_of_birth?: string | null;

  latest_job_title?: string | null;
  latest_employer?: string | null;
  total_experience_months: number;
  total_experience_label: string;
  completeness_score: number;
  missing_items: Array<{
    key?: string;
    label?: string;
    section?: string;
    points?: number;
  }>;

  cv_quality_score?: number | null;
  cv_match_score?: number | null;
  cv_filename?: string | null;
  cv_uploaded_at?: string | null;
  cv_signed_view_url?: string | null;
  cv_analysis: AdminCandidateCvSnapshot;

  linkedin_url?: string | null;
  portfolio_github_url?: string | null;

  preferred_job_roles: string[];
  preferred_industries: string[];
  preferred_employment_types: string[];
  work_mode?: string | null;
  preferred_work_locations: string[];
  expected_annual_ctc_min?: number | null;
  expected_annual_ctc_max?: number | null;
  availability_type?: string | null;
  notice_period_days?: number | null;
  available_from_date?: string | null;

  experiences: AdminCandidateExperienceItem[];
  projects: AdminCandidateProjectItem[];
  educations: AdminCandidateEducationItem[];
  skills: AdminCandidateSkillItem[];
  certifications: AdminCandidateCertificationItem[];

  recent_admin_actions: AdminCandidateActionLogItem[];

  terms_accepted_at?: string | null;
  profile_updated_at: string;
  created_at: string;
}

export interface AdminCandidateApplicationEntry {
  application_id: string;
  job_id: string;
  job_title: string;
  hiring_organisation_display: string;
  status: string;
  ai_match_score?: number | null;
  ai_match_summary?: string | null;
  applied_at: string;
  updated_at: string;
}

export interface CvIntelligenceTelemetryResponse {
  total_profiles: number;
  with_cv_count: number;
  unreadable_cv_count: number;
  avg_quality_score?: number | null;
  avg_match_score?: number | null;
}

export interface AdminCvAnalysisListItem {
  profile_id: string;
  full_name: string;
  email: string;
  cv_filename?: string | null;
  is_readable?: boolean | null;
  cv_quality_score?: number | null;
  cv_match_score?: number | null;
  sync_badge?: string | null;
  analyzed_at?: string | null;
}

export interface AdminCvAnalysisDetailResponse extends AdminCvAnalysisListItem {
  cv_sha256?: string | null;
  cv_signed_view_url?: string | null;
  raw_text_preview?: string | null;
  sync_report_json?: Record<string, unknown> | null;
}

export interface CrossRealmUserListItem {
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: UserAccountStatus | string;
  is_verified: boolean;
  roles: string[];
  created_at: string;
}