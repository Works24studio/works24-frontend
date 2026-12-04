export type PortalRealm = "platform" | "admin";

export type HiringAccountType = "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
export type VerificationStatus = "DRAFT" | "PENDING" | "APPROVED" | "VERIFIED" | "REJECTED";

export interface CompanyWorkspaceItem {
  company_id: string;
  company_name: string;
  account_type: HiringAccountType;
  verification_status: VerificationStatus;
  roles: string[];
  permissions: string[];
}

export interface PlatformUser {
  id: string;
  email: string;
  phone?: string | null;
  account_status: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";
  is_verified: boolean;
  candidate_profile_id?: string | null;
  full_name?: string | null;
  global_roles: string[];
  global_permissions: string[];
  companies: CompanyWorkspaceItem[];
  created_at: string;
}

export interface PlatformTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  user: PlatformUser;
}

export interface AdminUser {
  id: string;
  email: string;
  account_status: "ACTIVE" | "SUSPENDED";
  roles: string[];
  permissions: string[];
  created_at: string;
}

export interface AdminTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  admin: AdminUser;
}

export type OtpPurpose = "verify_email" | "reset_password";

export interface ApiErrorPayload {
  detail?: string | Array<{ loc: (string | number)[]; msg: string; type: string }>;
  code?: string;
  message?: string;
}