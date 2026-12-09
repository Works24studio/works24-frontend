export type PublicWorkplaceType = "ONSITE" | "HYBRID" | "REMOTE";
export type PublicEmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERNSHIP";
export type PublicExperienceRange =
  | "FRESHER"
  | "0_1"
  | "1_3"
  | "3_5"
  | "5_10"
  | "10_PLUS";

export interface PublicJobSearchParams {
  q?: string;
  location?: string;
  workplace_type?: PublicWorkplaceType;
  experience_range?: PublicExperienceRange;
  department?: string;
  employment_type?: PublicEmploymentType;
  min_salary_lpa?: number;
  limit?: number;
  offset?: number;
}

export interface PublicJobCard {
  id: string;
  slug: string;
  job_title: string;
  hiring_organisation_display: string;
  hiring_account_type: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  is_client_confidential: boolean;
  client_name_visible: boolean;
  company_logo_url: string | null;
  company_verified: boolean;
  department: string;
  workforce_track: string;
  number_of_openings: number;
  employment_type: PublicEmploymentType;
  workplace_type: PublicWorkplaceType;
  job_location: string | null;
  remote_location_restriction: string | null;
  experience_range: PublicExperienceRange;
  target_skills: string[];
  educational_qualification: string | null;
  max_notice_period: string | null;
  salary_min_lpa: number | null;
  salary_max_lpa: number | null;
  working_days: string | null;
  work_shift: string | null;
  benefits_and_perks: string[];
  application_deadline: string | null;
  is_accepting_applications: boolean;
  published_at: string | null;
  is_saved?: boolean;
  has_applied?: boolean;
}

export interface PublicJobSearchResponse {
  total: number;
  limit: number;
  offset: number;
  items: PublicJobCard[];
}

export interface PublicSkillGapInfo {
  auth_required: boolean;
  matched_skills?: string[];
  missing_skills?: string[];
  summary_copy: string;
}

export interface PublicGuestCtaInfo {
  login_to_apply: string;
  login_for_skill_gap: string;
}

export interface PublicJobDetail extends PublicJobCard {
  job_description: string;
  required_languages: string[];
  industry_experience: string[];
  travel_required: boolean;
  views_count: number;
  skill_gap: PublicSkillGapInfo;
  guest_cta: PublicGuestCtaInfo | null;
}

export interface AiMatchedJobCard extends PublicJobCard {
  ai_match?: {
    match_score: number;
    matched_skills?: string[];
    missing_skills?: string[];
    rationale?: string;
  };
}