"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  Eye,
  FileCheck2,
  Send,
  UserCog,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobCard } from "@/components/shared/job-card";
import { JobDetailModal } from "@/components/shared/job-detail-modal";
import { candidateApi } from "@/lib/api/candidate";
import { candidateJobActionsApi } from "@/lib/api/jobs";
import type { PublicJobCard } from "@/types/jobs";

function CareerHomeSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="h-6 w-56 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-72 animate-pulse rounded-md bg-slate-100" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex">
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200 sm:w-32" />
            <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200 sm:w-36" />
          </div>
        </div>
        <div className="mt-6 h-28 animate-pulse rounded-2xl bg-slate-100" />
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
          />
        ))}
      </div>
    </div>
  );
}

export default function CandidateCareerHomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const profileQuery = useQuery({
    queryKey: ["candidate-profile-self"],
    queryFn: candidateApi.getMyProfile,
  });

  const engagementQuery = useQuery({
    queryKey: ["candidate-engagement-summary"],
    queryFn: candidateApi.getEngagementSummary,
  });

  const matchedJobsQuery = useQuery({
    queryKey: ["candidate-ai-match-jobs-home"],
    queryFn: () => candidateJobActionsApi.getAiMatchedJobs(4),
  });

  const saveMutation = useMutation({
    mutationFn: (job: PublicJobCard) =>
      candidateJobActionsApi.toggleSaveJob(job.id, Boolean(job.is_saved)),
    onSuccess: (res) => {
      setToast({
        type: "success",
        title: res.is_saved ? "Job Saved" : "Bookmark Removed",
        message: res.is_saved
          ? "Added to your saved jobs list."
          : "Removed from your saved jobs.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-ai-match-jobs-home"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
    },
  });

  const profile = profileQuery.data;
  const summary = engagementQuery.data;
  const completeness =
    profile?.completeness_score ?? summary?.profile_completeness_score ?? 0;

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {profileQuery.isLoading && engagementQuery.isLoading ? (
        <CareerHomeSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Top Welcome & Completeness Hero Card */}
          <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-200 sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-xl font-extrabold text-[#041E42] sm:text-2xl">
                    Welcome back, {profile?.full_name || "Job Seeker"}
                  </h1>
                  {profile?.profile_status && (
                    <span
                      className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                        profile.profile_status === "ACTIVE"
                          ? "bg-emerald-600 text-white"
                          : "bg-amber-600 text-white"
                      }`}
                    >
                      {profile.profile_status === "ACTIVE"
                        ? "Active Profile"
                        : "Draft Profile"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">
                  {profile?.headline ||
                    "Add a profile headline and upload your CV to appear in top recruiter searches."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-center">
                <Link
                  href="/candidate/profile"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] lg:w-auto"
                >
                  <UserCog className="h-4 w-4 text-[#C69749]" />
                  <span>Edit Profile</span>
                </Link>
                <Link
                  href="/candidate/cv-tools"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] lg:w-auto"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>CV &amp; 100-Pt Sync</span>
                </Link>
              </div>
            </div>

            {/* Profile Completeness Bar & Deep-Link Checklist */}
            <div className="mt-6 rounded-2xl bg-[#F6F7F9] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Profile Strength &amp; Completeness
                </span>
                <span className="rounded-lg bg-[#041E42] px-2.5 py-1 text-xs font-extrabold text-[#C69749]">
                  {completeness}% complete
                </span>
              </div>

              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#041E42] transition-all duration-500 ease-out"
                  style={{ width: `${completeness}%` }}
                />
              </div>

              {profile?.missing_items && profile.missing_items.length > 0 ? (
                <div className="mt-4 space-y-2.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Recommended Next Actions
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {profile.missing_items.slice(0, 4).map((item, idx) => {
                      const targetHref =
                        item.section_key === "cv_upload"
                          ? "/candidate/cv-tools"
                          : `/candidate/profile#${item.section_key}`;
                      return (
                        <button
                          key={`${item.section_key}-${idx}`}
                          type="button"
                          onClick={() => router.push(targetHref)}
                          className="flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition hover:border-[#041E42]"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <AlertCircle className="h-4 w-4 shrink-0 text-[#C69749]" />
                            <span className="truncate text-xs font-bold text-[#041E42]">
                              {item.label}
                            </span>
                          </div>
                          <span className="shrink-0 rounded-lg bg-[#041E42] px-2 py-0.5 text-[11px] font-extrabold text-[#C69749]">
                            +{item.points}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="mt-3.5 flex items-center gap-2 text-xs font-extrabold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Your profile is 100% complete and ranked for recruiter discovery.
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* 4 Telemetry Metric Cards */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                  Recruiter Views (30d)
                </span>
                <Eye className="h-4 w-4 shrink-0 text-[#C69749]" />
              </div>
              <p className="mt-2.5 text-2xl font-extrabold text-[#041E42]">
                {summary?.recruiter_activity.profile_views_last_30_days ?? 0}
              </p>
              <Link
                href="/candidate/visibility"
                className="mt-2 inline-block text-[11px] font-extrabold text-[#041E42] hover:text-[#C69749]"
              >
                Visibility settings →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                  Applications Sent
                </span>
                <Send className="h-4 w-4 shrink-0 text-[#C69749]" />
              </div>
              <p className="mt-2.5 text-2xl font-extrabold text-[#041E42]">
                {summary?.applications_funnel.total_applied ?? 0}
              </p>
              <Link
                href="/candidate/applications"
                className="mt-2 inline-block text-[11px] font-extrabold text-[#041E42] hover:text-[#C69749]"
              >
                {summary?.applications_funnel.shortlisted ?? 0} shortlisted →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                  Saved Jobs
                </span>
                <Bookmark className="h-4 w-4 shrink-0 text-[#C69749]" />
              </div>
              <p className="mt-2.5 text-2xl font-extrabold text-[#041E42]">
                {summary?.discovery_stats.saved_jobs_count ?? 0}
              </p>
              <Link
                href="/candidate/saved-jobs"
                className="mt-2 inline-block text-[11px] font-extrabold text-[#041E42] hover:text-[#C69749]"
              >
                View bookmarks →
              </Link>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                  Active Job Alerts
                </span>
                <Bell className="h-4 w-4 shrink-0 text-[#C69749]" />
              </div>
              <p className="mt-2.5 text-2xl font-extrabold text-[#041E42]">
                {summary?.discovery_stats.active_job_alerts_count ?? 0} /{" "}
                {summary?.discovery_stats.max_job_alerts_allowed ?? 5}
              </p>
              <Link
                href="/candidate/alerts"
                className="mt-2 inline-block text-[11px] font-extrabold text-[#041E42] hover:text-[#C69749]"
              >
                Manage alerts →
              </Link>
            </div>
          </section>

          {/* CV Intelligence Quick Status Strip */}
          <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                CV &amp; Profile Sync Status
              </p>
              {profile?.cv.has_cv ? (
                <p className="mt-1 break-words text-xs font-bold text-[#041E42] sm:text-sm">
                  {profile.cv.filename} •{" "}
                  <span className="text-[#C69749]">
                    Quality: {profile.cv_quality_score ?? "Pending"}/10
                  </span>{" "}
                  •{" "}
                  <span>
                    Profile Match:{" "}
                    {profile.cv_match_score !== null &&
                    profile.cv_match_score !== undefined
                      ? `${profile.cv_match_score}%`
                      : "Run Sync"}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-xs font-bold text-[#041E42] sm:text-sm">
                  No CV uploaded yet — upload a PDF or DOCX to check your 0–10 quality score.
                </p>
              )}
            </div>

            <Link
              href="/candidate/cv-tools"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
            >
              <span>
                {profile?.cv.has_cv ? "Open CV Review & Sync" : "Upload CV Now"}
              </span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>
          </section>

          {/* Top Matched Roles Feed */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                Jobs Matching Your Profile
              </h2>
              <Link
                href="/jobs?tab=matched"
                className="rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
              >
                View All Matches
              </Link>
            </div>

            {matchedJobsQuery.isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : matchedJobsQuery.data?.items.length ? (
              <div className="space-y-4">
                {matchedJobsQuery.data.items.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onSelectJob={(id) => setSelectedJobId(id)}
                    onToggleSave={(j) => saveMutation.mutate(j)}
                    isSaving={saveMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-sm font-extrabold text-[#041E42]">
                  Complete your skills and preferences to see tailored roles
                </p>
                <Link
                  href="/candidate/profile"
                  className="mt-4 inline-block rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white"
                >
                  Complete Profile
                </Link>
              </div>
            )}
          </section>
        </div>
      )}

      <JobDetailModal
        jobId={selectedJobId}
        onClose={() => setSelectedJobId(null)}
        onSelectJob={(id) => setSelectedJobId(id)}
      />
    </CandidateShell>
  );
}