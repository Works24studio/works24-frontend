"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Briefcase,
  Clock,
  Edit3,
  FileText,
  IndianRupee,
  MapPin,
  Users,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { ApplicantReviewModal } from "@/components/employer/applicant-review-modal";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { employerAtsApi } from "@/lib/api/ats";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { useAuthStore } from "@/store/auth-store";
import type { AtsApplicationStatus } from "@/types/ats";
import type { EmployerJobItem } from "@/types/employer-jobs";

const STAGE_FILTERS: Array<{ key: AtsApplicationStatus | "ALL"; label: string }> = [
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
  APPLIED: "bg-slate-800 text-white",
  VIEWED: "bg-sky-700 text-white",
  SHORTLISTED: "bg-[#C69749] text-[#041E42]",
  INTERVIEW_SCHEDULED: "bg-[#041E42] text-[#C69749]",
  OFFERED: "bg-emerald-600 text-white",
  HIRED: "bg-emerald-700 text-white",
  REJECTED: "bg-red-600 text-white",
  WITHDRAWN: "bg-slate-500 text-white",
};

function JobApplicantsPipelineView({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const [statusFilter, setStatusFilter] = useState<AtsApplicationStatus | "ALL">(
    "ALL"
  );
  const [sortBy, setSortBy] = useState<"ai_match_score" | "applied_at">(
    "ai_match_score"
  );
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(
    null
  );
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

  const applicants = applicantsQuery.data?.items ?? [];

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link
                href="/employer/jobs"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#041E42]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to All Jobs</span>
              </Link>
              <h1 className="mt-2 text-xl font-extrabold text-[#041E42] sm:text-2xl">
                {applicantsQuery.data?.job_title ||
                  jobMetaQuery.data?.job_title ||
                  "Applicants Pipeline"}{" "}
                <span className="text-base font-bold text-slate-500">
                  ({applicantsQuery.data?.total ?? 0})
                </span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {jobMetaQuery.data && (
                <button
                  type="button"
                  onClick={() => setEditJobModalOpen(true)}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] sm:w-auto"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit Job Details</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {STAGE_FILTERS.map((f) => {
                const active = statusFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setStatusFilter(f.key)}
                    className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? "bg-[#041E42] text-white"
                        : "bg-slate-200/80 text-slate-800 hover:bg-slate-300"
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="ats-sort"
                className="text-xs font-bold text-slate-500"
              >
                Sort by:
              </label>
              <select
                id="ats-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "ai_match_score" | "applied_at")
                }
                className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-extrabold text-[#041E42]"
              >
                <option value="ai_match_score">Highest Match Score</option>
                <option value="applied_at">Most Recently Applied</option>
              </select>
            </div>
          </div>
        </div>

        {applicantsQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : applicants.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
              No applicants in this stage
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Try switching stage filter tabs or share your active job link with candidates.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {applicants.map((item) => {
              const { candidate: cand } = item;
              return (
                <article
                  key={item.application_id}
                  onClick={() => setSelectedApplicationId(item.application_id)}
                  className="cursor-pointer rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#041E42]/45 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                          {cand.full_name}
                        </h2>
                        <span
                          className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                            BADGE_STYLE[item.status]
                          }`}
                        >
                          {item.status.replaceAll("_", " ")}
                        </span>
                        {item.ai_match_score !== null &&
                          item.ai_match_score !== undefined && (
                            <span className="rounded-full bg-[#041E42] px-3 py-0.5 text-xs font-extrabold text-[#C69749]">
                              {item.ai_match_score}% Match
                            </span>
                          )}
                      </div>

                      <p className="mt-1 text-xs font-semibold text-slate-600 sm:text-sm">
                        {cand.headline || cand.latest_role || "Job Seeker"}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                          {cand.total_experience_label}
                        </span>
                        {cand.current_city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {cand.current_city}
                          </span>
                        )}
                        {cand.expected_ctc_lpa !== null &&
                          cand.expected_ctc_lpa !== undefined && (
                            <span className="inline-flex items-center gap-1 font-bold text-[#041E42]">
                              <IndianRupee className="h-3.5 w-3.5 text-[#C69749]" />
                              Exp: {cand.expected_ctc_lpa} LPA
                            </span>
                          )}
                        {cand.notice_period_days !== null &&
                          cand.notice_period_days !== undefined && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <Clock className="h-3.5 w-3.5" />
                              {cand.notice_period_days === 0
                                ? "Immediate Joiner"
                                : `${cand.notice_period_days}d notice`}
                            </span>
                          )}
                        {cand.cv_filename && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#041E42]">
                            <FileText className="h-3.5 w-3.5 text-[#C69749]" />
                            {cand.cv_filename}
                          </span>
                        )}
                      </div>

                      {item.ai_match_summary && (
                        <p className="mt-3 rounded-xl bg-[#FBF7F0] px-3.5 py-2 text-xs font-semibold text-[#041E42]">
                          {item.ai_match_summary}
                        </p>
                      )}

                      {cand.skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {cand.skills.slice(0, 7).map((sk) => (
                            <span
                              key={sk}
                              className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 text-[11px] font-bold text-slate-700"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedApplicationId(item.application_id);
                      }}
                      className="w-full cursor-pointer rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] lg:w-auto"
                    >
                      Review &amp; Action
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ApplicantReviewModal
        applicationId={selectedApplicationId}
        jobId={jobId}
        onClose={() => setSelectedApplicationId(null)}
        onStageUpdated={(toastPayload) => setToast(toastPayload)}
      />

      <JobEditorModal
        isOpen={editJobModalOpen}
        editingJob={jobMetaQuery.data ?? null}
        accountType={activeCompany?.account_type ?? "DIRECT_EMPLOYER"}
        organisationName={activeCompany?.company_name ?? "Works24 Partner"}
        onClose={() => setEditJobModalOpen(false)}
        onSaved={(toastPayload) => {
          setToast(toastPayload);
          queryClient.invalidateQueries({ queryKey: ["employer-job-meta", jobId] });
          queryClient.invalidateQueries({ queryKey: ["employer-job-applicants", jobId] });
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
        <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9] text-sm font-semibold text-[#041E42]">
          Loading applicants pipeline...
        </div>
      }
    >
      <ResolvedApplicantsPipeline params={params} />
    </Suspense>
  );
}