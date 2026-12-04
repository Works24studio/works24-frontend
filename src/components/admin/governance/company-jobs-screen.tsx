"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Ban,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  Radio,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type {
  AdminCompanyListItem,
  AdminJobListItem,
  AdminJobStatusFilter,
} from "@/types/admin-governance";

interface CompanyJobsScreenProps {
  selectedCompanyId: string | null;
  onSelectCompany?: (companyId: string | null) => void;
  onClearCompanyFilter: () => void;
  onInspectJobForModeration: (jobId: string) => void;
  onToast?: (t: SideToastState) => void;
}

export function CompanyJobsScreen({
  selectedCompanyId,
  onSelectCompany,
  onClearCompanyFilter,
  onInspectJobForModeration,
  onToast,
}: CompanyJobsScreenProps) {
  const queryClient = useQueryClient();

  // Internal company selection fallback if parent doesn't manage state
  const [internalCompanyId, setInternalCompanyId] = useState<string | null>(
    selectedCompanyId
  );
  useEffect(() => {
    setInternalCompanyId(selectedCompanyId);
  }, [selectedCompanyId]);

  const activeCompanyId = internalCompanyId;
  const setActiveCompany = (id: string | null) => {
    setInternalCompanyId(id);
    setSelectedJobIds([]);
    if (onSelectCompany) {
      onSelectCompany(id);
    } else if (!id) {
      onClearCompanyFilter();
    }
  };

  // Directory mode ("companies" vs "jobs") + layout toggle ("table" vs "cards")
  const [browseMode, setBrowseMode] = useState<"companies" | "jobs">(
    selectedCompanyId ? "jobs" : "companies"
  );
  const [layoutMode, setLayoutMode] = useState<"table" | "cards">("table");
  const [companySearch, setCompanySearch] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminJobStatusFilter>("ALL");

  useEffect(() => {
    if (activeCompanyId) setBrowseMode("jobs");
  }, [activeCompanyId]);

  // Bulk selection state
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [bulkNote, setBulkNote] = useState("");
  const [showBulkSuspendInput, setShowBulkSuspendInput] = useState(false);

  // Live Check Pop-Up Modal state
  const [liveCheckJobId, setLiveCheckJobId] = useState<string | null>(null);
  const [liveModalVisible, setLiveModalVisible] = useState(false);

  useEffect(() => {
    if (!liveCheckJobId) {
      setLiveModalVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setLiveModalVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLiveModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [liveCheckJobId]);

  const closeLiveModal = () => {
    setLiveModalVisible(false);
    setTimeout(() => setLiveCheckJobId(null), 220);
  };

  // Queries
  const companiesQuery = useQuery({
    queryKey: ["admin-employers-for-jobs", companySearch],
    queryFn: () =>
      adminGovernanceApi.listEmployers({
        q: companySearch || undefined,
        limit: 100,
      }),
  });

  const allJobsSummaryQuery = useQuery({
    queryKey: ["admin-all-jobs-counts"],
    queryFn: () => adminGovernanceApi.listJobs({ limit: 100 }),
  });

  const jobsQuery = useQuery({
    queryKey: ["admin-company-jobs", activeCompanyId, statusFilter, jobSearch],
    queryFn: () =>
      adminGovernanceApi.listJobs({
        company_id: activeCompanyId || undefined,
        status: statusFilter,
        q: jobSearch || undefined,
        limit: 80,
      }),
    enabled: browseMode === "jobs" || Boolean(activeCompanyId),
  });

  const liveJobDetailQuery = useQuery({
    queryKey: ["admin-job-detail", liveCheckJobId],
    queryFn: () => adminGovernanceApi.getJobDetail(liveCheckJobId!),
    enabled: Boolean(liveCheckJobId),
  });

  // Bulk & Live Moderation Mutations
  const bulkJobMutation = useMutation({
    mutationFn: async ({
      jobIds,
      decision,
      moderation_notes,
    }: {
      jobIds: string[];
      decision: "APPROVE_AND_ACTIVATE" | "SUSPEND";
      moderation_notes?: string;
    }) => {
      await Promise.all(
        jobIds.map((jid) =>
          adminGovernanceApi.moderateJob(jid, {
            decision,
            moderation_notes,
          })
        )
      );
      return { count: jobIds.length, decision };
    },
    onSuccess: (res) => {
      setSelectedJobIds([]);
      setBulkNote("");
      setShowBulkSuspendInput(false);
      queryClient.invalidateQueries({ queryKey: ["admin-company-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-all-jobs-counts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-jobs-telemetry"] });
      onToast?.({
        type: "success",
        title: "Bulk Job Action Done",
        message: `${res.count} job(s) updated (${res.decision.replaceAll("_", " ")}).`,
      });
    },
    onError: (err) =>
      onToast?.({
        type: "error",
        title: "Bulk Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const singleLiveActionMutation = useMutation({
    mutationFn: (payload: {
      jobId: string;
      decision: "APPROVE_AND_ACTIVATE" | "SUSPEND";
      moderation_notes?: string;
    }) =>
      adminGovernanceApi.moderateJob(payload.jobId, {
        decision: payload.decision,
        moderation_notes: payload.moderation_notes,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-company-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-all-jobs-counts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-jobs-telemetry"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-job-detail", updated.job_id],
      });
      onToast?.({
        type: "success",
        title: "Live Status Updated",
        message: `"${updated.job_title}" is now ${updated.status}.`,
      });
    },
    onError: (err) =>
      onToast?.({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  // Compute job counts per company
  const jobCountByCompany = useMemo(() => {
    const map = new Map<string, { total: number; live: number; pending: number }>();
    for (const j of allJobsSummaryQuery.data?.items ?? []) {
      const entry = map.get(j.company_id) ?? { total: 0, live: 0, pending: 0 };
      entry.total += 1;
      if (j.status === "PUBLISHED") entry.live += 1;
      if (j.status === "PENDING_REVIEW") entry.pending += 1;
      map.set(j.company_id, entry);
    }
    return map;
  }, [allJobsSummaryQuery.data]);

  const companies = companiesQuery.data?.items ?? [];
  const jobs = jobsQuery.data?.items ?? [];
  const activeCompanyObj = companies.find((c) => c.id === activeCompanyId);

  const allJobsSelected =
    jobs.length > 0 && jobs.every((j) => selectedJobIds.includes(j.job_id));

  const toggleSelectAllJobs = () => {
    if (allJobsSelected) {
      setSelectedJobIds([]);
    } else {
      setSelectedJobIds(jobs.map((j) => j.job_id));
    }
  };

  const toggleJobRow = (jobId: string) => {
    setSelectedJobIds((prev) =>
      prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [...prev, jobId]
    );
  };

  const openCompanyJobs = (company: AdminCompanyListItem) => {
    setActiveCompany(company.id);
    setBrowseMode("jobs");
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Mode & Layout Switcher */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-2xs backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveCompany(null);
              setBrowseMode("companies");
            }}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              browseMode === "companies" && !activeCompanyId
                ? "bg-[#041E42] text-white shadow-2xs"
                : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/80"
            }`}
          >
            Companies ({companies.length})
          </button>

          <button
            type="button"
            onClick={() => setBrowseMode("jobs")}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              browseMode === "jobs"
                ? "bg-[#041E42] text-white shadow-2xs"
                : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/80"
            }`}
          >
            {activeCompanyId ? "Selected Company Jobs" : "All Posted Jobs"}
          </button>
        </div>

        {/* Desktop Card vs Tabular Switcher */}
        <div className="hidden items-center gap-1.5 rounded-xl bg-[#F6F7F9] p-1 lg:flex">
          <button
            type="button"
            onClick={() => setLayoutMode("table")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              layoutMode === "table"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Tabular</span>
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode("cards")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              layoutMode === "cards"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cards</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW A: COMPANIES DIRECTORY (TABLE OR CARDS + SEE ALL JOBS CTA)   */}
      {/* ================================================================= */}
      {browseMode === "companies" && !activeCompanyId && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-2xs sm:p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
                placeholder="Search company name or work email..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          {companiesQuery.isLoading ? (
            <div className="space-y-2.5 rounded-2xl bg-white p-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : companies.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center text-sm font-extrabold text-[#041E42]">
              No organisations found.
            </div>
          ) : (
            <>
              {/* Desktop Tabular View */}
              {layoutMode === "table" && (
                <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                        <th className="px-5 py-3.5 font-extrabold">
                          Organisation
                        </th>
                        <th className="px-4 py-3.5 font-extrabold">Type</th>
                        <th className="px-4 py-3.5 font-extrabold">Location</th>
                        <th className="px-4 py-3.5 font-extrabold">
                          Posted Jobs
                        </th>
                        <th className="px-4 py-3.5 font-extrabold">Status</th>
                        <th className="px-5 py-3.5 text-right font-extrabold">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {companies.map((c) => {
                        const stats = jobCountByCompany.get(c.id) ?? {
                          total: 0,
                          live: 0,
                          pending: 0,
                        };
                        return (
                          <tr
                            key={c.id}
                            className="align-middle transition-colors hover:bg-[#F6F7F9]"
                          >
                            <td className="px-5 py-3.5">
                              <p className="font-extrabold text-[#041E42]">
                                {c.name}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {c.work_email || "No email"}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-700">
                              {c.account_type === "RECRUITMENT_AGENCY"
                                ? "Recruitment Agency"
                                : "Direct Employer"}
                            </td>
                            <td className="px-4 py-3.5 font-bold text-slate-700">
                              {c.city || "India"}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="rounded-lg bg-[#041E42]/8 px-2.5 py-1 font-extrabold text-[#041E42]">
                                  {stats.total} Total
                                </span>
                                {stats.live > 0 && (
                                  <span className="rounded-lg bg-emerald-600/10 px-2 py-1 font-extrabold text-emerald-700">
                                    {stats.live} Live
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                  c.verification_status === "VERIFIED"
                                    ? "bg-emerald-600 text-white"
                                    : "bg-[#C69749] text-[#041E42]"
                                }`}
                              >
                                {c.verification_status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => openCompanyJobs(c)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
                              >
                                <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                                <span>See All Jobs</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Card Grid (Always shown on Mobile + when Card mode active on Desktop) */}
              <div
                className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 ${
                  layoutMode === "table" ? "lg:hidden" : ""
                }`}
              >
                {companies.map((c) => {
                  const stats = jobCountByCompany.get(c.id) ?? {
                    total: 0,
                    live: 0,
                    pending: 0,
                  };
                  return (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between rounded-2xl border border-white/80 bg-white p-4 shadow-2xs transition hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-[#041E42]">
                              {c.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {c.account_type === "RECRUITMENT_AGENCY"
                                ? "Agency"
                                : "Direct Employer"}{" "}
                              • {c.city || "India"}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                              c.verification_status === "VERIFIED"
                                ? "bg-emerald-600 text-white"
                                : "bg-[#C69749] text-[#041E42]"
                            }`}
                          >
                            {c.verification_status}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-2 text-xs font-extrabold">
                          <span className="rounded-lg bg-[#F6F7F9] px-2.5 py-1 text-[#041E42]">
                            {stats.total} Jobs Posted
                          </span>
                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700">
                            {stats.live} Live
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openCompanyJobs(c)}
                        className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
                      >
                        <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>See All Jobs</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW B: JOBS POSTED BY COMPANY + LIVE CHECK + BULK ACTIONS        */}
      {/* ================================================================= */}
      {browseMode === "jobs" && (
        <div className="space-y-4">
          {/* Selected Company Banner */}
          {activeCompanyId && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#041E42]">
                    {activeCompanyObj?.name || "Selected Organisation"}
                  </p>
                  <p className="text-xs text-slate-600">
                    Viewing all vacancies posted by this organisation
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveCompany(null);
                  setBrowseMode("companies");
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#C69749]" />
                <span>All Companies</span>
              </button>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  placeholder="Search job title or location..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#041E42] sm:text-sm"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as AdminJobStatusFilter)
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published Live</option>
                <option value="PENDING_REVIEW">Pending Review</option>
                <option value="DRAFT">Draft</option>
                <option value="REJECTED">Rejected</option>
                <option value="PAUSED">Paused</option>
                <option value="CLOSED">Closed</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>

            <p className="text-xs font-extrabold text-slate-600">
              {jobs.length} Role(s)
            </p>
          </div>

          {/* Smooth Bulk Action Toolbar */}
          <div
            className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              selectedJobIds.length > 0
                ? "max-h-48 opacity-100"
                : "pointer-events-none max-h-0 opacity-0"
            }`}
          >
            <div className="space-y-3 rounded-2xl border border-[#C69749] bg-[#041E42] p-4 text-white shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="rounded-xl bg-[#C69749] px-3 py-1 text-xs font-extrabold text-[#041E42]">
                    {selectedJobIds.length} Selected
                  </span>
                  <span className="text-xs font-bold text-slate-200">
                    Bulk Job Actions
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={bulkJobMutation.isPending}
                    onClick={() =>
                      bulkJobMutation.mutate({
                        jobIds: selectedJobIds,
                        decision: "APPROVE_AND_ACTIVATE",
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {bulkJobMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>Bulk Activate Live</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowBulkSuspendInput((s) => !s)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-red-700"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Bulk Suspend</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedJobIds([])}
                    className="cursor-pointer rounded-xl bg-slate-800 px-3 py-2 text-xs font-extrabold text-white"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {showBulkSuspendInput && (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={bulkNote}
                    onChange={(e) => setBulkNote(e.target.value)}
                    placeholder="Suspension note (min 10 characters)..."
                    className="flex-1 rounded-xl bg-white px-3.5 py-2 text-xs text-[#041E42]"
                  />
                  <button
                    type="button"
                    disabled={
                      bulkJobMutation.isPending || bulkNote.trim().length < 10
                    }
                    onClick={() =>
                      bulkJobMutation.mutate({
                        jobIds: selectedJobIds,
                        decision: "SUSPEND",
                        moderation_notes: bulkNote.trim(),
                      })
                    }
                    className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
                  >
                    Confirm Bulk Suspend
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Jobs List (Desktop Table + Mobile Cards) */}
          {jobsQuery.isLoading ? (
            <div className="space-y-2.5 rounded-2xl bg-white p-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center text-sm font-extrabold text-[#041E42]">
              No job postings found for this filter.
            </div>
          ) : (
            <>
              {/* Desktop Tabular View */}
              <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                      <th className="w-11 px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={allJobsSelected}
                          onChange={toggleSelectAllJobs}
                          aria-label="Select all jobs"
                          className="h-4 w-4 cursor-pointer accent-[#C69749]"
                        />
                      </th>
                      <th className="px-4 py-3.5 font-extrabold">Job Title</th>
                      <th className="px-4 py-3.5 font-extrabold">
                        Company &amp; Client
                      </th>
                      <th className="px-4 py-3.5 font-extrabold">
                        Location &amp; CTC
                      </th>
                      <th className="px-4 py-3.5 font-extrabold">Metrics</th>
                      <th className="px-4 py-3.5 font-extrabold">Status</th>
                      <th className="px-5 py-3.5 text-right font-extrabold">
                        Live &amp; Review
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {jobs.map((job: AdminJobListItem) => {
                      const isChecked = selectedJobIds.includes(job.job_id);
                      return (
                        <tr
                          key={job.job_id}
                          className={`align-middle transition-colors ${
                            isChecked ? "bg-[#FBF7F0]" : "hover:bg-[#F6F7F9]"
                          }`}
                        >
                          <td className="px-4 py-3.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleJobRow(job.job_id)}
                              className="h-4 w-4 cursor-pointer accent-[#041E42]"
                            />
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-extrabold text-[#041E42]">
                              {job.job_title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {job.department || "General"} •{" "}
                              {job.experience_range?.replace("_", "–") || "Any"}{" "}
                              Yrs
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-slate-800">
                              {job.company_name}
                            </p>
                            {job.client_company_name && (
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Client: {job.client_company_name}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-slate-700">
                              {job.job_location || "Remote"} ({job.workplace_type})
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {job.salary_min_lpa != null &&
                              job.salary_max_lpa != null
                                ? `₹${job.salary_min_lpa}–${job.salary_max_lpa} LPA`
                                : "CTC Not Disclosed"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 font-bold text-slate-700">
                            {job.views_count} views • {job.applications_count}{" "}
                            apps
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                job.status === "PUBLISHED"
                                  ? "bg-emerald-600 text-white"
                                  : job.status === "PENDING_REVIEW"
                                    ? "bg-[#C69749] text-[#041E42]"
                                    : "bg-slate-800 text-white"
                              }`}
                            >
                              {job.status === "PUBLISHED" && (
                                <Radio className="h-3 w-3" />
                              )}
                              <span>{job.status}</span>
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setLiveCheckJobId(job.job_id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#C69749] px-3 py-1.5 text-[11px] font-extrabold text-[#041E42] transition hover:bg-[#B28336]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Live Check</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onInspectJobForModeration(job.job_id)
                                }
                                className="cursor-pointer rounded-xl bg-[#041E42] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0A2E5C]"
                              >
                                Moderate
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Adaptive Cards */}
              <div className="space-y-3 lg:hidden">
                {jobs.map((job) => {
                  const isChecked = selectedJobIds.includes(job.job_id);
                  return (
                    <div
                      key={job.job_id}
                      className={`rounded-2xl border p-4 shadow-2xs transition ${
                        isChecked
                          ? "border-[#C69749] bg-[#FBF7F0]"
                          : "border-white/80 bg-white"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex min-w-0 cursor-pointer items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleJobRow(job.job_id)}
                            className="mt-1 h-4 w-4 shrink-0 accent-[#041E42]"
                          />
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-extrabold text-[#041E42]">
                              {job.job_title}
                            </h3>
                            <p className="mt-0.5 truncate text-xs font-bold text-slate-600">
                              {job.company_name}
                            </p>
                          </div>
                        </label>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            job.status === "PUBLISHED"
                              ? "bg-emerald-600 text-white"
                              : job.status === "PENDING_REVIEW"
                                ? "bg-[#C69749] text-[#041E42]"
                                : "bg-slate-800 text-white"
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                          {job.job_location || "Remote"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#C69749]" />
                          {job.applications_count} Apps
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setLiveCheckJobId(job.job_id)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] py-2 text-xs font-extrabold text-[#041E42]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Live Check</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onInspectJobForModeration(job.job_id)}
                          className="cursor-pointer rounded-xl bg-[#041E42] py-2 text-xs font-extrabold text-white"
                        >
                          Moderate
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* COMPACT LIVE CHECK MODAL (MOBILE BOTTOM SHEET + DESKTOP DIALOG)   */}
      {/* ================================================================= */}
      {liveCheckJobId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live Job Check"
          onClick={closeLiveModal}
          className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-4 ${
            liveModalVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-3xl ${
              liveModalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-8 scale-95 opacity-0"
            }`}
          >
            <div className="flex justify-center pt-2.5 sm:hidden">
              <div className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <Radio className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#041E42]">
                    Live Vacancy Check
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Real-time visibility &amp; instant toggle
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeLiveModal}
                className="cursor-pointer rounded-xl bg-slate-900 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {liveJobDetailQuery.isLoading || !liveJobDetailQuery.data ? (
                <div className="space-y-3">
                  <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-base font-extrabold text-[#041E42]">
                        {liveJobDetailQuery.data.job_title}
                      </h4>
                      <p className="text-xs font-bold text-slate-600">
                        {liveJobDetailQuery.data.company_name}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        liveJobDetailQuery.data.status === "PUBLISHED"
                          ? "bg-emerald-600 text-white"
                          : "bg-[#C69749] text-[#041E42]"
                      }`}
                    >
                      {liveJobDetailQuery.data.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F6F7F9] p-3.5 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Location
                      </p>
                      <p className="mt-0.5 font-extrabold text-[#041E42]">
                        {liveJobDetailQuery.data.job_location || "Remote"} (
                        {liveJobDetailQuery.data.workplace_type})
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Engagement
                      </p>
                      <p className="mt-0.5 font-extrabold text-[#041E42]">
                        {liveJobDetailQuery.data.views_count} Views •{" "}
                        {liveJobDetailQuery.data.applications_count} Apps
                      </p>
                    </div>
                  </div>

                  {liveJobDetailQuery.data.target_skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {liveJobDetailQuery.data.target_skills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-lg bg-[#041E42] px-2.5 py-1 text-[11px] font-extrabold text-white"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                    {liveJobDetailQuery.data.status === "PUBLISHED" && (
                      <a
                        href={`/jobs/${liveJobDetailQuery.data.job_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-800 py-2.5 text-xs font-extrabold text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>View Live Public Page</span>
                      </a>
                    )}

                    {liveJobDetailQuery.data.status !== "PUBLISHED" &&
                      liveJobDetailQuery.data.status !== "DRAFT" && (
                        <button
                          type="button"
                          disabled={singleLiveActionMutation.isPending}
                          onClick={() =>
                            singleLiveActionMutation.mutate({
                              jobId: liveJobDetailQuery.data!.job_id,
                              decision: "APPROVE_AND_ACTIVATE",
                            })
                          }
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          <span>Activate Live Now</span>
                        </button>
                      )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}