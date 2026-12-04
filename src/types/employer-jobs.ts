export type EmployerJobStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "PAUSED"
  | "CLOSED"
  | "EXPIRED";

export type EmployerWorkplaceType = "ONSITE" | "HYBRID" | "REMOTE";
export type EmployerEmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERNSHIP";
export type EmployerExperienceRange =
  | "FRESHER"
  | "0_1"
  | "1_3"
  | "3_5"
  | "5_10"
  | "10_PLUS";

export interface EmployerJobItem {
  id: string;
  job_title: string;
  slug: string;
  status: EmployerJobStatus;
  hiring_account_type: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  client_company_id?: string | null;
  client_name?: string | null;
  is_client_confidential: boolean;
  public_hiring_display: string;
  department: string;
  workforce_track: string;
  number_of_openings: number;
  employment_type: EmployerEmploymentType;
  workplace_type: EmployerWorkplaceType;
  job_location?: string | null;
  remote_location_restriction?: string | null;
  application_deadline?: string | null;
  job_description: string;
  experience_range: EmployerExperienceRange;
  target_skills: string[];
  educational_qualification?: string | null;
  max_notice_period?: string | null;
  required_languages: string[];
  industry_experience: string[];
  travel_required: boolean;
  salary_min_lpa?: number | null;
  salary_max_lpa?: number | null;
  working_days?: string | null;
  work_shift?: string | null;
  benefits_and_perks: string[];
  moderation_notes?: string | null;
  views_count: number;
  applications_count: number;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmployerJobPayload {
  job_title: string;
  department: string;
  workforce_track: string;
  number_of_openings: number;
  employment_type: EmployerEmploymentType;
  workplace_type: EmployerWorkplaceType;
  job_location?: string | null;
  remote_location_restriction?: string | null;
  application_deadline?: string | null;
  job_description: string;
  experience_range: EmployerExperienceRange;
  target_skills: string[];
  educational_qualification?: string | null;
  max_notice_period?: string | null;
  required_languages: string[];
  industry_experience: string[];
  travel_required: boolean;
  salary_min_lpa?: number | null;
  salary_max_lpa?: number | null;
  working_days?: string | null;
  work_shift?: string | null;
  benefits_and_perks: string[];
  client_company_id?: string | null;
  is_client_confidential: boolean;
}