"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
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
  FREELANCE: "Freelance",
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
  const isSaved = Boolean(job.is_saved);
  const isApplied = Boolean(job.has_applied);

  const prevSavedRef = useRef(isSaved);
  const [justSavedBurst, setJustSavedBurst] = useState(false);

  useEffect(() => {
    if (!prevSavedRef.current && isSaved) {
      setJustSavedBurst(true);
    }
    prevSavedRef.current = isSaved;
  }, [isSaved]);

  useEffect(() => {
    if (!justSavedBurst) return;
    const timer = setTimeout(() => setJustSavedBurst(false), 550);
    return () => clearTimeout(timer);
  }, [justSavedBurst]);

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
    if (diffDays === 1) return "1d ago";
    if (diffDays < 30) return `${diffDays}d ago`;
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
      className="group relative flex h-full cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:shadow-[0_10px_24px_-8px_rgba(4,30,66,0.14)] sm:p-5"
    >
      {/* Top Body */}
      <div>
        {/* Row 1: Logo + Title + Company + Animated Bookmark Trigger */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#F6F7F9] text-xs font-semibold text-[#041E42]">
              {job.company_logo_url ? (
                <Image
                  src={job.company_logo_url}
                  alt={job.hiring_organisation_display}
                  width={44}
                  height={44}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{orgInitials}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                title={job.job_title}
                className="truncate text-base font-semibold tracking-tight text-[#041E42] transition-colors group-hover:text-[#9A6F26]"
              >
                {job.job_title}
              </h3>

              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span
                  title={job.hiring_organisation_display}
                  className="truncate font-medium"
                >
                  {job.hiring_organisation_display}
                </span>
              </div>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              aria-disabled={isSaving}
              onClick={(e) => {
                e.stopPropagation();
                if (isSaving) return;
                if (!isSaved) setJustSavedBurst(true);
                onToggleSave(job);
              }}
              aria-label={isSaved ? "Remove from saved jobs" : "Save job"}
              aria-pressed={isSaved}
              title={isSaved ? "Saved — click to remove" : "Save job"}
              className={`group/save relative inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90 ${
                isSaved
                  ? "scale-105 border-[#C69749] bg-[#041E42] text-[#C69749] shadow-[0_4px_12px_-2px_rgba(4,30,66,0.3)]"
                  : "border-slate-200 bg-white text-slate-500 hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
              }`}
            >
              {justSavedBurst && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-ping rounded-xl border-2 border-[#C69749] opacity-60"
                />
              )}

              {isSaved ? (
                <BookmarkCheck className="h-4.5 w-4.5 fill-[#C69749] text-[#C69749] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]" />
              ) : (
                <Bookmark className="h-4.5 w-4.5 transition-transform duration-200 group-hover/save:scale-110" />
              )}
            </button>
          )}
        </div>

        {/* Row 2: Status, Trust & Direct Saved Link Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {job.ai_match && (
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              {Math.round(job.ai_match.match_score)}% Job Match
            </span>
          )}

          {job.company_verified && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
              <BadgeCheck className="h-3 w-3 text-emerald-600" />
              Verified
            </span>
          )}

          {isSaved && (
            <Link
              href="/candidate/saved-jobs"
              onClick={(e) => e.stopPropagation()}
              title="Open Saved Jobs"
              className="inline-flex items-center gap-1 rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6F26] transition-colors hover:border-[#C69749] hover:bg-[#F5EBD8]"
            >
              <span>Saved</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          )}

          {job.is_client_confidential && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              <ShieldCheck className="h-3 w-3 text-[#B28336]" />
              Confidential Client
            </span>
          )}
        </div>

        {/* Row 3: Balanced 2x2 Key Metrics Box */}
        <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border border-slate-200/75 bg-[#F6F7F9]/80 p-3 text-xs">
          <div className="flex min-w-0 items-center gap-1.5 font-medium text-[#041E42]">
            <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
            <span className="truncate">{formatSalary()}</span>
          </div>

          <div className="flex min-w-0 items-center gap-1.5 text-slate-600">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {EXP_LABELS[job.experience_range] ?? job.experience_range}
            </span>
          </div>

          <div className="flex min-w-0 items-center gap-1.5 text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {job.job_location || "India"} ·{" "}
              {WORKPLACE_LABELS[job.workplace_type] ?? job.workplace_type}
            </span>
          </div>

          <div className="flex min-w-0 items-center gap-1.5 text-slate-600">
            <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {job.number_of_openings}{" "}
              {job.number_of_openings === 1 ? "Opening" : "Openings"} ·{" "}
              {EMPLOYMENT_LABELS[job.employment_type] ?? job.employment_type}
            </span>
          </div>
        </div>

        {/* Row 4: Compact Skills Row */}
        {job.target_skills.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5 overflow-hidden">
            {job.target_skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="max-w-[110px] truncate rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
            {job.target_skills.length > 3 && (
              <span className="shrink-0 rounded-lg border border-slate-200 bg-[#F6F7F9] px-2 py-1 text-[11px] font-medium text-slate-500">
                +{job.target_skills.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Pinned Footer: Dates + Linked Applied Pill / View & Apply CTA */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
        <div className="min-w-0 flex-1 text-[11px] text-slate-500">
          <p className="truncate">{formatRelativeTime(job.published_at)}</p>
          {job.application_deadline && (
            <p className="mt-0.5 flex items-center gap-1 truncate font-medium text-slate-600">
              <Clock className="h-3 w-3 shrink-0 text-[#B28336]" />
              <span>
                By{" "}
                {new Date(job.application_deadline).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </p>
          )}
        </div>

        {isApplied ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="inline-flex min-h-9 shrink-0 items-center overflow-hidden rounded-xl border border-emerald-300 bg-emerald-50 shadow-[0_2px_0_0_rgba(16,185,129,0.2)]"
          >
            <button
              type="button"
              onClick={() => onSelectJob(job.id)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>Applied</span>
            </button>
            <Link
              href="/candidate/applications"
              title="Track in My Applications"
              className="inline-flex h-9 items-center gap-0.5 border-l border-emerald-200 bg-emerald-100/70 px-2.5 text-[11px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-200/70"
            >
              <span>Track</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        ) : !job.is_accepting_applications ? (
          <span className="inline-flex min-h-9 shrink-0 items-center rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-500">
            Closed
          </span>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectJob(job.id);
            }}
            className="min-h-9 shrink-0 cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white shadow-[0_2px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0"
          >
            View Job &amp; Apply
          </button>
        )}
      </div>
    </article>
  );
}