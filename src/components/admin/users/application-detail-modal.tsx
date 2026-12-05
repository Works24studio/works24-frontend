"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  History,
  IndianRupee,
  Info,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { adminApplicationsApi } from "@/lib/api/admin-applications";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

export const STAGE_GUIDE_ITEMS = [
  {
    key: "APPLIED",
    label: "Applied",
    percent: 15,
    description: "Application submitted and awaiting recruiter review.",
  },
  {
    key: "VIEWED",
    label: "Viewed",
    percent: 30,
    description: "Recruiter has opened and inspected the candidate profile.",
  },
  {
    key: "SHORTLISTED",
    label: "Shortlisted",
    percent: 55,
    description: "Candidate selected for further evaluation or rounds.",
  },
  {
    key: "INTERVIEW_SCHEDULED",
    label: "Interview Scheduled",
    percent: 75,
    description: "Interview slot and panel details shared with candidate.",
  },
  {
    key: "OFFERED",
    label: "Offered",
    percent: 90,
    description: "Formal job offer extended to the candidate.",
  },
  {
    key: "HIRED",
    label: "Hired",
    percent: 100,
    description: "Offer accepted and hiring completed.",
  },
  {
    key: "REJECTED",
    label: "Rejected",
    percent: 100,
    description: "Application closed by recruiter or platform review.",
  },
  {
    key: "WITHDRAWN",
    label: "Withdrawn",
    percent: 100,
    description: "Candidate withdrew their application.",
  },
] as const;

export function getStageProgressMeta(status: string): {
  label: string;
  percent: number;
  barColor: string;
  trackColor: string;
  badgeClass: string;
  dotColor: string;
} {
  switch (status) {
    case "APPLIED":
      return {
        label: "Applied",
        percent: 15,
        barColor: "bg-slate-500",
        trackColor: "bg-slate-100",
        badgeClass: "border-slate-300 bg-slate-100 text-slate-800",
        dotColor: "bg-slate-500",
      };
    case "VIEWED":
      return {
        label: "Viewed",
        percent: 30,
        barColor: "bg-sky-600",
        trackColor: "bg-sky-100",
        badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
        dotColor: "bg-sky-600",
      };
    case "SHORTLISTED":
      return {
        label: "Shortlisted",
        percent: 55,
        barColor: "bg-[#C69749]",
        trackColor: "bg-[#FBF7F0]",
        badgeClass: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
        dotColor: "bg-[#C69749]",
      };
    case "INTERVIEW_SCHEDULED":
      return {
        label: "Interview Scheduled",
        percent: 75,
        barColor: "bg-indigo-600",
        trackColor: "bg-indigo-100",
        badgeClass: "border-indigo-200 bg-indigo-50 text-indigo-800",
        dotColor: "bg-indigo-600",
      };
    case "OFFERED":
      return {
        label: "Offered",
        percent: 90,
        barColor: "bg-teal-600",
        trackColor: "bg-teal-100",
        badgeClass: "border-teal-200 bg-teal-50 text-teal-800",
        dotColor: "bg-teal-600",
      };
    case "HIRED":
      return {
        label: "Hired",
        percent: 100,
        barColor: "bg-emerald-600",
        trackColor: "bg-emerald-100",
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dotColor: "bg-emerald-600",
      };
    case "REJECTED":
      return {
        label: "Rejected",
        percent: 100,
        barColor: "bg-red-600",
        trackColor: "bg-red-100",
        badgeClass: "border-red-200 bg-red-50 text-red-700",
        dotColor: "bg-red-600",
      };
    case "WITHDRAWN":
      return {
        label: "Withdrawn",
        percent: 100,
        barColor: "bg-amber-600",
        trackColor: "bg-amber-100",
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
        dotColor: "bg-amber-600",
      };
    default:
      return {
        label: status.replaceAll("_", " "),
        percent: 20,
        barColor: "bg-[#041E42]",
        trackColor: "bg-slate-100",
        badgeClass: "border-slate-200 bg-[#F6F7F9] text-[#041E42]",
        dotColor: "bg-[#041E42]",
      };
  }
}

export function getFitScoreBarColor(score: number): string {
  if (score >= 75) return "bg-emerald-600";
  if (score >= 50) return "bg-[#C69749]";
  return "bg-amber-500";
}

interface ApplicationDetailModalProps {
  applicationId: string | null;
  onClose: () => void;
  onOpenCandidateDossier?: (profileId: string) => void;
  onNotify: (toast: SideToastState) => void;
}

export function ApplicationDetailModal({
  applicationId,
  onClose,
  onOpenCandidateDossier,
  onNotify,
}: ApplicationDetailModalProps) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [stageGuideOpen, setStageGuideOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!applicationId) {
      setVisible(false);
      return;
    }
    setOverrideReason("");
    setStageGuideOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      setOverrideReason("");
      setStageGuideOpen(false);
      onClose();
    }, 220);
  };

  const detailQuery = useQuery({
    queryKey: ["admin-application-detail", applicationId],
    queryFn: () => adminApplicationsApi.getApplicationDetail(applicationId!),
    enabled: Boolean(applicationId),
  });

  const overrideMutation = useMutation({
    mutationFn: (payload: {
      action: "FORCE_REJECT" | "REOPEN_TO_APPLIED";
      reason: string;
    }) =>
      adminApplicationsApi.overrideApplicationStatus(applicationId!, payload),
    onSuccess: (updated) => {
      setOverrideReason("");
      queryClient.setQueryData(
        ["admin-application-detail", applicationId],
        updated
      );
      queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-applications-telemetry"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-candidate-apps"] });
      onNotify({
        type: "success",
        title: "Application Stage Updated",
        message: `${updated.candidate_name}'s application is now ${updated.status.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      onNotify({
        type: "error",
        title: "Override Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  if (!mounted || !applicationId) return null;

  const detail = detailQuery.data;
  const stageMeta = detail
    ? getStageProgressMeta(detail.status)
    : getStageProgressMeta("APPLIED");
  const matchedSkills = detail?.skill_gap_snapshot?.matched_skills ?? [];
  const missingSkills = detail?.skill_gap_snapshot?.missing_skills ?? [];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-governance-modal-title"
      onClick={handleClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[88dvh] sm:rounded-3xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-[0.98] opacity-0"
        }`}
      >
        {/* Mobile Handle */}
        <div className="flex shrink-0 justify-center bg-[#F6F7F9]/90 pt-2.5 pb-1 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Aligned Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="app-governance-modal-title"
                className="truncate text-base font-semibold text-[#041E42] sm:text-lg"
              >
                {detail?.job_title || "Loading application..."}
              </h2>
              {detail && (
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${stageMeta.badgeClass}`}
                >
                  {stageMeta.label}
                </span>
              )}
            </div>

            {detail && (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#041E42]">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                  <span>{detail.company_name}</span>
                </span>
                {detail.client_company_name && (
                  <span className="rounded-md border border-[#C69749] bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                    Client: {detail.client_company_name}
                    {detail.is_client_confidential ? " (Confidential)" : ""}
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close application audit modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-[#041E42] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Dynamic Pipeline Progress Bar with Interactive Info Tooltip */}
        {detail && (
          <div className="relative shrink-0 border-b border-slate-100 bg-white px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div
                onMouseEnter={() => setStageGuideOpen(true)}
                onMouseLeave={() => setStageGuideOpen(false)}
                className="relative inline-flex items-center gap-1.5"
              >
                <span className="font-medium text-slate-600">
                  Pipeline Stage Progress
                </span>
                <button
                  type="button"
                  onClick={() => setStageGuideOpen((prev) => !prev)}
                  onFocus={() => setStageGuideOpen(true)}
                  onBlur={() => setStageGuideOpen(false)}
                  aria-label="Stage progress color guide"
                  className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-[#F6F7F9] text-slate-500 transition-colors hover:border-[#C69749] hover:text-[#041E42] focus:border-[#041E42] focus:outline-none"
                >
                  <Info className="h-3 w-3 text-[#B28336]" />
                </button>

                {/* Hover / Tap Stage Legend Popover */}
                {stageGuideOpen && (
                  <div
                    role="tooltip"
                    className="animate-[fadeSlideUp_160ms_cubic-bezier(0.22,1,0.36,1)_both] absolute top-7 left-0 z-30 w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl sm:w-80"
                  >
                    <p className="text-[11px] font-semibold tracking-wider text-[#041E42] uppercase">
                      Stage Progress &amp; Color Guide
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Bar color and fill reflect where this application stands in
                      the hiring workflow.
                    </p>
                    <div className="mt-2.5 space-y-1.5">
                      {STAGE_GUIDE_ITEMS.map((item) => {
                        const meta = getStageProgressMeta(item.key);
                        const isCurrent = detail.status === item.key;
                        return (
                          <div
                            key={item.key}
                            className={`flex items-start gap-2 rounded-lg px-2 py-1 text-[11px] ${
                              isCurrent ? "bg-[#FBF7F0] font-medium" : ""
                            }`}
                          >
                            <span
                              className={`mt-1 h-2 w-2 shrink-0 rounded-full ${meta.dotColor}`}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between text-[#041E42]">
                                <span className="font-semibold">
                                  {item.label}
                                </span>
                                <span className="text-[10px] text-slate-500 tabular-nums">
                                  {item.percent}%
                                </span>
                              </div>
                              <p className="text-[10px] leading-snug text-slate-500">
                                {item.description}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <span className="font-semibold text-[#041E42] tabular-nums">
                {stageMeta.label} · {stageMeta.percent}%
              </span>
            </div>

            <div
              className={`mt-2 h-2 w-full overflow-hidden rounded-full ${stageMeta.trackColor}`}
            >
              <div
                style={{ width: `${stageMeta.percent}%` }}
                className={`h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${stageMeta.barColor}`}
              />
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] sm:p-6">
          {detailQuery.isLoading ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-2xl bg-[#F6F7F9]" />
              <div className="h-32 animate-pulse rounded-2xl bg-[#F6F7F9]" />
              <div className="h-40 animate-pulse rounded-2xl bg-[#F6F7F9]" />
            </div>
          ) : detailQuery.isError || !detail ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs text-red-700 sm:text-sm">
              Could not load application details. Please close and try again.
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-5">
              {/* Aligned Candidate Bar & Action Buttons */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-[#F6F7F9]/80 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                    {detail.candidate_name}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                      <span className="truncate">{detail.candidate_email}</span>
                    </span>
                    {detail.candidate_phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span>{detail.candidate_phone}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid shrink-0 grid-cols-1 gap-2 sm:flex sm:items-center">
                  {detail.cv_signed_download_url && (
                    <a
                      href={detail.cv_signed_download_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:bg-[#FBF7F0]"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0" />
                      <span>Resume Snapshot</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  )}
                  {onOpenCandidateDossier && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        onOpenCandidateDossier(detail.candidate_profile_id);
                      }}
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white transition-all duration-150 hover:bg-[#0A2E5C]"
                    >
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                      <span>Candidate Profile</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Key Snapshot Metrics */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Fit Score
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#041E42] tabular-nums">
                    {detail.ai_match_score}%
                  </p>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{
                        width: `${Math.min(100, detail.ai_match_score)}%`,
                      }}
                      className={`h-full rounded-full ${getFitScoreBarColor(
                        detail.ai_match_score
                      )}`}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Expected CTC
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-[#041E42]">
                    <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                    <span>
                      {detail.expected_ctc_lpa != null
                        ? `${detail.expected_ctc_lpa} LPA`
                        : "Not stated"}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Notice Period
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-[#041E42]">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                    <span>
                      {detail.notice_period_days === 0
                        ? "Immediate"
                        : detail.notice_period_days != null
                          ? `${detail.notice_period_days} days`
                          : "Not stated"}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Applied On
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold text-[#041E42]">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                    <span>
                      {new Date(detail.applied_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </p>
                </div>
              </div>

              {/* Fit Rationale & Skill Gap Snapshot */}
              {(detail.ai_match_summary ||
                matchedSkills.length > 0 ||
                missingSkills.length > 0) && (
                <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                    <span>Role Fit &amp; Skill Snapshot</span>
                  </h3>
                  {detail.ai_match_summary && (
                    <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
                      {detail.ai_match_summary}
                    </p>
                  )}
                  {(matchedSkills.length > 0 || missingSkills.length > 0) && (
                    <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold text-emerald-700">
                          Matched Skills ({matchedSkills.length})
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {matchedSkills.length > 0 ? (
                            matchedSkills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                              >
                                {sk}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">None</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-[#9A6F26]">
                          Missing Skills ({missingSkills.length})
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {missingSkills.length > 0 ? (
                            missingSkills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-md border border-[#C69749]/60 bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-medium text-[#9A6F26]"
                              >
                                {sk}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">None</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Cover Note, Interview & Recruiter Notes */}
              {(detail.cover_note ||
                detail.interview_details ||
                detail.recruiter_internal_notes ||
                detail.rejection_reason) && (
                <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-xs">
                  {detail.cover_note && (
                    <div>
                      <p className="font-semibold text-[#041E42]">
                        Candidate Cover Note
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-600">
                        {detail.cover_note}
                      </p>
                    </div>
                  )}

                  {detail.interview_details && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3">
                      <p className="font-semibold text-indigo-900">
                        Scheduled Interview Details
                      </p>
                      <p className="mt-1 text-indigo-800">
                        {detail.interview_details.scheduled_for || "Scheduled"}{" "}
                        {detail.interview_details.mode
                          ? `· ${detail.interview_details.mode}`
                          : ""}
                        {detail.interview_details.interviewer_name
                          ? ` · Panel: ${detail.interview_details.interviewer_name}`
                          : ""}
                      </p>
                      {detail.interview_details.meeting_link_or_address && (
                        <p className="mt-0.5 break-all text-indigo-700">
                          {detail.interview_details.meeting_link_or_address}
                        </p>
                      )}
                    </div>
                  )}

                  {detail.recruiter_internal_notes && (
                    <div className="rounded-xl border border-slate-200 bg-[#F6F7F9] p-3">
                      <p className="font-semibold text-[#041E42]">
                        Recruiter Internal Notes (Private)
                      </p>
                      <p className="mt-1 text-slate-600">
                        {detail.recruiter_internal_notes}
                      </p>
                    </div>
                  )}

                  {detail.rejection_reason && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                      <p className="font-semibold">Closure / Rejection Note</p>
                      <p className="mt-0.5">{detail.rejection_reason}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Append-Only Status Timeline */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <History className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>Application Timeline ({detail.timeline.length})</span>
                </h3>
                {detail.timeline.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Submitted on{" "}
                    {new Date(detail.applied_at).toLocaleString("en-IN")}.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {detail.timeline.map((ev) => {
                      const evMeta = getStageProgressMeta(ev.to_status);
                      return (
                        <div
                          key={ev.event_id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-[#F6F7F9]/60 p-3 text-xs"
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <span
                              className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${evMeta.dotColor}`}
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#041E42]">
                                {ev.from_status
                                  ? `${ev.from_status.replaceAll(
                                      "_",
                                      " "
                                    )} → ${ev.to_status.replaceAll("_", " ")}`
                                  : ev.to_status.replaceAll("_", " ")}
                              </p>
                              {ev.note && (
                                <p className="mt-0.5 text-slate-600">
                                  {ev.note}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="shrink-0 text-right text-[11px] text-slate-500">
                            <p>
                              {new Date(ev.timestamp).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            {ev.email_dispatched && (
                              <span className="inline-flex items-center gap-0.5 text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Email sent</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Aligned Admin Governance Override Controls */}
              <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#B28336]" />
                  <span>Platform Governance Intervention</span>
                </h3>
                <p className="text-xs text-slate-600">
                  Override an application stage for policy compliance or dispute
                  resolution. Every action requires an audit note (at least 10
                  characters).
                </p>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Enter governance audit reason (minimum 10 characters)..."
                    className="min-h-10 flex-1 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
                  />

                  <div className="flex shrink-0 items-center gap-2">
                    {detail.status !== "REJECTED" && (
                      <button
                        type="button"
                        disabled={
                          overrideMutation.isPending ||
                          overrideReason.trim().length < 10
                        }
                        onClick={() =>
                          overrideMutation.mutate({
                            action: "FORCE_REJECT",
                            reason: overrideReason.trim(),
                          })
                        }
                        className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white transition-all duration-150 hover:bg-red-700 active:scale-[0.98] disabled:opacity-50 sm:flex-initial"
                      >
                        {overrideMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        <span>Force Reject</span>
                      </button>
                    )}

                    {detail.status !== "APPLIED" && (
                      <button
                        type="button"
                        disabled={
                          overrideMutation.isPending ||
                          overrideReason.trim().length < 10
                        }
                        onClick={() =>
                          overrideMutation.mutate({
                            action: "REOPEN_TO_APPLIED",
                            reason: overrideReason.trim(),
                          })
                        }
                        className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:bg-[#C69749] hover:text-[#041E42] active:scale-[0.98] disabled:opacity-50 sm:flex-initial"
                      >
                        {overrideMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                        <span>Reopen to Applied</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}