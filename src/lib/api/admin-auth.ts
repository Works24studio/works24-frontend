import { apiRequest } from "@/lib/api/client";

export interface AdminProfileSummary {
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
  token_type: string;
  expires_in: number;
  admin: AdminProfileSummary;
}

export const adminAuthApi = {
  login: (payload: { email: string; password: string }) =>
    apiRequest<AdminTokenResponse>("/admin/auth/login", {
      method: "POST",
      body: payload,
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

  verifyResetOtp: (payload: { email: string; code: string }) =>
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

  resetPassword: (payload: {
    reset_token: string;
    new_password: string;
    confirm_password: string;
  }) =>
    apiRequest<{ message: string }>("/admin/auth/reset-password", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),
};