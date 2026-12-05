"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileText,
  IndianRupee,
  LayoutGrid,
  MapPin,
  Table2,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { ApplicantReviewModal } from "@/components/employer/applicant-review-modal";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { employerAtsApi } from "@/lib/api/ats";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type {
  AtsApplicationStatus,
  AtsStageTransitionPayload,
} from "@/types/ats";
import type { EmployerJobItem } from "@/types/employer-jobs";

type ViewMode = "table" | "cards";

const STAGE_FILTERS: Array<{
  key: AtsApplicationStatus | "ALL";
  label: string;
}> = [
  { key: "ALL", label: "All Applicants" },
  { key: "APPLIED", label: "New / Applied" },
  { key: "VIEWED", label: "Viewed" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "INTERVIEW_SCHEDULED", label: "Interview Scheduled" },
  { key: "OFFERED", label: "Offered" },
  { key: "HIRED", label: "Hired" },
  { key: "REJECTED", label: "Rejected" },
];

const BADGE_STYLE: Record<AtsApplicationStatus, string> = {
  APPLIED: "border-slate-300 bg-slate-100 text-slate-800",
  VIEWED: "border-sky-200 bg-sky-50 text-sky-800",
  SHORTLISTED: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  INTERVIEW_SCHEDULED: "border-[#041E42] bg-[#041E42] text-[#C69749]",
  OFFERED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  HIRED: "border-emerald-300 bg-emerald-100 text-emerald-900",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  WITHDRAWN: "border-slate-200 bg-slate-100 text-slate-500",
};

function JobApplicantsPipelineView({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [statusFilter, setStatusFilter] = useState<
    AtsApplicationStatus | "ALL"
  >("ALL");
  const [sortBy, setSortBy] = useState<"ai_match_score" | "applied_at">(
    "ai_match_score"
  );
  const [selectedApplicationId, setSelectedApplicationId] = useState<
    string | null
  >(null);
  const [editJobModalOpen, setEditJobModalOpen] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const applicantsQuery = useQuery({
    queryKey: ["employer-job-applicants", jobId, statusFilter, sortBy],
    queryFn: () =>
      employerAtsApi.listJobApplicants({
        jobId,
        status: statusFilter,
        sortBy,
        limit: 50,
        offset: 0,
      }),
  });

  const jobMetaQuery = useQuery({
    queryKey: ["employer-job-meta", jobId],
    queryFn: async () => {
      const res = await employerJobsApi.listJobs("ALL", 50, 0);
      return (
        (res.items.find((j) => j.id === jobId) as EmployerJobItem | undefined) ??
        null
      );
    },
  });

  const quickTransitionMutation = useMutation({
    mutationFn: ({
      applicationId,
      newStatus,
      candidateName,
    }: {
      applicationId: string;
      newStatus: Extract<
        AtsStageTransitionPayload["new_status"],
        "SHORTLISTED" | "REJECTED"
      >;
      candidateName: string;
    }) =>
      employerAtsApi
        .transitionStage(applicationId, {
          new_status: newStatus,
          candidate_visible_note:
            newStatus === "SHORTLISTED"
              ? "Shortlisted for next hiring round"
              : null,
        })
        .then((res) => ({ res, candidateName })),
    onSuccess: ({ res, candidateName }) => {
      queryClient.invalidateQueries({
        queryKey: ["employer-job-applicants", jobId],
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-applicant-detail", res.application_id],
      });
      setToast({
        type: "success",
        title: "Candidate Stage Updated",
        message: `${candidateName} moved to ${res.status.replaceAll("_", " ")}.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Stage Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const applicants = applicantsQuery.data?.items ?? [];

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {/* Top Role & Pipeline Controls */}
        <div className="animate-auth-enter rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <Link
                href="/employer/jobs"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#041E42]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#B28336]" />
                <span>Back to Open Roles</span>
              </Link>
              <h1 className="mt-2 truncate text-xl font-semibold text-[#041E42] sm:text-2xl">
                {applicantsQuery.data?.job_title ||
                  jobMetaQuery.data?.job_title ||
                  "Applicants Pipeline"}{" "}
                <span className="text-base font-medium text-[#9A6F26]">
                  ({applicantsQuery.data?.total ?? 0})
                </span>
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Review ranked applicants, inspect full candidate profiles &amp; resumes, and move candidates across hiring stages.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    viewMode === "table"
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Tabular</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    viewMode === "cards"
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Cards</span>
                </button>
              </div>

              {jobMetaQuery.data && (
                <button
                  type="button"
                  onClick={() => setEditJobModalOpen(true)}
                  className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Role</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {STAGE_FILTERS.map((f) => {
                const active = statusFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setStatusFilter(f.key)}
                    className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#041E42] text-white"
                        : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <label
                htmlFor="ats-sort"
                className="text-xs font-medium text-slate-500"
              >
                Sort by:
              </label>
              <select
                id="ats-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "ai_match_score" | "applied_at")
                }
                className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42]"
              >
                <option value="ai_match_score">Highest Match Score</option>
                <option value="applied_at">Most Recently Applied</option>
              </select>
            </div>
          </div>
        </div>

        {/* Applicants Content */}
        {applicantsQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : applicants.length === 0 ? (
          <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Users className="mx-auto h-10 w-10 text-[#B28336]" />
            <h2 className="mt-3 text-base font-semibold text-[#041E42]">
              No applicants in this stage
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Try switching stage filter tabs or share your active role link with candidates.
            </p>
          </div>
        ) : (
          <>
            {/* Refined Tabular View (md+ when viewMode === "table") */}
            {viewMode === "table" && (
              <div className="animate-auth-enter hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_4px_0_0_rgba(4,30,66,0.06)] md:block">
                <table className="w-full min-w-[980px] table-fixed border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                      <th className="w-[23%] py-3 pr-3 pl-5 align-middle">
                        Candidate
                      </th>
                      <th className="w-[21%] px-3 py-3 align-middle">
                        Match &amp; Fit
                      </th>
                      <th className="w-[15%] px-3 py-3 align-middle">
                        Experience &amp; CTC
                      </th>
                      <th className="w-[18%] px-3 py-3 align-middle">
                        Skills &amp; CV
                      </th>
                      <th className="w-[9%] px-2 py-3 align-middle">
                        Stage
                      </th>
                      <th className="w-[14%] py-3 pr-5 pl-2 text-right align-middle">
                        ATS Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applicants.map((item) => {
                      const { candidate: cand } = item;
                      const canShortlist = ![
                        "SHORTLISTED",
                        "INTERVIEW_SCHEDULED",
                        "OFFERED",
                        "HIRED",
                        "WITHDRAWN",
                      ].includes(item.status);
                      const canReject = ![
                        "REJECTED",
                        "HIRED",
                        "WITHDRAWN",
                      ].includes(item.status);

                      return (
                        <tr
                          key={item.application_id}
                          onClick={() =>
                            setSelectedApplicationId(item.application_id)
                          }
                          className="cursor-pointer transition-colors hover:bg-[#FBF7F0]/55"
                        >
                          {/* Candidate */}
                          <td className="py-3.5 pr-3 pl-5 align-top">
                            <p className="truncate font-semibold text-[#041E42]">
                              {cand.full_name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                              {cand.headline ||
                                cand.latest_role ||
                                "Job Seeker"}
                            </p>
                            {cand.current_city && (
                              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                                <MapPin className="h-3 w-3 shrink-0 text-[#B28336]" />
                                <span className="truncate">
                                  {cand.current_city}
                                </span>
                              </p>
                            )}
                          </td>

                          {/* Match & Fit */}
                          <td className="px-3 py-3.5 align-top">
                            {item.ai_match_score !== null &&
                            item.ai_match_score !== undefined ? (
                              <span className="inline-flex rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-semibold text-[#C69749]">
                                {item.ai_match_score}% Match
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                            {item.ai_match_summary && (
                              <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-slate-600">
                                {item.ai_match_summary}
                              </p>
                            )}
                          </td>

                          {/* Experience & CTC */}
                          <td className="px-3 py-3.5 align-top text-xs text-slate-700">
                            <div className="space-y-1">
                              <p className="flex items-center gap-1.5 font-medium text-[#041E42]">
                                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                                <span className="truncate">
                                  {cand.total_experience_label}
                                </span>
                              </p>
                              {cand.expected_ctc_lpa !== null &&
                                cand.expected_ctc_lpa !== undefined && (
                                  <p className="flex items-center gap-1.5 text-slate-600">
                                    <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                                    <span className="truncate">
                                      Exp: {cand.expected_ctc_lpa} LPA
                                    </span>
                                  </p>
                                )}
                              {cand.notice_period_days !== null &&
                                cand.notice_period_days !== undefined && (
                                  <p className="flex items-center gap-1.5 text-slate-500">
                                    <Clock className="h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">
                                      {cand.notice_period_days === 0
                                        ? "Immediate"
                                        : `${cand.notice_period_days}d notice`}
                                    </span>
                                  </p>
                                )}
                            </div>
                          </td>

                          {/* Skills & CV */}
                          <td className="px-3 py-3.5 align-top text-xs">
                            <div className="space-y-1.5">
                              {cand.skills.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1">
                                  {cand.skills.slice(0, 2).map((sk) => (
                                    <span
                                      key={sk}
                                      className="rounded-md border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                    >
                                      {sk}
                                    </span>
                                  ))}
                                  {cand.skills.length > 2 && (
                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">
                                      +{cand.skills.length - 2}
                                    </span>
                                  )}
                                </div>
                              )}
                              {cand.cv_filename && (
                                <p className="flex items-center gap-1.5 font-medium text-[#041E42]">
                                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                                  <span className="truncate">
                                    {cand.cv_filename}
                                  </span>
                                </p>
                              )}
                            </div>
                          </td>

                          {/* Stage */}
                          <td className="px-2 py-3.5 align-top">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                                BADGE_STYLE[item.status]
                              }`}
                            >
                              {item.status.replaceAll("_", " ")}
                            </span>
                          </td>

                          {/* Aligned ATS Actions */}
                          <td
                            onClick={(e) => e.stopPropagation()}
                            className="py-3.5 pr-5 pl-2 text-right align-top"
                          >
                            <div className="flex flex-col items-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedApplicationId(item.application_id)
                                }
                                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#041E42] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                              >
                                <Eye className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                                <span className="truncate">Full Profile</span>
                              </button>

                              <div className="flex w-full items-center justify-end gap-1">
                                {canShortlist && (
                                  <button
                                    type="button"
                                    disabled={quickTransitionMutation.isPending}
                                    onClick={() =>
                                      quickTransitionMutation.mutate({
                                        applicationId: item.application_id,
                                        newStatus: "SHORTLISTED",
                                        candidateName: cand.full_name,
                                      })
                                    }
                                    title="Shortlist candidate"
                                    className="inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#C69749] bg-white px-2 py-1 text-[11px] font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                                  >
                                    <UserCheck className="h-3 w-3 shrink-0" />
                                    <span className="truncate">Shortlist</span>
                                  </button>
                                )}

                                {item.status !== "WITHDRAWN" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedApplicationId(
                                        item.application_id
                                      )
                                    }
                                    title="Schedule interview or update stage"
                                    className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white p-1.5 text-[#041E42] transition-colors hover:bg-slate-50"
                                  >
                                    <Calendar className="h-3.5 w-3.5 text-[#B28336]" />
                                  </button>
                                )}

                                {canReject && (
                                  <button
                                    type="button"
                                    disabled={quickTransitionMutation.isPending}
                                    onClick={() =>
                                      quickTransitionMutation.mutate({
                                        applicationId: item.application_id,
                                        newStatus: "REJECTED",
                                        candidateName: cand.full_name,
                                      })
                                    }
                                    title="Reject application"
                                    className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-red-600 transition-colors hover:bg-red-50"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Adaptive Cards View (always on mobile < md, or when viewMode === "cards") */}
            <div
              className={`grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 ${
                viewMode === "table" ? "md:hidden" : ""
              }`}
            >
              {applicants.map((item) => {
                const { candidate: cand } = item;
                const canShortlist = ![
                  "SHORTLISTED",
                  "INTERVIEW_SCHEDULED",
                  "OFFERED",
                  "HIRED",
                  "WITHDRAWN",
                ].includes(item.status);
                const canReject = ![
                  "REJECTED",
                  "HIRED",
                  "WITHDRAWN",
                ].includes(item.status);

                return (
                  <article
                    key={item.application_id}
                    onClick={() =>
                      setSelectedApplicationId(item.application_id)
                    }
                    className="flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] hover:shadow-md"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            BADGE_STYLE[item.status]
                          }`}
                        >
                          {item.status.replaceAll("_", " ")}
                        </span>
                        {item.ai_match_score !== null &&
                          item.ai_match_score !== undefined && (
                            <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-semibold text-[#C69749]">
                              {item.ai_match_score}% Match
                            </span>
                          )}
                      </div>

                      <h2 className="mt-2.5 text-base font-semibold text-[#041E42]">
                        {cand.full_name}
                      </h2>
                      <p className="line-clamp-1 text-xs text-slate-600">
                        {cand.headline || cand.latest_role || "Job Seeker"}
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>{cand.total_experience_label}</span>
                          {cand.current_city && (
                            <span>· {cand.current_city}</span>
                          )}
                        </p>
                        {cand.expected_ctc_lpa !== null &&
                          cand.expected_ctc_lpa !== undefined && (
                            <p className="flex items-center gap-1.5 font-medium text-[#041E42]">
                              <IndianRupee className="h-3.5 w-3.5 text-[#B28336]" />
                              <span>Expected: {cand.expected_ctc_lpa} LPA</span>
                            </p>
                          )}
                      </div>

                      {item.ai_match_summary && (
                        <p className="mt-3 line-clamp-2 rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] px-3 py-2 text-xs text-[#041E42]">
                          {item.ai_match_summary}
                        </p>
                      )}
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 space-y-2 border-t border-slate-100 pt-3.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedApplicationId(item.application_id)
                        }
                        className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>Full Profile &amp; Stage</span>
                      </button>

                      <div className="grid grid-cols-2 gap-1.5">
                        {canShortlist && (
                          <button
                            type="button"
                            disabled={quickTransitionMutation.isPending}
                            onClick={() =>
                              quickTransitionMutation.mutate({
                                applicationId: item.application_id,
                                newStatus: "SHORTLISTED",
                                candidateName: cand.full_name,
                              })
                            }
                            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#C69749] bg-white px-2.5 py-1.5 text-xs font-medium text-[#9A6F26] hover:bg-[#FBF7F0]"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Shortlist</span>
                          </button>
                        )}
                        {canReject && (
                          <button
                            type="button"
                            disabled={quickTransitionMutation.isPending}
                            onClick={() =>
                              quickTransitionMutation.mutate({
                                applicationId: item.application_id,
                                newStatus: "REJECTED",
                                candidateName: cand.full_name,
                              })
                            }
                            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      <ApplicantReviewModal
        applicationId={selectedApplicationId}
        jobId={jobId}
        onClose={() => setSelectedApplicationId(null)}
        onStageUpdated={(toastPayload) => {
          setToast(toastPayload);
          queryClient.invalidateQueries({
            queryKey: ["employer-job-applicants", jobId],
          });
        }}
      />

      <JobEditorModal
        isOpen={editJobModalOpen}
        editingJob={jobMetaQuery.data ?? null}
        accountType={activeCompany?.account_type ?? "DIRECT_EMPLOYER"}
        organisationName={activeCompany?.company_name ?? "Works24 Partner"}
        onClose={() => setEditJobModalOpen(false)}
        onSaved={(toastPayload) => {
          setToast(toastPayload);
          queryClient.invalidateQueries({
            queryKey: ["employer-job-meta", jobId],
          });
          queryClient.invalidateQueries({
            queryKey: ["employer-job-applicants", jobId],
          });
        }}
      />
    </EmployerShell>
  );
}

function ResolvedApplicantsPipeline({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = use(params);
  return <JobApplicantsPipelineView jobId={jobId} />;
}

export default function JobApplicantsPipelinePage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] text-sm font-medium text-[#041E42]">
          Loading applicants...
        </div>
      }
    >
      <ResolvedApplicantsPipeline params={params} />
    </Suspense>
  );
}