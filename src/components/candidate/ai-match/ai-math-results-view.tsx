"use client";

import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  IndianRupee,
  MapPin,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import type { PublicJobCard } from "@/types/jobs";
import type { MatchViewMode } from "./ai-match-filter-bar";

interface AiMatchResultsViewProps {
  jobs: PublicJobCard[];
  viewMode: MatchViewMode;
  savedIds: Set<string>;
  appliedIds: Set<string>;
  togglingSaveId: string | null;
  onToggleSave: (job: PublicJobCard, currentlySaved: boolean) => void;
  onInspectJob: (jobId: string) => void;
}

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

function getScoreStyle(score: number) {
  if (score >= 80) {
    return {
      pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
      bar: "bg-emerald-600",
      label: "Top Fit",
    };
  }
  if (score >= 60) {
    return {
      pill: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
      bar: "bg-[#C69749]",
      label: "Strong Fit",
    };
  }
  return {
    pill: "border-slate-300 bg-slate-100 text-slate-700",
    bar: "bg-[#041E42]",
    label: "Partial Fit",
  };
}

function formatCtc(min?: number | null, max?: number | null) {
  if (min != null && max != null) return `₹${min}–${max} LPA`;
  if (max != null) return `Up to ₹${max} LPA`;
  if (min != null) return `From ₹${min} LPA`;
  return "Disclosed on Call";
}

export function AiMatchResultsView({
  jobs,
  viewMode,
  savedIds,
  appliedIds,
  togglingSaveId,
  onToggleSave,
  onInspectJob,
}: AiMatchResultsViewProps) {
  return (
    <>
      {/* Desktop Tabular Comparison View */}
      {viewMode === "table" && (
        <div className="animate-auth-enter hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_4px_0_0_rgba(4,30,66,0.06)] md:block">
          <table className="w-full min-w-[980px] table-fixed border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                <th className="w-[24%] py-3.5 pr-3 pl-5">
                  Role &amp; Hiring Entity
                </th>
                <th className="w-[14%] px-3 py-3.5">AI Fit Score</th>
                <th className="w-[26%] px-3 py-3.5">
                  Why It Matches &amp; Skills
                </th>
                <th className="w-[18%] px-3 py-3.5">
                  Location, Mode &amp; CTC
                </th>
                <th className="w-[18%] py-3.5 pr-5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((job, idx) => {
                const score = Math.round(job.ai_match?.match_score ?? 0);
                const style = getScoreStyle(score);
                const isSaved = savedIds.has(job.id);
                const isApplied = appliedIds.has(job.id);
                const reasons = job.ai_match?.reasons ?? [];
                const matchedSkills = job.ai_match?.matched_skills ?? [];
                const missingSkills = job.ai_match?.missing_skills ?? [];

                return (
                  <tr
                    key={job.id}
                    style={{ animationDelay: `${idx * 30}ms` }}
                    onClick={() => onInspectJob(job.id)}
                    className="animate-auth-enter cursor-pointer transition-colors hover:bg-[#FBF7F0]/55"
                  >
                    {/* Role & Hiring Entity */}
                    <td className="py-3.5 pr-3 pl-5 align-top">
                      <p className="line-clamp-1 font-semibold text-[#041E42]">
                        {job.job_title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span className="truncate">
                          {job.hiring_organisation_display}
                        </span>
                        {job.company_verified && (
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {EXP_LABELS[job.experience_range] ??
                          job.experience_range}{" "}
                        ·{" "}
                        {EMPLOYMENT_LABELS[job.employment_type] ??
                          job.employment_type}
                      </p>
                    </td>

                    {/* AI Fit Score */}
                    <td className="px-3 py-3.5 align-top">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${style.pill}`}
                      >
                        {score}% · {style.label}
                      </span>
                      <div className="mt-2 h-1.5 w-28 overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{ width: `${Math.min(100, score)}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                        />
                      </div>
                    </td>

                    {/* Why It Matches & Skills */}
                    <td className="px-3 py-3.5 align-top text-xs">
                      {reasons.length > 0 && (
                        <p className="line-clamp-2 leading-relaxed text-slate-700">
                          {reasons.join(" • ")}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {matchedSkills.slice(0, 2).map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800"
                          >
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            {sk}
                          </span>
                        ))}
                        {missingSkills.slice(0, 1).map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E8D5B5] bg-[#FBF7F0] px-1.5 py-0.5 text-[11px] font-medium text-[#9A6F26]"
                          >
                            +{sk}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Location, Mode & CTC */}
                    <td className="px-3 py-3.5 align-top text-xs text-slate-700">
                      <p className="flex items-center gap-1.5 font-medium text-[#041E42]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span className="truncate">
                          {job.job_location || "Pan India"} ·{" "}
                          {WORKPLACE_LABELS[job.workplace_type] ??
                            job.workplace_type}
                        </span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                        <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span className="truncate">
                          {formatCtc(job.salary_min_lpa, job.salary_max_lpa)}
                        </span>
                      </p>
                    </td>

                    {/* Actions */}
                    <td
                      onClick={(e) => e.stopPropagation()}
                      className="py-3.5 pr-5 pl-3 text-right align-top"
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={togglingSaveId === job.id}
                          onClick={() => onToggleSave(job, isSaved)}
                          aria-label={isSaved ? "Remove saved job" : "Save job"}
                          className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                            isSaved
                              ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                              : "border-slate-200 bg-white text-slate-500 hover:border-[#C69749] hover:text-[#041E42]"
                          }`}
                        >
                          <Bookmark
                            className={`h-4 w-4 ${isSaved ? "fill-[#C69749]" : ""}`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onInspectJob(job.id)}
                          className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                            isApplied
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "bg-[#041E42] text-white hover:bg-[#0A2E5C]"
                          }`}
                        >
                          <span>{isApplied ? "Applied" : "Inspect & Apply"}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#C69749]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Adaptive Cards Grid (Always on Mobile < md, or when viewMode === "cards") */}
      <div
        className={`grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 ${
          viewMode === "table" ? "md:hidden" : ""
        }`}
      >
        {jobs.map((job, idx) => {
          const score = Math.round(job.ai_match?.match_score ?? 0);
          const style = getScoreStyle(score);
          const isSaved = savedIds.has(job.id);
          const isApplied = appliedIds.has(job.id);
          const reasons = job.ai_match?.reasons ?? [];
          const matchedSkills = job.ai_match?.matched_skills ?? [];
          const missingSkills = job.ai_match?.missing_skills ?? [];

          return (
            <article
              key={job.id}
              style={{ animationDelay: `${idx * 40}ms` }}
              onClick={() => onInspectJob(job.id)}
              className="group animate-auth-enter flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:shadow-[0_14px_28px_-12px_rgba(4,30,66,0.14)]"
            >
              <div>
                {/* Top Match Score Pill + Bookmark */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${style.pill}`}
                    >
                      {score}% Match · {style.label}
                    </span>
                    {isApplied && (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        Applied
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={togglingSaveId === job.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(job, isSaved);
                    }}
                    aria-label={isSaved ? "Unsave role" : "Save role"}
                    className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors ${
                      isSaved
                        ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        : "border-slate-200 bg-[#F6F7F9] text-slate-500 hover:border-[#C69749] hover:text-[#041E42]"
                    }`}
                  >
                    <Bookmark
                      className={`h-4 w-4 ${isSaved ? "fill-[#C69749]" : ""}`}
                    />
                  </button>
                </div>

                {/* Animated Fit Meter */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${Math.min(100, score)}%` }}
                    className={`h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${style.bar}`}
                  />
                </div>

                {/* Role Title & Hiring Org */}
                <h2 className="mt-3 line-clamp-1 text-base font-semibold text-[#041E42] transition-colors group-hover:text-[#9A6F26] sm:text-lg">
                  {job.job_title}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-600">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                  <span className="truncate">
                    {job.hiring_organisation_display}
                  </span>
                  {job.company_verified && (
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  )}
                  {job.is_client_confidential && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                      <ShieldCheck className="h-2.5 w-2.5 text-[#B28336]" />
                      Confidential
                    </span>
                  )}
                </div>

                {/* Metadata Strip */}
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#B28336]" />
                    <span>
                      {job.job_location || "India"} ·{" "}
                      {WORKPLACE_LABELS[job.workplace_type] ??
                        job.workplace_type}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                    <span>
                      {EXP_LABELS[job.experience_range] ?? job.experience_range}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#041E42]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#B28336]" />
                    <span>
                      {formatCtc(job.salary_min_lpa, job.salary_max_lpa)}
                    </span>
                  </span>
                </div>

                {/* Plain-English AI Rationale */}
                {reasons.length > 0 && (
                  <p className="mt-3 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0]/80 px-3 py-2 text-xs leading-relaxed text-[#041E42]">
                    {reasons.join(" • ")}
                  </p>
                )}

                {/* Inline Matched vs Missing Skill Chips */}
                {(matchedSkills.length > 0 || missingSkills.length > 0) && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {matchedSkills.slice(0, 3).map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{sk}</span>
                      </span>
                    ))}
                    {missingSkills.slice(0, 2).map((sk) => (
                      <span
                        key={sk}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C69749]/60 bg-white px-2 py-0.5 text-[11px] font-medium text-[#9A6F26]"
                      >
                        <PlusCircle className="h-3 w-3" />
                        <span>Add {sk}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Card Bottom CTA */}
              <div className="mt-4 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspectJob(job.id);
                  }}
                  className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_2px_0_0_#021126] transition-colors group-hover:bg-[#0A2E5C] sm:text-sm"
                >
                  <span>
                    {isApplied
                      ? "View Application & Skill Fit"
                      : "Check Skill Gap & Apply"}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#C69749]" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}