import { apiRequest } from "@/lib/api/client";
import type {
  AdminTokenResponse,
  AdminUser,
  HiringAccountType,
  OtpPurpose,
  PlatformTokenResponse,
  PlatformUser,
} from "@/types/auth";

export const platformAuthApi = {
  login: (payload: { email: string; password: string }) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/login", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  registerCandidate: (payload: {
    full_name: string;
    email: string;
    phone?: string;
    password: string;
  }) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/register/candidate", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  registerEmployer: (payload: {
    full_name: string;
    work_email: string;
    phone?: string;
    password: string;
    account_type: HiringAccountType;
    organisation_name: string;
    is_authorized: boolean;
  }) =>
    apiRequest<PlatformTokenResponse>("/platform/auth/register/employer", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  sendOtp: (payload: {
    email: string;
    purpose: OtpPurpose;
    recipient_name?: string;
  }) =>
    apiRequest<{ message: string }>("/platform/auth/otp/send", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  verifyOtp: (payload: { email: string; code: string; purpose: OtpPurpose }) =>
    apiRequest<{ verified: boolean; message: string }>(
      "/platform/auth/otp/verify",
      {
        method: "POST",
        body: payload,
        realm: "platform",
        skipAuth: true,
      }
    ),

  forgotPassword: (payload: { email: string }) =>
    apiRequest<{ message: string }>("/platform/auth/forgot-password", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  verifyForgotPasswordOtp: (payload: { email: string; code: string }) =>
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

  resetPassword: (payload: {
    reset_token: string;
    new_password: string;
    confirm_password: string;
  }) =>
    apiRequest<{ message: string }>("/platform/auth/reset-password", {
      method: "POST",
      body: payload,
      realm: "platform",
      skipAuth: true,
    }),

  me: () =>
    apiRequest<PlatformUser>("/platform/auth/me", {
      method: "GET",
      realm: "platform",
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>("/platform/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken },
      realm: "platform",
    }),
};

export const adminAuthApi = {
  login: (payload: { email: string; password: string }) =>
    apiRequest<AdminTokenResponse>("/admin/auth/login", {
      method: "POST",
      body: payload,
      realm: "admin",
      skipAuth: true,
    }),

  me: () =>
    apiRequest<AdminUser>("/admin/auth/me", {
      method: "GET",
      realm: "admin",
    }),

  logout: (refreshToken: string) =>
    apiRequest<void>("/admin/auth/logout", {
      method: "POST",
      body: { refresh_token: refreshToken },
      realm: "admin",
    }),
};