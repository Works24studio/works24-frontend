export type WorkplaceType = "ONSITE" | "HYBRID" | "REMOTE";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
export type ExperienceRange = "FRESHER" | "0_1" | "1_3" | "3_5" | "5_10" | "10_PLUS";

export interface AiMatchMetadata {
  match_score: number;
  reasons: string[];
  matched_skills?: string[];
  missing_skills?: string[];
}

export interface PublicJobCard {
  id: string;
  slug: string;
  job_title: string;
  hiring_organisation_display: string;
  hiring_account_type: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  is_client_confidential: boolean;
  client_name_visible: boolean;
  company_logo_url?: string | null;
  company_verified: boolean;
  department: string;
  workforce_track: string;
  number_of_openings: number;
  employment_type: EmploymentType;
  workplace_type: WorkplaceType;
  job_location?: string | null;
  remote_location_restriction?: string | null;
  experience_range: ExperienceRange;
  target_skills: string[];
  educational_qualification?: string | null;
  max_notice_period?: string | null;
  salary_min_lpa?: number | null;
  salary_max_lpa?: number | null;
  working_days?: string | null;
  work_shift?: string | null;
  benefits_and_perks: string[];
  application_deadline?: string | null;
  is_accepting_applications: boolean;
  published_at?: string | null;
  is_saved?: boolean;
  has_applied?: boolean;
  ai_match?: AiMatchMetadata;
}

export interface SkillGapPayload {
  auth_required?: boolean;
  summary_copy?: string;
  matched_skills?: string[];
  missing_skills?: string[];
  match_ratio?: string;
}

export interface PublicJobDetail extends PublicJobCard {
  job_description: string;
  required_languages: string[];
  industry_experience: string[];
  travel_required: boolean;
  views_count: number;
  skill_gap: SkillGapPayload;
  guest_cta?: {
    login_to_apply: string;
    login_for_skill_gap: string;
  } | null;
}

export interface PublicJobSearchParams {
  q?: string;
  location?: string;
  state?: string;
  workplace_type?: string;
  experience_range?: string;
  department?: string;
  employment_type?: string;
  min_salary_lpa?: number;
  sort_by?: "relevance" | "latest" | "salary_high";
  limit?: number;
  offset?: number;
}

export interface PaginatedPublicJobsResponse {
  total: number;
  limit: number;
  offset: number;
  items: PublicJobCard[];
}