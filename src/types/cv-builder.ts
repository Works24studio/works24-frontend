import type { CvQualityScoreResponse } from "@/types/cv-tools";

export interface CvHeader {
  full_name?: string | null;
  headline?: string | null;
  location?: string | null;
  phone?: string | null;
  email?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
}

export interface CvExperienceItem {
  job_title?: string | null;
  company?: string | null;
  location?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  is_current: boolean;
  bullets: string[];
}

export interface CvEducationItem {
  degree?: string | null;
  institution?: string | null;
  field_of_study?: string | null;
  graduation_year?: string | null;
  grade?: string | null;
  location?: string | null;
}

export interface CvProjectItem {
  name?: string | null;
  role_or_tech?: string | null;
  date_range?: string | null;
  url?: string | null;
  bullets: string[];
}

export interface CvCertificationItem {
  name?: string | null;
  issuer?: string | null;
  year?: string | null;
  credential_url?: string | null;
}

export interface CvCustomSection {
  title?: string | null;
  items: string[];
}

export interface CvBuilderDocument {
  header: CvHeader;
  summary?: string | null;
  experiences: CvExperienceItem[];
  educations: CvEducationItem[];
  skills: string[];
  projects: CvProjectItem[];
  certifications: CvCertificationItem[];
  custom_sections: CvCustomSection[];
}

export interface CvDocumentSummary {
  id: string;
  title: string;
  source_type: "MANUAL" | "PROFILE" | "IMPORTED_CV" | string;
  template_key: string;
  last_quality_score_100?: number | null;
  is_private: boolean;
  last_exported_at?: string | null;
  updated_at: string;
}

export interface CvPersonProfileItem {
  id: string;
  profile_scope: "SELF" | "OTHER_PERSON";
  display_name: string;
  permission_confirmed: boolean;
  is_unlocked: boolean;
  unlocked_at?: string | null;
  documents: CvDocumentSummary[];
}

export interface CvWorkspaceResponse {
  coin_balance: number;
  profiles: CvPersonProfileItem[];
}

export interface CreateOtherPersonProfileResponse {
  id: string;
  profile_scope: "OTHER_PERSON";
  display_name: string;
  is_unlocked: boolean;
}

export interface CreateCvDocumentResponse {
  id: string;
  person_profile_id: string;
  title: string;
  template_key: string;
  document: CvBuilderDocument;
}

export interface CvCompareResponse {
  existing_score_100: number | null;
  new_score_100: number;
  score_delta: number | null;
  skills_added: string[];
  skills_removed: string[];
  new_report: CvQualityScoreResponse;
}

export interface CvExportPdfResult {
  filename: string;
  coinBalance: number | null;
  coinCharged: boolean;
}

export const EMPTY_CV_DOCUMENT: CvBuilderDocument = {
  header: {
    full_name: "",
    headline: "",
    location: "",
    phone: "",
    email: "",
    linkedin_url: "",
    portfolio_url: "",
  },
  summary: "",
  experiences: [],
  educations: [],
  skills: [],
  projects: [],
  certifications: [],
  custom_sections: [],
};