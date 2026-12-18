import type { HiringProfileResponse } from "@/types/employer";

export interface ProgressTone {
  stroke: string;
  barClass: string;
  badgeClass: string;
  pillClass: string;
  dotClass: string;
  textClass: string;
  label: string;
  hint: string;
}

export function clampProgress(percentage?: number | null): number {
  if (typeof percentage !== "number" || Number.isNaN(percentage)) return 0;
  return Math.max(0, Math.min(100, Math.round(percentage)));
}

export function getProgressTone(percentage?: number | null): ProgressTone {
  const clamped = clampProgress(percentage);

  if (clamped >= 100) {
    return {
      stroke: "#16A34A",
      barClass: "bg-emerald-600",
      badgeClass: "bg-emerald-600 text-white",
      pillClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
      dotClass: "bg-emerald-600",
      textClass: "text-emerald-700",
      label: "Profile Complete & Strong",
      hint: "Your profile is 100% complete and ranks strongly in recruiter searches.",
    };
  }

  if (clamped >= 70) {
    return {
      stroke: "#C69749",
      barClass: "bg-[#C69749]",
      badgeClass: "bg-[#041E42] text-[#C69749]",
      pillClass: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
      dotClass: "bg-[#C69749]",
      textClass: "text-[#9A6F26]",
      label: "Strong Progress — Almost Complete",
      hint: "Finish the remaining details to reach 100% and maximize visibility.",
    };
  }

  if (clamped >= 40) {
    return {
      stroke: "#F59E0B",
      barClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      pillClass: "border-amber-200 bg-amber-50 text-amber-800",
      dotClass: "bg-amber-500",
      textClass: "text-amber-700",
      label: "In Progress",
      hint: "Add your remaining sections to unlock stronger job matches and recruiter views.",
    };
  }

  if (clamped > 0) {
    return {
      stroke: "#EF4444",
      barClass: "bg-red-500",
      badgeClass: "bg-red-50 text-red-700 ring-1 ring-red-200",
      pillClass: "border-red-200 bg-red-50 text-red-700",
      dotClass: "bg-red-500",
      textClass: "text-red-700",
      label: "Starter Profile",
      hint: "Complete your core details, skills, and resume to get discovered.",
    };
  }

  return {
    stroke: "#CBD5E1",
    barClass: "bg-slate-300",
    badgeClass: "bg-slate-100 text-slate-600",
    pillClass: "border-slate-200 bg-slate-100 text-slate-600",
    dotClass: "bg-slate-400",
    textClass: "text-slate-500",
    label: "Just Getting Started",
    hint: "Fill in your profile details to build your Works24 presence.",
  };
}

export function computeEmployerCompletionPct(
  profile?: Partial<HiringProfileResponse> | null
): number {
  if (!profile) return 0;

  let score = 0;

  // Required core fields (70 pts)
  if (profile.representative_name?.trim()) score += 8;
  if (profile.representative_job_title?.trim()) score += 7;
  if (profile.work_email?.trim()) score += 10;
  if (profile.mobile_number?.trim()) score += 8;
  if (profile.organisation_name?.trim()) score += 10;
  if (profile.city?.trim()) score += 7;
  if (profile.industries && profile.industries.length > 0) score += 7;

  if (profile.account_type === "RECRUITMENT_AGENCY") {
    if (
      profile.recruitment_services &&
      profile.recruitment_services.length > 0
    ) {
      score += 8;
    }
  } else {
    if (profile.company_size?.trim()) score += 8;
  }

  if (profile.is_authorized) score += 5;

  // Optional enrichment fields (30 pts)
  if (profile.logo_url?.trim()) score += 10;
  if (profile.about?.trim()) score += 8;
  if (profile.website?.trim()) score += 6;
  if (profile.linkedin_url?.trim()) score += 6;

  return clampProgress(score);
}