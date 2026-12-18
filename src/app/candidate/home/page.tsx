"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bell,
  Bookmark,
  CheckCircle2,
  Eye,
  FilePenLine,
  FileText,
  Info,
  Send,
  UploadCloud,
  UserCog,
  X,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobCard } from "@/components/shared/job-card";
import { JobDetailModal } from "@/components/shared/job-detail-modal";
import { candidateApi } from "@/lib/api/candidate";
import { candidateJobActionsApi } from "@/lib/api/jobs";
import { useAuthStore } from "@/store/auth-store";
import type { PublicJobCard } from "@/types/jobs";

function getInitials(fullName?: string | null): string {
  if (!fullName || !fullName.trim()) return "W24";
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getStrengthTheme(score: number) {
  if (score >= 85) {
    return {
      stroke: "#059669",
      badgeBg: "border-emerald-200 bg-emerald-50 text-emerald-800",
      dotBg: "bg-emerald-600",
      label: "Profile Complete & Strong",
      hint: "Your profile is complete and ranks strongly in recruiter searches.",
    };
  }
  if (score >= 50) {
    return {
      stroke: "#C69749",
      badgeBg: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
      dotBg: "bg-[#C69749]",
      label: "Good Progress — Almost Ready",
      hint: "Complete the remaining checklist items to unlock full recruiter visibility.",
    };
  }
  return {
    stroke: "#041E42",
    badgeBg: "border-slate-300 bg-slate-100 text-[#041E42]",
    dotBg: "bg-[#041E42]",
    label: "Starter Profile",
    hint: "Add your skills, education, and resume to start receiving matched roles.",
  };
}

function CareerHomeSkeleton() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 animate-pulse rounded-full bg-slate-200" />
            <div className="space-y-2">
              <div className="h-6 w-48 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-4 w-64 animate-pulse rounded-md bg-slate-100" />
            </div>
          </div>
          <div className="h-10 w-44 animate-pulse rounded-xl bg-slate-200" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-5" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    </div>
  );
}

export default function CandidateCareerHomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { platformUser } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [photoPopoutOpen, setPhotoPopoutOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [photoLoadError, setPhotoLoadError] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!photoPopoutOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPhotoPopoutOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [photoPopoutOpen]);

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
    queryFn: () => candidateJobActionsApi.getAiMatchedJobs(9),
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
      queryClient.invalidateQueries({
        queryKey: ["candidate-ai-match-jobs-home"],
      });
      queryClient.invalidateQueries({
        queryKey: ["candidate-engagement-summary"],
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-saved-jobs"] });
    },
  });

  const profile = profileQuery.data;
  const summary = engagementQuery.data;

  useEffect(() => {
    setPhotoLoadError(false);
  }, [profile?.photo_url]);

  const completeness = Math.min(
    100,
    Math.max(
      0,
      profile?.completeness_score ?? summary?.profile_completeness_score ?? 0
    )
  );
  const strength = getStrengthTheme(completeness);
  const initials = getInitials(profile?.full_name);
  const hasPhoto = Boolean(profile?.photo_url) && !photoLoadError;
  const greetingPrefix = platformUser?.is_first_visit
    ? "Good to see you"
    : "Welcome back";

  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (completeness / 100) * ringCircumference;

  const appliedCount = summary?.applications_funnel.total_applied ?? 0;
  const shortlistedCount = summary?.applications_funnel.shortlisted ?? 0;
  const interviewsCount = summary?.applications_funnel.interviews_scheduled ?? 0;
  const offersCount = summary?.applications_funnel.offers ?? 0;
  const maxFunnel = Math.max(
    1,
    appliedCount,
    shortlistedCount,
    interviewsCount,
    offersCount
  );

  const funnelStages = [
    {
      label: "Applied",
      count: appliedCount,
      barColor: "bg-[#041E42]",
    },
    {
      label: "Shortlisted",
      count: shortlistedCount,
      barColor: "bg-[#C69749]",
    },
    {
      label: "Interviews",
      count: interviewsCount,
      barColor: "bg-sky-600",
    },
    {
      label: "Offers",
      count: offersCount,
      barColor: "bg-emerald-600",
    },
  ];

  const pulseScore = profile?.cv_quality_score ?? null;
  const syncScore = profile?.cv_match_score ?? null;

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {profileQuery.isLoading && engagementQuery.isLoading ? (
        <CareerHomeSkeleton />
      ) : (
        <div className="animate-auth-enter space-y-5">
          {/* Compact Hero Header with Pop-Out Photo Avatar + Completeness Ring */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <button
                  type="button"
                  onClick={() => setPhotoPopoutOpen(true)}
                  title={hasPhoto ? "View profile photo" : "Open photo preview"}
                  aria-label="Pop out profile photo"
                  className="group relative flex h-[72px] w-[72px] shrink-0 cursor-pointer items-center justify-center focus:outline-none"
                >
                  <svg
                    className="h-[72px] w-[72px] -rotate-90"
                    viewBox="0 0 72 72"
                    aria-hidden="true"
                  >
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="5"
                    />
                    <circle
                      cx="36"
                      cy="36"
                      r={ringRadius}
                      fill="none"
                      stroke={strength.stroke}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    />
                  </svg>
                  {hasPhoto ? (
                    <img
                      src={profile!.photo_url!}
                      alt={profile?.full_name || "Candidate profile photo"}
                      onError={() => setPhotoLoadError(true)}
                      className="absolute h-[54px] w-[54px] rounded-full border border-white/80 object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  ) : (
                    <span className="absolute flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#041E42] text-base font-semibold tracking-wide text-white transition-transform duration-200 group-hover:scale-105">
                      {initials}
                    </span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/candidate/profile"
                      className="truncate text-xl font-semibold text-[#041E42] transition-colors hover:text-[#9A6F26] sm:text-2xl"
                    >
                      {greetingPrefix}, {profile?.full_name || "there"}
                    </Link>

                    <div
                      className="relative inline-flex items-center"
                      onMouseEnter={() => setInfoOpen(true)}
                      onMouseLeave={() => setInfoOpen(false)}
                    >
                      <button
                        type="button"
                        onClick={() => setInfoOpen((prev) => !prev)}
                        aria-label="Profile Completeness details"
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${strength.badgeBg}`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${strength.dotBg}`}
                        />
                        <span>{completeness}% Complete</span>
                        <Info className="h-3.5 w-3.5 opacity-80" />
                      </button>

                      {infoOpen && (
                        <div
                          role="tooltip"
                          className="animate-auth-enter absolute top-full left-0 z-30 mt-2 w-64 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 shadow-lg sm:w-72"
                        >
                          <p className="font-semibold text-emerald-800">
                            {strength.label} ({completeness}%)
                          </p>
                          <p className="mt-1 leading-relaxed text-emerald-900/90">
                            {strength.hint}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-1 truncate text-xs text-slate-600 sm:text-sm">
                    {profile?.headline ||
                      "Add a clear role headline and upload your resume to appear in recruiter searches."}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <Link
                  href="/candidate/profile"
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#F6F7F9] sm:text-sm"
                >
                  <UserCog className="h-4 w-4 text-[#B28336]" />
                  <span>Edit Profile</span>
                </Link>

                <Link
                  href="/candidate/cv-tools"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] px-4 py-2 text-xs font-semibold text-white shadow-[0_3px_0_0_#2A030A] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E5B869] hover:from-[#6A1020] hover:via-[#540B18] hover:to-[#3E0610] active:translate-y-0 sm:text-sm"
                >
                  <FilePenLine className="h-4 w-4 text-[#E5B869]" />
                  <span>Upload CV</span>
                </Link>
              </div>
            </div>

            {profile?.missing_items && profile.missing_items.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F6F7F9]/80 px-3 py-2 text-left transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]/60"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                          <span className="truncate text-xs font-medium text-[#041E42]">
                            {item.label}
                          </span>
                        </div>
                        <span className="shrink-0 rounded-md border border-[#C69749] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                          +{item.points}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 3D Elevated KPI Cards */}
          <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <Link
              href="/candidate/visibility"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_10px_22px_-8px_rgba(4,30,66,0.16)] active:translate-y-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  Recruiter Views (30d)
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
                  <Eye className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
                {summary?.recruiter_activity.profile_views_last_30_days ?? 0}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
                <span>Visibility settings</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href="/candidate/applications"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_10px_22px_-8px_rgba(4,30,66,0.16)] active:translate-y-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  Applications Sent
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
                  <Send className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
                {appliedCount}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
                <span>{shortlistedCount} shortlisted</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href="/candidate/saved-jobs"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_10px_22px_-8px_rgba(4,30,66,0.16)] active:translate-y-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  Saved Jobs
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
                  <Bookmark className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
                {summary?.discovery_stats.saved_jobs_count ?? 0}
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
                <span>View saved roles</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              href="/candidate/alerts"
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_10px_22px_-8px_rgba(4,30,66,0.16)] active:translate-y-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">
                  Job Alerts
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
                  <Bell className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
                {summary?.discovery_stats.active_job_alerts_count ?? 0}{" "}
                <span className="text-base font-normal text-slate-400">
                  / {summary?.discovery_stats.max_job_alerts_allowed ?? 5}
                </span>
              </p>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
                <span>Manage alerts</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </section>

          {/* Graphical Analysis + Resume Score & Sync */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#B28336]" />
                  <h3 className="text-base font-semibold text-[#041E42]">
                    Application Pipeline &amp; Activity Graph
                  </h3>
                </div>
                <Link
                  href="/candidate/applications"
                  className="text-xs font-medium text-[#9A6F26] hover:text-[#041E42]"
                >
                  Full tracker →
                </Link>
              </div>

              <div className="mt-4 space-y-3.5">
                {funnelStages.map((stage) => {
                  const pct =
                    stage.count === 0
                      ? 4
                      : Math.max(
                          10,
                          Math.round((stage.count / maxFunnel) * 100)
                        );
                  return (
                    <div key={stage.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-medium text-slate-700">
                          {stage.label}
                        </span>
                        <span className="font-semibold text-[#041E42]">
                          {stage.count}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${stage.barColor}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200/80 bg-[#F6F7F9] p-3 text-center">
                <div>
                  <p className="text-[11px] text-slate-500">Skills Added</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#041E42]">
                    {profile?.skills?.length ?? 0}
                  </p>
                </div>
                <div className="border-x border-slate-200">
                  <p className="text-[11px] text-slate-500">Tenure</p>
                  <p className="mt-0.5 truncate px-1 text-sm font-semibold text-[#041E42]">
                    {profile?.total_experience_label ?? "Fresher"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Profile Status</p>
                  <p className="mt-0.5 text-sm font-semibold text-emerald-700">
                    {profile?.profile_status === "ACTIVE" ? "Live" : "Draft"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#B28336]" />
                    <h3 className="text-base font-semibold text-[#041E42]">
                      CV Score
                    </h3>
                  </div>
                  {profile?.cv.has_cv && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      Uploaded
                    </span>
                  )}
                </div>

                {profile?.cv.has_cv ? (
                  <>
                    <div className="mt-4 rounded-xl border border-slate-200/80 bg-[#F6F7F9] px-3.5 py-2.5">
                      <p className="truncate text-xs font-medium text-[#041E42] sm:text-sm">
                        {profile.cv.filename}
                      </p>
                      {profile.cv.uploaded_at && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Updated{" "}
                          {new Date(profile.cv.uploaded_at).toLocaleDateString(
                            "en-IN",
                            { day: "numeric", month: "short", year: "numeric" }
                          )}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[#C69749]/70 bg-[#FBF7F0]/60 p-3.5 text-center">
                        <p className="text-[11px] font-medium tracking-wider text-[#9A6F26] uppercase">
                          CV Quality Score
                        </p>
                        <p className="mt-1.5 text-2xl font-semibold text-[#041E42]">
                          {pulseScore !== null ? `${pulseScore}/10` : "—"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {pulseScore !== null ? "CV Score" : "Pending check"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-3.5 text-center">
                        <p className="text-[11px] font-medium tracking-wider text-slate-600 uppercase">
                          CV Match
                        </p>
                        <p className="mt-1.5 text-2xl font-semibold text-[#041E42]">
                          {syncScore !== null ? `${syncScore}%` : "—"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {syncScore !== null ? "Profile Match" : "Ready"}
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/70 p-5 text-center">
                    <UploadCloud className="mx-auto h-7 w-7 text-[#B28336]" />
                    <p className="mt-2 text-sm font-medium text-[#041E42]">
                      No resume uploaded yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Upload a PDF or DOCX to get your 0–10 score and sync
                      profile fields.
                    </p>
                  </div>
                )}
              </div>

              <Link
                href="/candidate/cv-tools"
                className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
              >
                <span>
                  {profile?.cv.has_cv ? "Open CV Tools" : "Upload Resume Now"}
                </span>
                <ArrowRight className="h-4 w-4 text-[#C69749]" />
              </Link>
            </div>
          </section>

          {/* Recommended Jobs (3 x 3 Grid) */}
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#041E42]">
                  Jobs That Match Your Profile
                </h2>
                <p className="text-xs text-slate-500">
                  Matched against your skills, preferred roles, and location
                </p>
              </div>
              <Link
                href="/jobs?tab=matched"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] sm:text-sm"
              >
                <span>See All Matched Jobs</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {matchedJobsQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : matchedJobsQuery.data?.items.length ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {matchedJobsQuery.data.items.slice(0, 9).map((job) => (
                  <div key={job.id} className="flex flex-col">
                    <JobCard
                      job={job}
                      onSelectJob={(id) => setSelectedJobId(id)}
                      onToggleSave={(j) => saveMutation.mutate(j)}
                      isSaving={saveMutation.isPending}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#041E42]">
                  Add your skills and job preferences to see roles tailored to you
                </p>
                <Link
                  href="/candidate/profile"
                  className="mt-4 inline-flex items-center rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
                >
                  Complete Your Profile
                </Link>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Pop-Out Photo Modal */}
      {mounted &&
        photoPopoutOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Profile photo preview"
            onClick={() => setPhotoPopoutOpen(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/70 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-auth-enter w-full max-w-sm rounded-3xl border border-[#C69749]/70 bg-white p-5 text-center shadow-2xl sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
                  Profile Photo
                </span>
                <button
                  type="button"
                  onClick={() => setPhotoPopoutOpen(false)}
                  aria-label="Close photo preview"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 transition-colors hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex justify-center">
                {hasPhoto ? (
                  <img
                    src={profile!.photo_url!}
                    alt={profile?.full_name || "Candidate profile photo"}
                    className="h-56 w-56 rounded-2xl border-2 border-[#C69749] object-cover shadow-md"
                  />
                ) : (
                  <div className="flex h-56 w-56 items-center justify-center rounded-2xl border-2 border-[#C69749]/60 bg-[#041E42] text-4xl font-bold text-[#C69749] shadow-md">
                    {initials}
                  </div>
                )}
              </div>

              <p className="mt-4 text-base font-bold text-[#041E42]">
                {profile?.full_name || "Job Seeker"}
              </p>
              {profile?.headline && (
                <p className="mt-0.5 text-xs text-slate-600">
                  {profile.headline}
                </p>
              )}

              <div className="mt-5 flex items-center justify-center gap-2.5">
                <Link
                  href="/candidate/profile"
                  onClick={() => setPhotoPopoutOpen(false)}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
                >
                  <UserCog className="h-4 w-4 text-[#C69749]" />
                  <span>Manage in Profile</span>
                </Link>
              </div>
            </div>
          </div>,
          document.body
        )}

      <JobDetailModal
        jobId={selectedJobId}
        onClose={() => setSelectedJobId(null)}
        onSelectJob={(id) => setSelectedJobId(id)}
      />
    </CandidateShell>
  );
}