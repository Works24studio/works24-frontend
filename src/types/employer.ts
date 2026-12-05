export type HiringAccountType = "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
export type HiringProfileStatus = "DRAFT" | "ACTIVE";
export type OrgVerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface HiringFormOptions {
  account_types: HiringAccountType[];
  company_size_options: string[];
  recruitment_service_options: string[];
  industry_options: string[];
  accepted_logo_formats: string[];
}

export interface HiringProfileResponse {
  id: string;
  account_type: HiringAccountType;
  profile_status: HiringProfileStatus;
  verification_status: OrgVerificationStatus;
  rejection_reason?: string | null;

  representative_name?: string | null;
  representative_job_title?: string | null;
  work_email?: string | null;
  work_email_verified: boolean;
  mobile_number?: string | null;
  alternate_contact_number?: string | null;

  organisation_name: string;
  city?: string | null;
  industries: string[];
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

  is_authorized: boolean;
  can_create_jobs?: boolean;
  next_cta_label: string;
  created_at: string;
  updated_at: string;
}

export interface AgencyClientItem {
  id: string;
  client_name: string;
  industry?: string | null;
  city?: string | null;
  website?: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface EmployerTeamMember {
  membership_id: string;
  user_id: string;
  email: string;
  job_title?: string | null;
  membership_status: "ACTIVE" | "INVITED" | "SUSPENDED";
  roles: string[];
}