export type AtsApplicationStatus =
  | "APPLIED"
  | "VIEWED"
  | "SHORTLISTED"
  | "INTERVIEW_SCHEDULED"
  | "OFFERED"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN";

export interface AtsInterviewDetails {
  scheduled_for: string;
  mode: "VIDEO" | "IN_PERSON" | "ONSITE" | "PHONE";
  meeting_link_or_address: string;
  interviewer_name?: string | null;
  notes?: string | null;
}

export interface AtsCandidateSummary {
  profile_id?: string;
  full_name: string;
  photo_url?: string | null;
  headline?: string | null;
  current_city?: string | null;
  experience_mode?: "FRESHER" | "EXPERIENCED" | string;
  current_employment_status?: string | null;
  total_experience_months: number;
  total_experience_label: string;
  latest_role?: string | null;
  notice_period_days?: number | null;
  expected_ctc_lpa?: number | null;
  work_mode?: string | null;
  preferred_job_roles?: string[];
  preferred_work_locations?: string[];
  skills: string[];
  cv_filename?: string | null;
  cv_signed_download_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  email: string;
  phone?: string | null;
  about_me?: string | null;
  experiences?: Array<{
    company_name: string;
    job_title: string;
    employment_type: string;
    start_month: number;
    start_year: number;
    end_month?: number | null;
    end_year?: number | null;
    is_current: boolean;
    description?: string | null;
  }>;
  educations?: Array<{
    qualification: string;
    institution: string;
    field_of_study?: string | null;
    graduation_year: number;
    is_currently_studying?: boolean;
  }>;
  projects?: Array<{
    project_name: string;
    organisation_name?: string | null;
    start_month?: number | null;
    start_year?: number | null;
    end_month?: number | null;
    end_year?: number | null;
    is_ongoing: boolean;
    description?: string | null;
    project_url?: string | null;
  }>;
  certifications?: Array<{
    certification_name: string;
    issuing_organisation?: string | null;
    issue_year?: number | null;
    credential_url?: string | null;
  }>;
}

export interface AtsApplicantItem {
  application_id: string;
  job_id: string;
  job_title?: string;
  department?: string | null;
  job_location?: string | null;
  status: AtsApplicationStatus;
  ai_match_score?: number | null;
  ai_match_summary?: string | null;
  cover_note?: string | null;
  skill_gap?: {
    auth_required?: boolean;
    matched_count?: number;
    total_required_count?: number;
    matched_skills?: string[];
    missing_skills?: string[];
    summary_copy?: string;
  } | null;
  applied_at: string;
  viewed_at?: string | null;
  shortlisted_at?: string | null;
  interview_scheduled_at?: string | null;
  interview_details?: AtsInterviewDetails | null;
  recruiter_internal_notes?: string | null;
  candidate: AtsCandidateSummary;
  timeline?: Array<{
    from_status?: string | null;
    to_status: AtsApplicationStatus;
    note?: string | null;
    timestamp: string;
  }>;
}

export interface RankedJobApplicantsResponse {
  job_id: string;
  job_title: string;
  total: number;
  limit: number;
  offset: number;
  items: AtsApplicantItem[];
}

export interface CompanyTalentPoolResponse {
  total: number;
  limit: number;
  offset: number;
  stage_counts: Record<AtsApplicationStatus, number>;
  items: AtsApplicantItem[];
}

export interface AtsStageTransitionPayload {
  new_status:
    | "VIEWED"
    | "SHORTLISTED"
    | "INTERVIEW_SCHEDULED"
    | "OFFERED"
    | "HIRED"
    | "REJECTED";
  interview_details?: AtsInterviewDetails | null;
  candidate_visible_note?: string | null;
  rejection_reason?: string | null;
  recruiter_internal_notes?: string | null;
}