"use client";

import Image from "next/image";
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { PublicJobCard } from "@/types/jobs";

const EXP_LABELS: Record<string, string> = {
  FRESHER: "Fresher (0 Yrs)",
  "0_1": "0 – 1 Yrs",
  "1_3": "1 – 3 Yrs",
  "3_5": "3 – 5 Yrs",
  "5_10": "5 – 10 Yrs",
  "10_PLUS": "10+ Yrs",
};

const WORKPLACE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  HYBRID: "Hybrid",
  REMOTE: "Remote",
};

const EMPLOYMENT_LABELS: Record<string, string> = {
  FULL_TIME: "Full-Time",
  PART_TIME: "Part-Time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
};

interface JobCardProps {
  job: PublicJobCard;
  onSelectJob: (jobId: string) => void;
  onToggleSave?: (job: PublicJobCard) => void;
  isSaving?: boolean;
}

export function JobCard({
  job,
  onSelectJob,
  onToggleSave,
  isSaving = false,
}: JobCardProps) {
  const formatSalary = () => {
    if (job.salary_min_lpa != null && job.salary_max_lpa != null) {
      return `₹${job.salary_min_lpa} – ${job.salary_max_lpa} LPA`;
    }
    if (job.salary_min_lpa != null) return `From ₹${job.salary_min_lpa} LPA`;
    if (job.salary_max_lpa != null) return `Up to ₹${job.salary_max_lpa} LPA`;
    return "Not Disclosed";
  };

  const formatRelativeTime = (isoDate?: string | null) => {
    if (!isoDate) return "Recently posted";
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "Posted today";
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 30) return `${diffDays} days ago`;
    return new Date(isoDate).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };

  const orgInitials = job.hiring_organisation_display
    .replace(/^Hiring through\s+/i, "")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article
      onClick={() => onSelectJob(job.id)}
      className="group relative cursor-pointer rounded-2xl border border-slate-200/95 bg-white p-5 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#041E42]/45 hover:shadow-md sm:p-6"
    >
      {/* Top Row: Org Avatar + Title + Save CTA */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          {/* Company Logo / Monogram */}
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F6F7F9] text-xs font-extrabold text-[#041E42]">
            {job.company_logo_url ? (
              <Image
                src={job.company_logo_url}
                alt={job.hiring_organisation_display}
                width={48}
                height={48}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{orgInitials}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-extrabold tracking-tight text-[#041E42] transition group-hover:text-[#0A2E5C] sm:text-lg">
                {job.job_title}
              </h2>

              {job.ai_match && (
                <span className="inline-flex items-center rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-0.5 text-xs font-extrabold text-[#041E42]">
                  {job.ai_match.match_score}% Profile Fit
                </span>
              )}

              {job.has_applied && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Applied
                </span>
              )}
            </div>

            {/* Hiring Organisation & Badges */}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{job.hiring_organisation_display}</span>
              </span>

              {job.company_verified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Verified
                </span>
              )}

              {job.is_client_confidential && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  <ShieldCheck className="h-3 w-3 text-[#C69749]" />
                  Confidential Client
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Save / Bookmark Button (stops propagation so card click doesn't double-fire) */}
        {onToggleSave && (
          <button
            type="button"
            disabled={isSaving}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(job);
            }}
            aria-label={job.is_saved ? "Remove saved job" : "Save job"}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              job.is_saved
                ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42]"
                : "border-slate-200 bg-white text-slate-600 hover:border-[#041E42] hover:text-[#041E42]"
            }`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                job.is_saved ? "fill-[#C69749] text-[#C69749]" : ""
              }`}
            />
            <span className="hidden sm:inline">{job.is_saved ? "Saved" : "Save"}</span>
          </button>
        )}
      </div>

      {/* Primary Metadata Row: Experience | CTC | Location & Mode | Openings */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5 text-slate-400" />
          {EXP_LABELS[job.experience_range] ?? job.experience_range}
        </span>

        <span className="inline-flex items-center gap-1.5 font-semibold text-[#041E42]">
          <IndianRupee className="h-3.5 w-3.5 text-[#C69749]" />
          {formatSalary()}
        </span>

        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          {job.job_location || "Pan India"} ({WORKPLACE_LABELS[job.workplace_type] ?? job.workplace_type})
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-slate-400" />
          {job.number_of_openings} {job.number_of_openings === 1 ? "Opening" : "Openings"}
        </span>

        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
          {EMPLOYMENT_LABELS[job.employment_type] ?? job.employment_type}
        </span>

        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
          {job.department}
        </span>
      </div>

      {/* Plain-English Match Explanation (when present) */}
      {job.ai_match?.reasons && job.ai_match.reasons.length > 0 && (
        <div className="mt-3.5 rounded-xl border border-[#E8D5B5]/80 bg-[#FBF7F0]/75 px-3.5 py-2 text-xs font-semibold text-[#041E42]">
          {job.ai_match.reasons.join(" • ")}
        </div>
      )}

      {/* Key Skills Tags */}
      {job.target_skills.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {job.target_skills.slice(0, 6).map((skill) => (
            <span
              key={skill}
              className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 text-[11px] font-semibold text-slate-700"
            >
              {skill}
            </span>
          ))}
          {job.target_skills.length > 6 && (
            <span className="text-[11px] font-semibold text-slate-400">
              +{job.target_skills.length - 6} more
            </span>
          )}
        </div>
      )}

      {/* Footer: Posted / Deadline + Solid View & Apply CTA */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-500">
          <span>{formatRelativeTime(job.published_at)}</span>
          {job.application_deadline && (
            <span className="inline-flex items-center gap-1 font-medium text-slate-600">
              <Clock className="h-3.5 w-3.5 text-[#C69749]" />
              Apply by{" "}
              {new Date(job.application_deadline).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectJob(job.id);
          }}
          className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-[#0A2E5C]"
        >
          View &amp; Apply
        </button>
      </div>
    </article>
  );
}