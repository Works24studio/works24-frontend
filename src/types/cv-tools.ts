export type PulseCheckStatus = "PASS" | "WARNING" | "CRITICAL";

export interface QualityDimensionScore {
  score: number;
  max: number;
  status?: string | null;
}

export interface CvQualityBreakdown {
  completeness: QualityDimensionScore;
  clarity_and_structure: QualityDimensionScore;
  examples_and_achievements: QualityDimensionScore;
  consistent_dates_and_details: QualityDimensionScore;
}

export interface PulseCheckItem {
  check_id: string;
  label: string;
  score: number;
  max_score: number;
  status: PulseCheckStatus;
  finding: string;
  recommendation?: string | null;
}

export interface PulsePillarItem {
  pillar_id: string;
  title: string;
  score: number;
  max_score: number;
  percentage: number;
  checks: PulseCheckItem[];
}

export interface BulletRewriteItem {
  item_number?: number;
  original_bullet: string;
  mistake_identified?: string;
  improved_bullet: string;
  reason: string;
}

export interface CvQualityScoreResponse {
  has_cv: boolean;
  cv_filename?: string | null;
  cv_sha256?: string | null;
  cached_hit?: boolean;
  quality_score: number | null;
  overall_score_100: number;
  display_score?: string | null;
  max_score: number;
  ats_parse_rate: number;
  detected_persona: string;
  peer_benchmark?: string | null;
  tailored_for_job_title?: string | null;
  is_readable: boolean;
  headline_feedback: string;
  raw_text_preview?: string | null;
  breakdown?: CvQualityBreakdown | null;
  pillars: PulsePillarItem[];
  bullet_rewrites: BulletRewriteItem[];
  improvement_tips: string[];
  strengths: string[];
  analyzed_at?: string | null;
}

export type SyncDiffStatus =
  | "MATCHED"
  | "CONFLICT"
  | "NEW_IN_CV"
  | "MISSING_IN_CV"
  | "NEEDS_REVIEW";

export interface MaskedFieldDiff {
  status: SyncDiffStatus;
  profile_value_masked?: string | null;
  cv_value_masked?: string | null;
  cv_raw_value?: string | null;
  earned: number;
  weight: number;
}

export interface NameFieldDiff {
  status: SyncDiffStatus;
  profile_value?: string | null;
  cv_value?: string | null;
  note?: string;
  earned: number;
  weight: number;
}

export interface ExperienceRecordSnapshot {
  id?: string;
  company_name: string;
  job_title: string;
  start_month?: number | null;
  start_year: number;
  end_month?: number | null;
  end_year?: number | null;
  is_current?: boolean;
}

export interface ExperienceSyncCard {
  status: SyncDiffStatus;
  profile_experience_id?: string | null;
  profile_value?: ExperienceRecordSnapshot | null;
  cv_value?: ExperienceRecordSnapshot | null;
  note?: string;
  date_notes?: string[];
  earned?: number;
  assessed?: number;
}

export interface EducationRecordSnapshot {
  id?: string;
  qualification: string;
  institution?: string | null;
  graduation_year: number;
}

export interface EducationSyncCard {
  status: SyncDiffStatus;
  profile_education_id?: string | null;
  profile_value?: EducationRecordSnapshot | null;
  cv_value?: EducationRecordSnapshot | null;
  earned?: number;
  assessed?: number;
}

export interface SkillsSyncDiff {
  status: SyncDiffStatus;
  shared_skills: string[];
  new_in_cv: string[];
  missing_in_cv: string[];
  earned: number;
  assessed: number;
}

export interface CvSyncReport {
  is_readable: boolean;
  header_badge: string;
  match_percentage: number | null;
  earned_points: number;
  assessed_weight: number;
  total_applicable_weight: number;
  is_partial_comparison?: boolean;
  popup_summary: {
    heading: string;
    match_line: string;
    difference_line: string;
  };
  fields: {
    full_name?: NameFieldDiff;
    email?: MaskedFieldDiff;
    phone?: MaskedFieldDiff;
  };
  experiences: ExperienceSyncCard[];
  educations: EducationSyncCard[];
  skills: SkillsSyncDiff | Record<string, never>;
}

export interface CvSyncComparisonResponse {
  cv_filename?: string | null;
  quality_summary: {
    quality_score: number | null;
    overall_score_100: number;
    display_score?: string | null;
    headline_feedback: string;
  };
  sync_report: CvSyncReport;
}

export interface ExperienceDecisionPayload {
  action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
  profile_experience_id?: string | null;
  cv_index?: number | null;
}

export interface EducationDecisionPayload {
  action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
  profile_education_id?: string | null;
  cv_index?: number | null;
}

export interface CvSyncApplyPayload {
  accept_all_cv_updates?: boolean;
  use_cv_full_name?: boolean;
  add_skills?: string[];
  experience_decisions?: ExperienceDecisionPayload[];
  education_decisions?: EducationDecisionPayload[];
}

export interface CvSyncApplyResponse {
  message: string;
  completeness_score: number;
  total_experience_months: number;
  cv_quality_score: number | null;
  cv_match_score: number | null;
  sync_report: CvSyncReport;
}