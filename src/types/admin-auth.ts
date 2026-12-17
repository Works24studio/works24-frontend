import type { TourStateMap } from "@/types/auth";

export type AdminPrimaryPortal = "ADMIN";

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminRefreshRequest {
  refresh_token: string;
}

export interface AdminLogoutRequest {
  refresh_token: string;
}

export interface AdminProfileSummary {
  id: string;
  email: string;
  account_status: string;
  primary_portal: AdminPrimaryPortal;
  next_route: string;
  roles: string[];
  permissions: string[];
  tours_enabled?: boolean;
  onboarding_tours?: TourStateMap;
  created_at: string;
}

export interface AdminTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  primary_portal: AdminPrimaryPortal;
  next_route: string;
  admin: AdminProfileSummary;
}

export interface AdminForgotPasswordRequest {
  email: string;
}

export interface AdminForgotPasswordVerifyOtpRequest {
  email: string;
  code: string;
}

export interface AdminResetPasswordVerifyResponse {
  reset_token: string;
  expires_in_seconds: number;
  message: string;
}

export interface AdminResetPasswordRequest {
  reset_token: string;
  new_password: string;
  confirm_password: string;
}

export interface AdminStatusMessageResponse {
  message: string;
}