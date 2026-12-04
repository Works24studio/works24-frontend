"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  Edit3,
  Eye,
  IndianRupee,
  MapPin,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";
import type { EmployerJobItem, EmployerJobStatus } from "@/types/employer-jobs";

type LifecycleTargetStatus = "PAUSED" | "PUBLISHED" | "CLOSED";

const STATUS_TABS: Array<{ key: EmployerJobStatus | "ALL"; label: string }> = [
  { key: "ALL", label: "All Jobs" },
  { key: "PUBLISHED", label: "Active / Live" },
  { key: "PENDING_REVIEW", label: "Pending Review" },
  { key: "DRAFT", label: "Drafts" },
  { key: "PAUSED", label: "Paused" },
  { key: "CLOSED", label: "Closed" },
];

const JOB_STATUS_BADGE: Record<EmployerJobStatus, string> = {
  PUBLISHED: "bg-emerald-600 text-white",
  PENDING_REVIEW: "bg-amber-500 text-[#041E42]",
  DRAFT: "bg-slate-600 text-white",
  PAUSED: "bg-sky-700 text-white",
  CLOSED: "bg-slate-800 text-white",
  EXPIRED: "bg-slate-500 text-white",
  REJECTED: "bg-red-600 text-white",
};

export default function EmployerJobsDashboardPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const [statusTab, setStatusTab] = useState<EmployerJobStatus | "ALL">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<EmployerJobItem | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const jobsQuery = useQuery({
    queryKey: ["employer-jobs", activeCompanyId, statusTab],
    queryFn: () => employerJobsApi.listJobs(statusTab, 50, 0),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      jobId,
      newStatus,
    }: {
      jobId: string;
      newStatus: LifecycleTargetStatus;
    }) =>
      employerJobsApi.updateLifecycleStatus(
        jobId,
        newStatus as "PAUSED" | "CLOSED"
      ),
    onSuccess: (updated) => {
      setToast({
        type: "success",
        title: "Job Status Updated",
        message: `"${updated.job_title}" is now ${updated.status.replaceAll("_", " ")}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Status Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const handleLifecycleChange = (
    jobId: string,
    newStatus: LifecycleTargetStatus
  ) => {
    statusMutation.mutate({ jobId, newStatus });
  };

  const allJobs = jobsQuery.data?.items ?? [];
  const filteredJobs = allJobs.filter((j) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      j.job_title.toLowerCase().includes(q) ||
      (j.job_location ?? "").toLowerCase().includes(q) ||
      (j.client_name ?? "").toLowerCase().includes(q) ||
      j.target_skills.some((s) => s.toLowerCase().includes(q))
    );
  });

  const totalApplicants = allJobs.reduce(
    (sum, j) => sum + (j.applications_count || 0),
    0
  );
  const liveCount = allJobs.filter((j) => j.status === "PUBLISHED").length;
  const pendingCount = allJobs.filter((j) => j.status === "PENDING_REVIEW").length;

  const openCreatePopup = () => {
    setEditingJob(null);
    setEditorOpen(true);
  };

  const openEditPopup = (job: EmployerJobItem) => {
    setEditingJob(job);
    setEditorOpen(true);
  };

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
              Recruiter Job Command Center
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Create, edit, pause, or close job postings and review ranked applicant pipelines
            </p>
          </div>

          <button
            type="button"
            onClick={openCreatePopup}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-3 text-xs font-extrabold text-white shadow-md shadow-[#041E42]/15 transition hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#C69749]" />
            <span>
              {activeCompany?.account_type === "RECRUITMENT_AGENCY"
                ? "Post Client Vacancy"
                : "Post a Job"}
            </span>
          </button>
        </div>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
              Total Roles
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#041E42]">
              {jobsQuery.data?.total ?? allJobs.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
              Live / Published
            </p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-700">
              {liveCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
              Pending Review
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#C69749]">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:text-[11px]">
              Total Applicants
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#041E42]">
              {totalApplicants}
            </p>
          </div>
        </section>

        <div className="space-y-3 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusTab(tab.key)}
                  className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    active
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "bg-slate-200/80 text-slate-800 hover:bg-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search jobs by title, city, skill, or client name..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2.5 pr-4 pl-10 text-sm text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {jobsQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
              No job postings in this view
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Create your first job opening or switch filter tabs to view drafts and archived roles.
            </p>
            <button
              type="button"
              onClick={openCreatePopup}
              className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              Post a Job
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map((job) => (
              <article
                key={job.id}
                className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 hover:border-[#041E42]/40 sm:p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                        {job.job_title}
                      </h2>
                      <span
                        className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                          JOB_STATUS_BADGE[job.status]
                        }`}
                      >
                        {job.status.replaceAll("_", " ")}
                      </span>
                      {job.is_client_confidential && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#041E42]">
                          <ShieldCheck className="h-3 w-3 text-[#C69749]" />
                          Confidential Client
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600">
                      {job.client_name && (
                        <span className="inline-flex items-center gap-1 font-bold text-[#041E42]">
                          <Building2 className="h-3.5 w-3.5 text-[#C69749]" />
                          Client: {job.client_name}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {job.job_location || "India"} ({job.workplace_type})
                      </span>
                      {job.salary_min_lpa != null &&
                        job.salary_max_lpa != null && (
                          <span className="inline-flex items-center gap-1 font-bold text-[#041E42]">
                            <IndianRupee className="h-3.5 w-3.5 text-[#C69749]" />
                            {job.salary_min_lpa}–{job.salary_max_lpa} LPA
                          </span>
                        )}
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Eye className="h-3.5 w-3.5" />
                        {job.views_count} views
                      </span>
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#041E42]">
                        <Users className="h-3.5 w-3.5 text-[#C69749]" />
                        {job.applications_count} applicants
                      </span>
                    </div>

                    {job.moderation_notes && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700">
                        Moderation note: {job.moderation_notes}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:shrink-0 lg:items-center">
                    <Link
                      href={`/employer/jobs/${job.id}/applicants`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
                    >
                      <Users className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Applicants ({job.applications_count})</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => openEditPopup(job)}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-3.5 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:bg-[#B28336] sm:w-auto"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    {job.status === "PUBLISHED" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleLifecycleChange(job.id, "PAUSED")
                        }
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900 sm:w-auto"
                      >
                        <PauseCircle className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>Pause</span>
                      </button>
                    )}

                    {job.status === "PAUSED" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleLifecycleChange(job.id, "PUBLISHED")
                        }
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-emerald-700 sm:w-auto"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>Resume</span>
                      </button>
                    )}

                    {job.status !== "CLOSED" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleLifecycleChange(job.id, "CLOSED")
                        }
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-red-700 sm:w-auto"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Close</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <JobEditorModal
        isOpen={editorOpen}
        editingJob={editingJob}
        accountType={activeCompany?.account_type ?? "DIRECT_EMPLOYER"}
        organisationName={activeCompany?.company_name ?? "Works24 Partner"}
        onClose={() => setEditorOpen(false)}
        onSaved={(toastPayload) => setToast(toastPayload)}
      />
    </EmployerShell>
  );
}