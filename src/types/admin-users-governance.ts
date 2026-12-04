export type UsersSubScreenKey =
  | "candidates"
  | "cv-intelligence"
  | "all-users";

export interface AdminCandidateListItem {
  profile_id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  account_status: string;
  is_verified: boolean;
  profile_status: "DRAFT" | "ACTIVE" | string;
  experience_mode: "FRESHER" | "EXPERIENCED" | string;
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

export interface AdminCandidateDetailResponse {
  profile_id: string;
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: string;
  is_verified: boolean;
  profile_status: "DRAFT" | "ACTIVE" | string;
  experience_mode: string;
  current_employment_status?: string | null;
  full_name: string;
  current_city?: string | null;
  headline?: string | null;
  about_me?: string | null;
  date_of_birth?: string | null;
  total_experience_months: number;
  total_experience_label: string;
  completeness_score: number;
  missing_items: { key?: string; label?: string; weight?: number }[];
  cv_quality_score?: number | null;
  cv_match_score?: number | null;
  cv_filename?: string | null;
  cv_uploaded_at?: string | null;
  cv_signed_view_url?: string | null;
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
  experiences: {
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
  }[];
  projects: {
    id: string;
    project_name: string;
    organisation_name?: string | null;
    is_ongoing: boolean;
    description?: string | null;
    project_url?: string | null;
  }[];
  educations: {
    id: string;
    qualification: string;
    institution: string;
    field_of_study?: string | null;
    graduation_year?: number | null;
    is_currently_studying: boolean;
  }[];
  skills: {
    id: string;
    raw_name: string;
    canonical_name: string;
    is_pinned: boolean;
  }[];
  certifications: {
    id: string;
    certification_name: string;
    issuing_organisation?: string | null;
    issue_year?: number | null;
    credential_url?: string | null;
  }[];
  terms_accepted_at?: string | null;
  profile_updated_at: string;
  created_at: string;
}

export interface CvIntelligenceTelemetryResponse {
  total_analyzed_cvs: number;
  unreadable_cv_count: number;
  average_quality_score?: number | null;
  average_match_percentage?: number | null;
  total_sync_commits_logged: number;
}

export interface AdminCvAnalysisListItem {
  analysis_id: string;
  profile_id: string;
  user_id: string;
  full_name: string;
  email: string;
  experience_mode: string;
  cv_filename?: string | null;
  file_ext: string;
  cv_sha256: string;
  is_readable: boolean;
  quality_score?: number | null;
  match_percentage?: number | null;
  header_badge?: string | null;
  analyzed_at: string;
}

export interface AdminCvAnalysisDetailResponse extends AdminCvAnalysisListItem {
  cv_signed_view_url?: string | null;
  quality_report_json: Record<string, unknown>;
  sync_report_json: Record<string, unknown>;
  parsed_cv_json: Record<string, unknown>;
  raw_text_preview?: string | null;
}

export interface CrossRealmUserListItem {
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION" | string;
  is_verified: boolean;
  roles: string[];
  created_at: string;
}