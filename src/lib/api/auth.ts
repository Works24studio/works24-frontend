import { apiRequest } from "@/lib/api/client";
import type {
  AdminProfileSummary,
  AdminTokenResponse,
  OtpPurpose,
  PlatformPortal,
  PlatformTokenResponse,
  PlatformUserSummary,
  TourPreferencesUpdatePayload,
  TourStateMap,
  TourStateUpdatePayload,
} from "@/types/auth";

export interface SendOtpPayload {
  email: string;
  purpose: OtpPurpose;
  recipient_name?: string;
}

export interface VerifyOtpPayload {
  email: string;
  code: string;
  purpose: OtpPurpose;
}

export interface CandidateRegisterPayload {
  full_name: string;
  email: string;
  phone?: string | null;
  password: string;
}

export interface EmployerRegisterPayload {
  full_name: string;
  work_email: string;
  phone?: string | null;
  password: string;
  account_type: "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  organisation_name: string;
  is_authorized: boolean;
}

export interface CredentialsLoginPayload {
  email: string;
  password: string;
}

export interface RoleSwitchPayload {
  target_role: PlatformPortal;
  company_id?: string | null;
}

export interface ForgotPasswordVerifyOtpPayload {
  email: string;
  code: string;
}

export interface ResetPasswordPayload {
  reset_token: string;
  new_password: string;
  confirm_password: string;
}

export interface TourStateResponse {
  tours_enabled: boolean;
  onboarding_tours: TourStateMap;
}

export const platformAuthApi = {
  sendOtp: (payload: SendOtpPayload) =>
    apiRequest<{ message: string }>("/platform/auth/otp/send", {
      method: "POST",
      body: {
        email: payload.email,
        purpose: payload.purpose,
        recipient_name: payload.recipient_name ?? "there",
      },
      realm: "platform",
      skipAuth: true,
    }),

  verifyOtp: (payload: VerifyOtpPayload) =>
    apiRequest<{ verified: boolean; message: string }>(
      "/platform/auth/otp/verify",
      {
        method: "POST",
        body: payload,
        realm: "platform",
        skipAuth: true,
      }
    ),

  registerCandidate: (payload: CandidateRegisterPayload) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/register/candidate", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  registerEmployer: (payload: EmployerRegisterPayload) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/register/employer", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  login: (payload: CredentialsLoginPayload) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/login", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  switchRole: (payload: RoleSwitchPayload) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/switch-role", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  refresh: (refreshToken: string) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken },
      realm: "platform",
      skipAuth: true,
    }),

  me: () =>
    apiRequest<PlatformUserSummary>("/platform/auth/me", {
      method: "GET",
      realm: "platform",
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>("/platform/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken },
      realm: "platform",
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>("/platform/auth/forgot-password", {
      method: "POST",
      body: { email },
      realm: "platform",
      skipAuth: true,
    }),

  verifyForgotPasswordOtp: (payload: ForgotPasswordVerifyOtpPayload) =>
    apiRequest<{
      reset_token: string;
      expires_in_seconds: number;
      message: string;
    }>("/platform/auth/forgot-password/verify-otp", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  resetPassword: (payload: ResetPasswordPayload) =>
    apiRequest<{ message: string }>("/platform/auth/reset-password", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  updateTourState: (tourId: string, payload: TourStateUpdatePayload) =>
    apiRequest<TourStateResponse>(
      `/platform/auth/tours/${encodeURIComponent(tourId)}`,
      {
        method: "PATCH",
        body: payload,
        realm: "platform",
      }
    ),

  updateTourPreferences: (payload: TourPreferencesUpdatePayload) =>
    apiRequest<TourStateResponse>("/platform/auth/tours-preferences", {
      method: "PATCH",
      body: payload,
      realm: "platform",
    }),
};

export const adminAuthApi = {
  login: (payload: CredentialsLoginPayload) =>
    apiRequest<AdminTokenResponse>("/admin/auth/login", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  refresh: (refreshToken: string) =>
    apiRequest<AdminTokenResponse>("/admin/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken },
      realm: "admin",
      skipAuth: true,
    }),

  me: () =>
    apiRequest<AdminProfileSummary>("/admin/auth/me", {
      method: "GET",
      realm: "admin",
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>("/admin/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken },
      realm: "admin",
    }),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>("/admin/auth/forgot-password", {
      method: "POST",
      body: { email },
      realm: "admin",
      skipAuth: true,
    }),

  verifyForgotPasswordOtp: (payload: ForgotPasswordVerifyOtpPayload) =>
    apiRequest<{
      reset_token: string;
      expires_in_seconds: number;
      message: string;
    }>("/admin/auth/forgot-password/verify-otp", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  resetPassword: (payload: ResetPasswordPayload) =>
    apiRequest<{ message: string }>("/admin/auth/reset-password", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  updateTourState: (tourId: string, payload: TourStateUpdatePayload) =>
    apiRequest<TourStateResponse>(
      `/admin/auth/tours/${encodeURIComponent(tourId)}`,
      {
        method: "PATCH",
        body: payload,
        realm: "admin",
      }
    ),

  updateTourPreferences: (payload: TourPreferencesUpdatePayload) =>
    apiRequest<TourStateResponse>("/admin/auth/tours-preferences", {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),
};