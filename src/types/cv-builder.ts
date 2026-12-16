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

export interface CvBuilderStateResponse {
  draft: CvBuilderDocument;
  pdf_generations_used: number;
  max_free_generations: number;
  remaining_generations: number;
  is_limit_reached: boolean;
  last_generated_at?: string | null;
}

export interface CvBuilderDraftSaveResponse {
  message: string;
  updated_at: string;
}

export interface CvPdfDownloadResult {
  filename: string;
  used: number | null;
  limit: number | null;
  remaining: number | null;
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