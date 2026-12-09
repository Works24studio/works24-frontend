export type ProfileStatus = "DRAFT" | "ACTIVE";
export type ExperienceMode = "FRESHER" | "EXPERIENCED";
export type EmploymentStatus =
  | "WORKING"
  | "NOT_CURRENTLY_WORKING"
  | "STUDYING"
  | "SELF_EMPLOYED";
export type WorkMode = "ON_SITE" | "HYBRID" | "REMOTE";
export type AvailabilityType = "IMMEDIATE" | "NOTICE_PERIOD" | "SPECIFIC_DATE";

export interface CompletenessMissingItem {
  section_key:
    | "basic_details"
    | "work_experience"
    | "projects_internships"
    | "education"
    | "skills"
    | "job_preferences"
    | "cv_upload"
    | "links_certifications";
  label: string;
  points: number;
}

export interface CandidateExperienceItem {
  id?: string;
  company_name: string;
  job_title: string;
  employment_type: string;
  start_month: number;
  start_year: number;
  end_month?: number | null;
  end_year?: number | null;
  is_current: boolean;
  description?: string | null;
  salary_label?: string;
  salary_amount?: number | null;
  salary_frequency?: "PER_MONTH" | "PER_YEAR" | null;
}

export interface CandidateProjectItem {
  id?: string;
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

export interface CandidateEducationItem {
  id?: string;
  qualification: string;
  institution: string;
  field_of_study?: string | null;
  graduation_year: number;
  graduation_year_label?: string;
  is_currently_studying: boolean;
}

export interface CandidateSkillItem {
  id?: string;
  raw_name?: string;
  canonical_name: string;
  name?: string;
  is_pinned: boolean;
}

export interface CandidateCertificationItem {
  id?: string;
  certification_name: string;
  issuing_organisation?: string | null;
  issue_year?: number | null;
  credential_url?: string | null;
}

export interface CandidateProfileSelf {
  id: string;
  user_id: string;
  profile_status: ProfileStatus;
  experience_mode: ExperienceMode;
  current_employment_status?: EmploymentStatus | null;
  full_name: string;
  email: string;
  phone?: string | null;
  is_contact_verified: boolean;
  photo_url?: string | null;
  current_city?: string | null;
  headline?: string | null;
  about_me?: string | null;
  date_of_birth?: string | null;
  date_of_birth_privacy: string;
  latest_job_title?: string | null;
  latest_employer?: string | null;
  total_experience_months: number;
  total_experience_label: string;
  completeness_score: number;
  missing_items: CompletenessMissingItem[];
  cv_quality_score?: number | null;
  cv_match_score?: number | null;
  cv: {
    has_cv: boolean;
    filename?: string | null;
    uploaded_at?: string | null;
  };
  linkedin_url?: string | null;
  portfolio_github_url?: string | null;
  preferred_job_roles: string[];
  preferred_industries: string[];
  preferred_employment_types: string[];
  work_mode?: WorkMode | null;
  preferred_work_locations: string[];
  expected_annual_ctc_min?: number | null;
  expected_annual_ctc_max?: number | null;
  availability_type?: AvailabilityType | null;
  notice_period_days?: number | null;
  available_from_date?: string | null;
  experiences: CandidateExperienceItem[];
  projects: CandidateProjectItem[];
  educations: CandidateEducationItem[];
  skills: CandidateSkillItem[];
  certifications: CandidateCertificationItem[];
  profile_updated_at: string;
}

export interface CandidateFormOptions {
  experience_modes: ExperienceMode[];
  current_employment_statuses: EmploymentStatus[];
  employment_types: string[];
  preferred_industries: string[];
  work_modes: WorkMode[];
  availability_types: AvailabilityType[];
  accepted_cv_formats: string[];
  accepted_photo_formats?: string[];
}

export interface CandidateEngagementSummary {
  profile_completeness_score: number;
  visibility_mode: "ACTIVE_LOOKING" | "OPEN_TO_OFFERS" | "HIDDEN";
  recruiter_activity: {
    profile_views_last_30_days: number;
    recent_views: Array<{
      company_name: string;
      source: string;
      viewed_at: string;
    }>;
  };
  discovery_stats: {
    saved_jobs_count: number;
    active_job_alerts_count: number;
    max_job_alerts_allowed: number;
  };
  applications_funnel: {
    total_applied: number;
    viewed_by_recruiter: number;
    shortlisted: number;
    interviews_scheduled: number;
    offers: number;
  };
}

export type {
  CvQualityScoreResponse,
  CvSyncComparisonResponse,
} from "@/types/cv-tools";