import { apiRequest } from "@/lib/api/client";
import type {
  AdminForgotPasswordRequest,
  AdminForgotPasswordVerifyOtpRequest,
  AdminLoginRequest,
  AdminLogoutRequest,
  AdminProfileSummary,
  AdminRefreshRequest,
  AdminResetPasswordRequest,
  AdminResetPasswordVerifyResponse,
  AdminStatusMessageResponse,
  AdminTokenResponse,
} from "@/types/admin-auth";
import type {
  TourPreferencesUpdatePayload,
  TourStateMap,
  TourStateUpdatePayload,
} from "@/types/auth";

export interface AdminTourStateResponse {
  tours_enabled: boolean;
  onboarding_tours: TourStateMap;
}

export const adminAuthApi = {
  login: (payload: AdminLoginRequest) =>
    apiRequest<AdminTokenResponse>("/admin/auth/login", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  refresh: (refreshToken: string) =>
    apiRequest<AdminTokenResponse>("/admin/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken } satisfies AdminRefreshRequest,
      realm: "admin",
      skipAuth: true,
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>("/admin/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken } satisfies AdminLogoutRequest,
      realm: "admin",
    }),

  getMe: () =>
    apiRequest<AdminProfileSummary>("/admin/auth/me", {
      method: "GET",
      realm: "admin",
      redirectGuestOn401: true,
    }),

  forgotPassword: (payload: AdminForgotPasswordRequest) =>
    apiRequest<AdminStatusMessageResponse>("/admin/auth/forgot-password", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  verifyForgotPasswordOtp: (payload: AdminForgotPasswordVerifyOtpRequest) =>
    apiRequest<AdminResetPasswordVerifyResponse>(
      "/admin/auth/forgot-password/verify-otp",
      {
        method: "POST",
        body: payload,
        realm: "admin",
        skipAuth: true,
      }
    ),

  resetPassword: (payload: AdminResetPasswordRequest) =>
    apiRequest<AdminStatusMessageResponse>("/admin/auth/reset-password", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  updateTourState: (tourId: string, payload: TourStateUpdatePayload) =>
    apiRequest<AdminTourStateResponse>(
      `/admin/auth/tours/${encodeURIComponent(tourId)}`,
      {
        method: "PATCH",
        body: payload,
        realm: "admin",
      }
    ),

  updateTourPreferences: (payload: TourPreferencesUpdatePayload) =>
    apiRequest<AdminTourStateResponse>("/admin/auth/tours-preferences", {
      method: "PATCH",
      body: payload,
      realm: "admin",
    }),
};