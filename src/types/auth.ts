export type PortalRealm = "platform" | "admin";

export type PlatformPortal = "CANDIDATE" | "EMPLOYER";
export type PlatformGlobalRole = "CANDIDATE";
export type CompanyRole = "EMPLOYER_ADMIN" | "RECRUITER" | string;
export type AdminRole = "SUPER_ADMIN" | "SUPPORT_LEAD" | "SUPPORT_AGENT" | string;
export type HiringAccountType = "DIRECT_EMPLOYER" | "RECRUITER" | "RECRUITMENT_AGENCY";

export type VerificationStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "VERIFIED"
  | "REJECTED";

export type TourStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";

export interface TourStateEntry {
  status: TourStatus;
  last_step?: number;
  updated_at?: string;
}

export type TourStateMap = Record<string, TourStateEntry>;

export interface TourStateUpdatePayload {
  status: TourStatus;
  last_step: number;
}

export interface TourPreferencesUpdatePayload {
  tours_enabled: boolean;
}

export interface CompanyWorkspaceItem {
  company_id: string;
  company_name: string;
  account_type: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  verification_status: VerificationStatus;
  roles: CompanyRole[];
  permissions: string[];
}

export interface PlatformUserSummary {
  id: string;
  email: string;
  phone?: string | null;
  account_status: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION" | string;
  is_verified: boolean;
  is_first_visit?: boolean;
  candidate_profile_id?: string | null;
  full_name?: string | null;
  primary_portal: PlatformPortal;
  active_company_id?: string | null;
  next_route: string;
  can_switch_to_candidate: boolean;
  can_switch_to_employer: boolean;
  has_employer_registration: boolean;
  is_company_recruiter: boolean;
  global_roles: PlatformGlobalRole[] | string[];
  global_permissions: string[];
  companies: CompanyWorkspaceItem[];
  tours_enabled?: boolean;
  onboarding_tours?: TourStateMap;
  created_at: string;
}

export type PlatformUser = PlatformUserSummary;

export interface PlatformTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  primary_portal?: PlatformPortal;
  active_company_id?: string | null;
  next_route?: string;
  user: PlatformUserSummary;
}

export interface AdminProfileSummary {
  id: string;
  email: string;
  account_status: "ACTIVE" | "SUSPENDED" | string;
  primary_portal?: "ADMIN";
  next_route?: string;
  roles: AdminRole[];
  permissions: string[];
  tours_enabled?: boolean;
  onboarding_tours?: TourStateMap;
  created_at: string;
}

export type AdminUser = AdminProfileSummary;

export interface AdminTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  primary_portal?: "ADMIN";
  next_route?: string;
  admin: AdminProfileSummary;
}

export type OtpPurpose = "verify_email" | "employer_work_email" | "reset_password";

export interface ValidationErrorItem {
  loc: (string | number)[];
  msg: string;
  type: string;
}

export interface ApiErrorPayload {
  detail?: string | ValidationErrorItem[];
  code?: string;
  message?: string;
  errors?: ValidationErrorItem[];
  redirect_to?: string;
  action?: string;
  onboarding_url?: string;
}