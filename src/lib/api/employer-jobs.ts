import { apiRequest } from "@/lib/api/client";
import type {
  EmployerJobItem,
  EmployerJobPayload,
  EmployerJobStatus,
} from "@/types/employer-jobs";

export interface JobPostingFormOptions {
  departments: string[];
  workforce_tracks: string[];
  employment_types: string[];
  workplace_types: string[];
  experience_ranges: string[];
  max_notice_periods: string[];
  working_days: string[];
  work_shifts: string[];
}

export interface AgencyClientCompanyOption {
  id: string;
  client_name: string;
  client_industry?: string | null;
  client_city?: string | null;
  client_website?: string | null;
}

export type EmployerJobLifecycleTarget = "PAUSED" | "PUBLISHED" | "CLOSED";

export const employerJobsApi = {
  getFormOptions: () =>
    apiRequest<JobPostingFormOptions>("/platform/employer/jobs/form-options", {
      method: "GET",
      realm: "platform",
      skipAuth: true,
    }),

  listClientCompanies: () =>
    apiRequest<{ items: AgencyClientCompanyOption[] }>(
      "/platform/employer/client-companies",
      { method: "GET", realm: "platform" }
    ),

  addClientCompany: (payload: {
    client_name: string;
    client_industry?: string;
    client_city?: string;
    client_website?: string;
  }) =>
    apiRequest<AgencyClientCompanyOption>("/platform/employer/client-companies", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  previewJob: (payload: EmployerJobPayload) =>
    apiRequest<{
      preview: {
        job_title: string;
        hiring_organisation_display: string;
        is_client_confidential: boolean;
        company_logo_url?: string | null;
        department: string;
        workforce_track: string;
        number_of_openings: number;
        employment_type: string;
        workplace_type: string;
        job_location?: string | null;
        remote_location_restriction?: string | null;
        experience_range: string;
        target_skills: string[];
        educational_qualification?: string | null;
        max_notice_period?: string | null;
        salary_min_lpa?: number | null;
        salary_max_lpa?: number | null;
        working_days?: string | null;
        work_shift?: string | null;
        benefits_and_perks: string[];
        application_deadline?: string | null;
        job_description: string;
      };
    }>("/platform/employer/jobs/preview", {
      method: "POST",
      body: payload,
      realm: "platform",
    }),

  listJobs: (status?: EmployerJobStatus | "ALL", limit = 50, offset = 0) => {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    if (status && status !== "ALL") {
      params.set("status", status);
    }
    return apiRequest<{
      total: number;
      limit: number;
      offset: number;
      items: EmployerJobItem[];
    }>(`/platform/employer/jobs?${params.toString()}`, {
      method: "GET",
      realm: "platform",
    });
  },

  createDraft: (payload: Partial<EmployerJobPayload>) =>
    apiRequest<{ message: string; job: EmployerJobItem }>(
      "/platform/employer/jobs/draft",
      { method: "POST", body: payload, realm: "platform" }
    ),

  updateDraft: (jobId: string, payload: Partial<EmployerJobPayload>) =>
    apiRequest<{ message: string; job: EmployerJobItem }>(
      `/platform/employer/jobs/${jobId}/draft`,
      { method: "PUT", body: payload, realm: "platform" }
    ),

  publishNewJob: (payload: EmployerJobPayload) =>
    apiRequest<{ message: string; job: EmployerJobItem }>(
      "/platform/employer/jobs/publish",
      { method: "POST", body: payload, realm: "platform" }
    ),

  publishExistingJob: (jobId: string, payload: EmployerJobPayload) =>
    apiRequest<{ message: string; job: EmployerJobItem }>(
      `/platform/employer/jobs/${jobId}/publish`,
      { method: "PUT", body: payload, realm: "platform" }
    ),

  updateLifecycleStatus: (
    jobId: string,
    newStatus: EmployerJobLifecycleTarget
  ) =>
    apiRequest<EmployerJobItem>(`/platform/employer/jobs/${jobId}/status`, {
      method: "PATCH",
      body: { status: newStatus },
      realm: "platform",
    }),
};