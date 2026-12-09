"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  FileEdit,
  IndianRupee,
  Info,
  LayoutGrid,
  MapPin,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  ShieldCheck,
  Table2,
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
type ViewMode = "grid" | "table";

const STATUS_TABS: Array<{ key: EmployerJobStatus | "ALL"; label: string }> = [
  { key: "ALL", label: "All Roles" },
  { key: "PUBLISHED", label: "Live" },
  { key: "PENDING_REVIEW", label: "Under Review" },
  { key: "DRAFT", label: "Saved Drafts" },
  { key: "PAUSED", label: "Paused" },
  { key: "CLOSED", label: "Closed" },
];

const JOB_STATUS_BADGE: Record<EmployerJobStatus, string> = {
  PUBLISHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  PENDING_REVIEW: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  DRAFT: "border-slate-300 bg-slate-100 text-slate-700",
  PAUSED: "border-sky-200 bg-sky-50 text-sky-800",
  CLOSED: "border-slate-200 bg-slate-100 text-slate-600",
  EXPIRED: "border-slate-200 bg-slate-100 text-slate-500",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
};

const JOB_STATUS_LABEL: Record<EmployerJobStatus, string> = {
  PUBLISHED: "Live Now",
  PENDING_REVIEW: "Under Review",
  DRAFT: "Saved Draft",
  PAUSED: "Paused",
  CLOSED: "Closed",
  EXPIRED: "Expired",
  REJECTED: "Needs Changes",
};

function getReviewerNoteStyle(status: EmployerJobStatus): {
  container: string;
  label: string;
  isApproved: boolean;
} {
  if (status === "PUBLISHED") {
    return {
      container: "border-emerald-200 bg-emerald-50/90 text-emerald-900",
      label: "Approved note",
      isApproved: true,
    };
  }
  if (status === "REJECTED") {
    return {
      container: "border-red-200 bg-red-50 text-red-800",
      label: "Action needed",
      isApproved: false,
    };
  }
  return {
    container: "border-[#C69749]/70 bg-[#FBF7F0] text-[#041E42]",
    label: "Reviewer note",
    isApproved: false,
  };
}

function getCompactActionHint(status: EmployerJobStatus): string {
  if (status === "PUBLISHED") {
    return "Live to job seekers · Pause hides new applications; Close ends hiring.";
  }
  if (status === "PAUSED") {
    return "Paused · Resume anytime to accept new applicants again.";
  }
  if (status === "PENDING_REVIEW") {
    return "In quality check · You can still edit details before it goes live.";
  }
  if (status === "DRAFT") {
    return "Saved draft · Edit and submit when ready to publish.";
  }
  return "Closed role · Past applicants remain accessible for review.";
}

export default function EmployerJobsDashboardPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const [statusTab, setStatusTab] = useState<EmployerJobStatus | "ALL">("ALL");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<EmployerJobItem | null>(null);
  const [pendingCloseJob, setPendingCloseJob] =
    useState<EmployerJobItem | null>(null);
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
    onSuccess: (updated, vars) => {
      const actionMessage =
        vars.newStatus === "PAUSED"
          ? `"${updated.job_title}" is paused. New applications are on hold.`
          : vars.newStatus === "CLOSED"
            ? `"${updated.job_title}" is now closed to new applicants.`
            : `"${updated.job_title}" is live again for candidates.`;

      setToast({
        type: "success",
        title: "Role Status Updated",
        message: actionMessage,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Could Not Update Role",
        message: extractApiErrorMessage(err),
      }),
  });

  const handleLifecycleChange = (
    job: EmployerJobItem,
    newStatus: LifecycleTargetStatus
  ) => {
    if (newStatus === "CLOSED") {
      setPendingCloseJob(job);
      return;
    }
    statusMutation.mutate({ jobId: job.id, newStatus });
  };

  const confirmCloseJob = () => {
    if (!pendingCloseJob) return;
    const target = pendingCloseJob;
    setPendingCloseJob(null);
    statusMutation.mutate({ jobId: target.id, newStatus: "CLOSED" });
  };

  const allJobs = jobsQuery.data?.items ?? [];
  const draftJobs = allJobs.filter((j) => j.status === "DRAFT");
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
  const pendingCount = allJobs.filter(
    (j) => j.status === "PENDING_REVIEW"
  ).length;
  const draftCount = draftJobs.length;

  const isAgency = activeCompany?.account_type === "RECRUITMENT_AGENCY";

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

      <div className="space-y-5">
        {/* Top Recruiter Header */}
        <div className="animate-auth-enter flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              {isAgency ? "Agency Hiring Desk" : "Employer Hiring Desk"}
            </span>
            <h1 className="mt-1.5 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Your Open Roles &amp; Applicants
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Manage postings, resume saved drafts, monitor applicant counts, and open candidate pipelines.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreatePopup}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:w-auto sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#C69749]" />
            <span>{isAgency ? "Post Client Role" : "Post a New Role"}</span>
          </button>
        </div>

        {/* Summary KPI Strip */}
        <section
          style={{ perspective: "1200px" }}
          className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">All Roles</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
              {jobsQuery.data?.total ?? allJobs.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {draftCount} saved draft{draftCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">Live Now</p>
            <p className="mt-1.5 text-2xl font-semibold text-emerald-700 sm:text-3xl">
              {liveCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Accepting applicants</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">Under Review</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] sm:text-3xl">
              {pendingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Quick quality check</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">Applicants</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
              {totalApplicants}
            </p>
            <p className="mt-1 text-xs text-slate-500">Ready for screening</p>
          </div>
        </section>

        {/* Dedicated Saved Drafts Quick-Access Section when drafts exist */}
        {draftCount > 0 && statusTab !== "DRAFT" && (
          <section className="rounded-2xl border border-[#C69749]/70 bg-[#FBF7F0] p-4 shadow-2xs sm:p-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <FileEdit className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#041E42] sm:text-base">
                    Saved Drafts ({draftCount})
                  </h2>
                  <p className="text-xs text-slate-600">
                    Continue editing any unfinished job draft and submit when ready.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatusTab("DRAFT")}
                className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
              >
                View All Drafts
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {draftJobs.slice(0, 3).map((draft) => (
                <div
                  key={draft.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E8D5B5] bg-white px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#041E42] sm:text-sm">
                      {draft.job_title || "Untitled Draft Job"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {draft.job_location || "Location pending"} ·{" "}
                      {draft.workplace_type}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditPopup(draft)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                  >
                    <Edit3 className="h-3 w-3 text-[#C69749]" />
                    <span>Resume</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filter Tabs, View Switcher (3x3 Grid vs Table) & Search Bar */}
        <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
              {STATUS_TABS.map((tab) => {
                const active = statusTab === tab.key;
                const badgeCount = tab.key === "DRAFT" ? draftCount : undefined;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusTab(tab.key)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                      active
                        ? "bg-[#041E42] text-white"
                        : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {badgeCount !== undefined && badgeCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-[#C69749] text-[#041E42]"
                            : "bg-[#FBF7F0] text-[#9A6F26]"
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 3x3 Grid / Table Toggle */}
            <div className="inline-flex self-start rounded-xl border border-slate-200 bg-[#F6F7F9] p-1 lg:self-auto">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  viewMode === "grid"
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#C69749]" />
                <span>3×3 Cards</span>
              </button>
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
                <span>Table View</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by role name, city, skill, or client..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2.5 pr-4 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>
        </div>

        {/* Content: Loading / Empty / 3x3 Cards / Table View */}
        {jobsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Briefcase className="mx-auto h-10 w-10 text-[#B28336]" />
            <h2 className="mt-3 text-base font-semibold text-[#041E42] sm:text-lg">
              No roles match this view
            </h2>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Try another filter or post a new role to start receiving applications.
            </p>
            <button
              type="button"
              onClick={openCreatePopup}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#0A2E5C] sm:text-sm"
            >
              <Plus className="h-4 w-4 text-[#C69749]" />
              <span>{isAgency ? "Post Client Role" : "Post a New Role"}</span>
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div
            style={{ perspective: "1200px" }}
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {filteredJobs.map((job, idx) => {
              const noteStyle = getReviewerNoteStyle(job.status);
              return (
                <article
                  key={job.id}
                  style={{ animationDelay: `${idx * 35}ms` }}
                  className="animate-auth-enter flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_14px_28px_-12px_rgba(4,30,66,0.15)]"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          JOB_STATUS_BADGE[job.status]
                        }`}
                      >
                        {JOB_STATUS_LABEL[job.status]}
                      </span>
                      {job.is_client_confidential && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C69749] bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                          <ShieldCheck className="h-3 w-3" />
                          <span>Client Hidden</span>
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="line-clamp-1 text-base font-semibold text-[#041E42] sm:text-lg">
                        {job.job_title}
                      </h2>
                      {job.client_name ? (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                          <span className="truncate">{job.client_name}</span>
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {job.department} · {job.number_of_openings} opening
                          {job.number_of_openings === 1 ? "" : "s"}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200/80 bg-[#F6F7F9]/75 p-3 text-xs">
                      <div className="flex items-center gap-1.5 truncate text-slate-700">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span className="truncate">
                          {job.job_location || "India"} ({job.workplace_type})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 truncate font-medium text-[#041E42]">
                        <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span className="truncate">
                          {job.salary_min_lpa != null &&
                          job.salary_max_lpa != null
                            ? `${job.salary_min_lpa}–${job.salary_max_lpa} LPA`
                            : "CTC Disclosed Later"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Eye className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{job.views_count} views</span>
                      </div>

                      <div className="flex items-center gap-1.5 font-semibold text-[#041E42]">
                        <Users className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                        <span>{job.applications_count} applicants</span>
                      </div>
                    </div>

                    {job.moderation_notes && (
                      <div
                        className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${noteStyle.container}`}
                      >
                        {noteStyle.isApproved ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="line-clamp-2">
                          {noteStyle.label}: {job.moderation_notes}
                        </span>
                      </div>
                    )}

                    <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
                      <Info className="mt-0.5 h-3 w-3 shrink-0 text-[#B28336]" />
                      <span>{getCompactActionHint(job.status)}</span>
                    </p>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
                    <Link
                      href={`/employer/jobs/${job.id}/applicants`}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_2px_0_0_#021126] transition-all duration-150 hover:bg-[#0A2E5C] sm:text-sm"
                    >
                      <Users className="h-4 w-4 text-[#C69749]" />
                      <span>Review Applicants ({job.applications_count})</span>
                    </Link>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditPopup(job)}
                        className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#C69749] bg-white px-2.5 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>{job.status === "DRAFT" ? "Resume" : "Edit"}</span>
                      </button>

                      {job.status === "PUBLISHED" ? (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() => handleLifecycleChange(job, "PAUSED")}
                          className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#041E42] transition-colors hover:bg-slate-50"
                        >
                          <PauseCircle className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>Pause</span>
                        </button>
                      ) : job.status === "PAUSED" ? (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            handleLifecycleChange(job, "PUBLISHED")
                          }
                          className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-100"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-emerald-700" />
                          <span>Resume</span>
                        </button>
                      ) : (
                        <span className="inline-flex min-h-9 items-center justify-center rounded-xl border border-slate-100 bg-[#F6F7F9] px-2 text-[11px] text-slate-400">
                          —
                        </span>
                      )}

                      {job.status !== "CLOSED" ? (
                        <button
                          type="button"
                          disabled={statusMutation.isPending}
                          onClick={() => handleLifecycleChange(job, "CLOSED")}
                          className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Close</span>
                        </button>
                      ) : (
                        <span className="inline-flex min-h-9 items-center justify-center rounded-xl border border-slate-100 bg-[#F6F7F9] px-2 text-[11px] text-slate-400">
                          Closed
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="animate-auth-enter overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/80 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="py-3.5 pr-4 pl-5">Role &amp; Note</th>
                  <th className="px-3 py-3.5">Location &amp; Pay</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5">Engagement</th>
                  <th className="py-3.5 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJobs.map((job) => {
                  const noteStyle = getReviewerNoteStyle(job.status);
                  return (
                    <tr
                      key={job.id}
                      className="transition-colors hover:bg-[#FBF7F0]/45"
                    >
                      <td className="py-3.5 pr-4 pl-5">
                        <p className="font-semibold text-[#041E42]">
                          {job.job_title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {job.client_name
                            ? `Client: ${job.client_name}`
                            : `${job.department} · ${job.number_of_openings} openings`}
                        </p>
                        {job.moderation_notes && (
                          <span
                            className={`mt-1.5 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium ${noteStyle.container}`}
                          >
                            {noteStyle.isApproved && (
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            )}
                            <span>{job.moderation_notes}</span>
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 text-xs text-slate-700">
                        <p>
                          {job.job_location || "India"} · {job.workplace_type}
                        </p>
                        <p className="mt-0.5 font-medium text-[#041E42]">
                          {job.salary_min_lpa != null &&
                          job.salary_max_lpa != null
                            ? `₹${job.salary_min_lpa}–${job.salary_max_lpa} LPA`
                            : "CTC Disclosed Later"}
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            JOB_STATUS_BADGE[job.status]
                          }`}
                        >
                          {JOB_STATUS_LABEL[job.status]}
                        </span>
                      </td>

                      <td className="px-3 py-3.5 text-xs">
                        <p className="font-semibold text-[#041E42]">
                          {job.applications_count} applicants
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          {job.views_count} views
                        </p>
                      </td>

                      <td className="py-3.5 pr-5 pl-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            href={`/employer/jobs/${job.id}/applicants`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                          >
                            <Users className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Applicants ({job.applications_count})</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditPopup(job)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#C69749] bg-white px-2.5 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>
                              {job.status === "DRAFT" ? "Resume" : "Edit"}
                            </span>
                          </button>

                          {job.status === "PUBLISHED" && (
                            <button
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                handleLifecycleChange(job, "PAUSED")
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#041E42] hover:bg-slate-50"
                            >
                              <PauseCircle className="h-3.5 w-3.5 text-[#B28336]" />
                              <span>Pause</span>
                            </button>
                          )}

                          {job.status === "PAUSED" && (
                            <button
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                handleLifecycleChange(job, "PUBLISHED")
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                            >
                              <PlayCircle className="h-3.5 w-3.5 text-emerald-700" />
                              <span>Resume</span>
                            </button>
                          )}

                          {job.status !== "CLOSED" && (
                            <button
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() =>
                                handleLifecycleChange(job, "CLOSED")
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Close</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirm Before Closing a Role */}
      {pendingCloseJob && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
        >
          <div className="animate-auth-enter w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
              Close &ldquo;{pendingCloseJob.job_title}&rdquo;?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Closing stops new candidates from applying to this role. Existing applicants and your hiring notes stay saved.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingCloseJob(null)}
                className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-[#041E42] hover:bg-slate-50 sm:text-sm"
              >
                Keep Open
              </button>
              <button
                type="button"
                onClick={confirmCloseJob}
                className="cursor-pointer rounded-xl bg-red-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-red-700 sm:text-sm"
              >
                Yes, Close Role
              </button>
            </div>
          </div>
        </div>
      )}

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