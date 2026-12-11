"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  LayoutGrid,
  MapPin,
  MessageSquareText,
  Search,
  Table2,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { ApplicantReviewModal } from "@/components/employer/applicant-review-modal";
import { employerAtsApi } from "@/lib/api/ats";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import {
  extractApiErrorMessage,
  isBillingPaymentRequiredError,
} from "@/lib/api/client";
import {
  downloadFormattedAtsExcel,
  type AtsExportRow,
} from "@/lib/utils/ats-excel-export";
import { useAuthStore } from "@/store/auth-store";
import type {
  AtsApplicantItem,
  AtsApplicationStatus,
  AtsStageTransitionPayload,
} from "@/types/ats";

type ViewMode = "table" | "cards";

const STAGE_FILTERS: Array<{
  key: AtsApplicationStatus | "ALL";
  label: string;
}> = [
  { key: "ALL", label: "All Applicants" },
  { key: "APPLIED", label: "New / Applied" },
  { key: "VIEWED", label: "Viewed" },
  { key: "SHORTLISTED", label: "Shortlisted" },
  { key: "INTERVIEW_SCHEDULED", label: "Interview" },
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

interface EnrichedApplicantRow {
  applicant: AtsApplicantItem;
  jobId: string;
  jobTitle: string;
}

export default function EmployerApplicantsHubPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const [selectedJobId, setSelectedJobId] = useState<string>("ALL");
  const [stageFilter, setStageFilter] = useState<AtsApplicationStatus | "ALL">(
    "ALL"
  );
  const [sortBy, setSortBy] = useState<"ai_match_score" | "applied_at">(
    "ai_match_score"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [billingLockMessage, setBillingLockMessage] = useState<string | null>(
    null
  );

  const [reviewTarget, setReviewTarget] = useState<{
    applicationId: string;
    jobId: string;
    initialStage?: AtsStageTransitionPayload["new_status"];
  } | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const jobsQuery = useQuery({
    queryKey: ["employer-jobs", activeCompanyId, "ALL"],
    queryFn: () => employerJobsApi.listJobs("ALL", 50, 0),
  });

  const jobs = jobsQuery.data?.items ?? [];
  const activeJobsToFetch = useMemo(() => {
    if (selectedJobId !== "ALL") {
      return jobs.filter((j) => j.id === selectedJobId);
    }
    return jobs.filter(
      (j) => (j.applications_count ?? 0) > 0 || j.status === "PUBLISHED"
    );
  }, [jobs, selectedJobId]);

  const applicantQueries = useQueries({
    queries: activeJobsToFetch.map((job) => ({
      queryKey: ["employer-all-applicants-hub", job.id, stageFilter, sortBy],
      queryFn: () =>
        employerAtsApi.listJobApplicants({
          jobId: job.id,
          status: stageFilter,
          sortBy,
          limit: 50,
          offset: 0,
        }),
      enabled: Boolean(job.id),
    })),
  });

  const isLoadingApplicants =
    jobsQuery.isLoading || applicantQueries.some((q) => q.isLoading);

  const rows: EnrichedApplicantRow[] = useMemo(() => {
    const merged: EnrichedApplicantRow[] = [];
    applicantQueries.forEach((q, idx) => {
      const job = activeJobsToFetch[idx];
      if (!job || !q.data?.items) return;
      q.data.items.forEach((item) => {
        merged.push({
          applicant: item,
          jobId: job.id,
          jobTitle: q.data.job_title || job.job_title,
        });
      });
    });

    const queryText = searchTerm.trim().toLowerCase();
    const filtered = queryText
      ? merged.filter(({ applicant, jobTitle }) => {
          const c = applicant.candidate;
          return (
            c.full_name.toLowerCase().includes(queryText) ||
            c.email.toLowerCase().includes(queryText) ||
            (c.current_city ?? "").toLowerCase().includes(queryText) ||
            jobTitle.toLowerCase().includes(queryText) ||
            c.skills.some((s) => s.toLowerCase().includes(queryText))
          );
        })
      : merged;

    return filtered.sort((a, b) => {
      if (sortBy === "ai_match_score") {
        return (
          (b.applicant.ai_match_score ?? -1) -
          (a.applicant.ai_match_score ?? -1)
        );
      }
      return (
        new Date(b.applicant.applied_at).getTime() -
        new Date(a.applicant.applied_at).getTime()
      );
    });
  }, [applicantQueries, activeJobsToFetch, searchTerm, sortBy]);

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
              ? "Shortlisted by hiring team for next steps."
              : null,
        })
        .then((res) => ({ res, candidateName })),
    onSuccess: ({ res, candidateName }) => {
      setBillingLockMessage(null);
      queryClient.invalidateQueries({
        queryKey: ["employer-all-applicants-hub"],
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-job-applicants"],
      });
      setToast({
        type: "success",
        title: "Applicant Stage Updated",
        message: `${candidateName} moved to ${res.status.replaceAll("_", " ")}.`,
      });
    },
    onError: (err) => {
      if (isBillingPaymentRequiredError(err)) {
        setBillingLockMessage(err.message);
        queryClient.invalidateQueries({
          queryKey: ["platform-billing-status"],
        });
      }
      setToast({
        type: "error",
        title: isBillingPaymentRequiredError(err)
          ? "Active Plan Required"
          : "Update Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const handleExcelDownload = () => {
    if (rows.length === 0) {
      setToast({
        type: "error",
        title: "No Records to Export",
        message: "Adjust your role or stage filter before exporting to Excel.",
      });
      return;
    }

    const scopeLabel =
      selectedJobId === "ALL"
        ? "All Open Roles"
        : jobs.find((j) => j.id === selectedJobId)?.job_title || "Selected Role";

    const exportPayload: AtsExportRow[] = rows.map((r) => ({
      applicant: r.applicant,
      jobTitle: r.jobTitle,
    }));

    downloadFormattedAtsExcel({
      rows: exportPayload,
      scopeLabel,
      organisationName: activeCompany?.company_name || "Works24 Partner",
    });

    setToast({
      type: "success",
      title: "Formatted Excel Downloaded",
      message: `Exported ${rows.length} applicant record${rows.length === 1 ? "" : "s"} with single-line formatting.`,
    });
  };

  const shortlistedCount = rows.filter((r) =>
    ["SHORTLISTED", "INTERVIEW_SCHEDULED", "OFFERED", "HIRED"].includes(
      r.applicant.status
    )
  ).length;
  const interviewsCount = rows.filter(
    (r) => r.applicant.status === "INTERVIEW_SCHEDULED"
  ).length;
  const newUnreviewedCount = rows.filter(
    (r) => r.applicant.status === "APPLIED"
  ).length;

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {billingLockMessage && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] px-5 py-3.5 text-xs text-[#041E42] sm:text-sm">
            <span>
              <strong>Plan Required:</strong> {billingLockMessage}
            </span>
            <Link
              href="/pricing"
              className="inline-flex shrink-0 items-center rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
            >
              Choose Plan
            </Link>
          </div>
        )}

        <div className="animate-auth-enter flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              Dedicated ATS &amp; Candidate Response Desk
            </span>
            <h1 className="mt-1.5 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Applicants Pipeline &amp; Responses
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Screen ranked applicants across your roles, send responses or
              interview invites, and download clean Excel sheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExcelDownload}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-medium text-[#041E42] transition-colors hover:bg-[#C69749] hover:text-white sm:text-sm"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#9A6F26]" />
              <span>Export Formatted Excel</span>
            </button>

            <Link
              href="/employer/jobs"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] sm:text-sm"
            >
              <Briefcase className="h-4 w-4 text-[#C69749]" />
              <span>Manage Roles</span>
            </Link>
          </div>
        </div>

        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Visible Applicants
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
              {rows.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Matching active filter</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              New / Unreviewed
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] tabular-nums sm:text-3xl">
              {newUnreviewedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Awaiting first review</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Shortlisted &amp; Beyond
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums sm:text-3xl">
              {shortlistedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Active hiring funnel</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Interviews Scheduled
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
              {interviewsCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Invites dispatched</p>
          </div>
        </section>

        <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
            <div className="md:col-span-4">
              <label
                htmlFor="ats-role-select"
                className="block text-[11px] font-medium text-slate-500"
              >
                Filter by Job Mandate
              </label>
              <select
                id="ats-role-select"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none sm:text-sm"
              >
                <option value="ALL">All Open Roles ({jobs.length})</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.job_title} ({j.applications_count ?? 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="ats-candidate-search"
                className="block text-[11px] font-medium text-slate-500"
              >
                Search Applicants
              </label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="ats-candidate-search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Name, email, city, skill, or role..."
                  className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-end justify-between gap-2 md:col-span-3 md:justify-end">
              <div className="min-w-0 flex-1 md:flex-initial">
                <label
                  htmlFor="ats-hub-sort"
                  className="block text-[11px] font-medium text-slate-500"
                >
                  Sort
                </label>
                <select
                  id="ats-hub-sort"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "ai_match_score" | "applied_at")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] focus:border-[#C69749] focus:outline-none"
                >
                  <option value="ai_match_score">Best AI Match Score</option>
                  <option value="applied_at">Latest Applied</option>
                </select>
              </div>

              <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-label="Tabular view"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === "table"
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5 text-[#C69749]" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  aria-label="Card view"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === "cards"
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-[#C69749]" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto border-t border-slate-100 pt-3 pb-1">
            {STAGE_FILTERS.map((f) => {
              const active = stageFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStageFilter(f.key)}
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
        </div>

        {isLoadingApplicants ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Users className="mx-auto h-10 w-10 text-[#B28336]" />
            <h2 className="mt-3 text-base font-semibold text-[#041E42]">
              No applicants match this filter
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Try selecting &ldquo;All Open Roles&rdquo; or resetting the ATS
              stage filter.
            </p>
          </div>
        ) : (
          <>
            {viewMode === "table" && (
              <div className="animate-auth-enter hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_4px_0_0_rgba(4,30,66,0.06)] md:block">
                <table className="w-full min-w-[1040px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <th className="py-3.5 pr-3 pl-5 align-middle">
                        Candidate
                      </th>
                      <th className="px-3 py-3.5 align-middle">
                        Role Applied
                      </th>
                      <th className="px-3 py-3.5 align-middle">
                        AI Match Score &amp; Skills
                      </th>
                      <th className="px-3 py-3.5 align-middle">
                        Exp, CTC &amp; Notice
                      </th>
                      <th className="w-36 px-3 py-3.5 text-center align-middle">
                        ATS Stage
                      </th>
                      <th className="w-44 py-3.5 pr-5 pl-3 text-right align-middle">
                        Response &amp; Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {rows.map(({ applicant: item, jobId, jobTitle }) => {
                      const cand = item.candidate;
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
                            setReviewTarget({
                              applicationId: item.application_id,
                              jobId,
                            })
                          }
                          className="cursor-pointer transition-colors hover:bg-[#FBF7F0]/55"
                        >
                          <td className="max-w-[220px] py-3.5 pr-3 pl-5 align-middle">
                            <p className="truncate font-semibold text-[#041E42]">
                              {cand.full_name}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-600">
                              {cand.headline || cand.latest_role || cand.email}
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

                          <td className="max-w-[200px] px-3 py-3.5 align-middle">
                            <p className="line-clamp-2 text-xs font-semibold text-[#041E42]">
                              {jobTitle}
                            </p>
                            {cand.cv_filename && (
                              <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                                <FileText className="h-3 w-3 shrink-0 text-[#B28336]" />
                                <span className="truncate">
                                  {cand.cv_filename}
                                </span>
                              </p>
                            )}
                          </td>

                          <td className="max-w-[210px] px-3 py-3.5 align-middle">
                            <div className="flex flex-col items-start gap-1">
                              {item.ai_match_score != null ? (
                                <span className="inline-flex whitespace-nowrap rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-semibold text-[#C69749] tabular-nums">
                                  {item.ai_match_score}% Match
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                              {cand.skills.length > 0 && (
                                <div className="mt-1 flex flex-wrap items-center gap-1">
                                  {cand.skills.slice(0, 2).map((sk) => (
                                    <span
                                      key={sk}
                                      className="max-w-[92px] truncate rounded-md border border-slate-200 bg-[#F6F7F9] px-1.5 py-0.5 text-[11px] font-medium text-slate-700"
                                    >
                                      {sk}
                                    </span>
                                  ))}
                                  {cand.skills.length > 2 && (
                                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500 tabular-nums">
                                      +{cand.skills.length - 2}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className="px-3 py-3.5 align-middle text-xs whitespace-nowrap text-slate-700">
                            <div className="space-y-1">
                              <p className="flex items-center gap-1.5 font-medium text-[#041E42]">
                                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                                <span>{cand.total_experience_label}</span>
                              </p>
                              {cand.expected_ctc_lpa != null && (
                                <p className="flex items-center gap-1.5 text-slate-600 tabular-nums">
                                  <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                                  <span>{cand.expected_ctc_lpa} LPA</span>
                                </p>
                              )}
                              {cand.notice_period_days != null && (
                                <p className="flex items-center gap-1.5 text-slate-500 tabular-nums">
                                  <Clock className="h-3.5 w-3.5 shrink-0" />
                                  <span>
                                    {cand.notice_period_days === 0
                                      ? "Immediate"
                                      : `${cand.notice_period_days}d notice`}
                                  </span>
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="px-3 py-3.5 text-center align-middle">
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                                BADGE_STYLE[item.status]
                              }`}
                            >
                              {item.status.replaceAll("_", " ")}
                            </span>
                          </td>

                          <td
                            onClick={(e) => e.stopPropagation()}
                            className="py-3.5 pr-5 pl-3 text-right align-middle"
                          >
                            <div className="ml-auto flex w-40 flex-col items-stretch gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setReviewTarget({
                                    applicationId: item.application_id,
                                    jobId,
                                  })
                                }
                                className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#041E42] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                              >
                                <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                                <span>Respond &amp; CV</span>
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
                                    title="Quick shortlist"
                                    className="inline-flex h-7 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#C69749] bg-white px-2 text-[11px] font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                                  >
                                    <UserCheck className="h-3 w-3 shrink-0" />
                                    <span>Shortlist</span>
                                  </button>
                                )}

                                {item.status !== "WITHDRAWN" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewTarget({
                                        applicationId: item.application_id,
                                        jobId,
                                        initialStage: "INTERVIEW_SCHEDULED",
                                      })
                                    }
                                    title="Schedule interview"
                                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-[#041E42] transition-colors hover:bg-slate-50"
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
                                    title="Decline application"
                                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition-colors hover:bg-red-50"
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

            <div
              className={`grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 ${
                viewMode === "table" ? "md:hidden" : ""
              }`}
            >
              {rows.map(({ applicant: item, jobId, jobTitle }) => {
                const cand = item.candidate;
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
                      setReviewTarget({
                        applicationId: item.application_id,
                        jobId,
                      })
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
                        {item.ai_match_score != null && (
                          <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-semibold text-[#C69749] tabular-nums">
                            {item.ai_match_score}% Fit
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2.5 truncate text-base font-semibold text-[#041E42]">
                        {cand.full_name}
                      </h2>
                      <p className="mt-0.5 truncate text-xs font-medium text-[#9A6F26]">
                        {jobTitle}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                        {cand.headline || cand.latest_role || cand.email}
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>{cand.total_experience_label}</span>
                          {cand.current_city && (
                            <span>· {cand.current_city}</span>
                          )}
                        </p>
                        {cand.expected_ctc_lpa != null && (
                          <p className="flex items-center gap-1.5 font-medium text-[#041E42]">
                            <IndianRupee className="h-3.5 w-3.5 text-[#B28336]" />
                            <span>Expected: {cand.expected_ctc_lpa} LPA</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mt-4 space-y-2 border-t border-slate-100 pt-3.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({
                            applicationId: item.application_id,
                            jobId,
                          })
                        }
                        className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>Respond &amp; Review CV</span>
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
                            <span>Decline</span>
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
        applicationId={reviewTarget?.applicationId ?? null}
        jobId={reviewTarget?.jobId ?? ""}
        initialStage={reviewTarget?.initialStage}
        onClose={() => setReviewTarget(null)}
        onStageUpdated={(toastPayload) => {
          setToast(toastPayload);
          queryClient.invalidateQueries({
            queryKey: ["employer-all-applicants-hub"],
          });
        }}
      />
    </EmployerShell>
  );
}