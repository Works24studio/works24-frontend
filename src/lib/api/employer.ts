import { apiRequest } from "@/lib/api/client";
import type {
  AgencyClientItem,
  EmployerTeamMember,
  HiringAccountType,
  HiringFormOptions,
  HiringProfileResponse,
} from "@/types/employer";

export const employerApi = {
  getFormOptions: () =>
    apiRequest<HiringFormOptions>("/platform/employer/form-options", {
      method: "GET",
      realm: "platform",
      skipAuth: true,
    }),

  getProfile: () =>
    apiRequest<HiringProfileResponse>("/platform/employer/profile", {
      method: "GET",
      realm: "platform",
      redirectGuestOn401: true,
    }),

  switchAccountType: (newAccountType: HiringAccountType) =>
    apiRequest<HiringProfileResponse>("/platform/employer/profile/switch-type", {
      method: "POST",
      body: { new_account_type: newAccountType },
      realm: "platform",
    }),

  saveDraft: (payload: Record<string, unknown>) =>
    apiRequest<{ message: string; profile: HiringProfileResponse }>(
      "/platform/employer/profile/draft",
      {
        method: "PUT",
        body: payload,
        realm: "platform",
      }
    ),

  submitProfile: (payload: Record<string, unknown>) =>
    apiRequest<HiringProfileResponse>("/platform/employer/profile", {
      method: "PUT",
      body: payload,
      realm: "platform",
    }),

  uploadLogo: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiRequest<{ logo_url: string; message: string }>(
      "/platform/employer/logo",
      {
        method: "POST",
        body: formData,
        realm: "platform",
      }
    );
  },

  removeLogo: () =>
    apiRequest<{ logo_url: null; message: string }>("/platform/employer/logo", {
      method: "DELETE",
      realm: "platform",
    }),

  // Agency Clients
  listClients: (q?: string) => {
    const qs = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
    return apiRequest<AgencyClientItem[]>(`/platform/employer/clients${qs}`, {
      method: "GET",
      realm: "platform",
    });
  },

  createClient: (payload: {
    client_name: string;
    industry?: string;
    city?: string;
    website?: string;
  }) =>
    apiRequest<AgencyClientItem>("/platform/employer/clients", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  // Team Management
  listTeam: () =>
    apiRequest<EmployerTeamMember[]>("/platform/employer/team", {
      method: "GET",
      realm: "platform",
    }),

  inviteTeamMember: (payload: {
    full_name: string;
    email: string;
    job_title: string;
    role_name: "EMPLOYER_ADMIN" | "RECRUITER";
  }) =>
    apiRequest<EmployerTeamMember>("/platform/employer/team/invite", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),
};