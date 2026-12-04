"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  IndianRupee,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type { AdminJobStatusFilter } from "@/types/admin-governance";

interface JobModerationScreenProps {
  initialInspectJobId?: string | null;
  onToast: (t: SideToastState) => void;
}

type ModalTabKey = "overview" | "jd" | "decision";

export function JobModerationScreen({
  initialInspectJobId,
  onToast,
}: JobModerationScreenProps) {
  const queryClient = useQueryClient();
  const [queueFilter, setQueueFilter] =
    useState<AdminJobStatusFilter>("PENDING_REVIEW");
  const [search, setSearch] = useState("");
  const [inspectJobId, setInspectJobId] = useState<string | null>(
    initialInspectJobId ?? null
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState<ModalTabKey>("overview");
  const [moderationNotes, setModerationNotes] = useState("");

  useEffect(() => {
    if (initialInspectJobId) {
      setInspectJobId(initialInspectJobId);
      setActiveModalTab("overview");
    }
  }, [initialInspectJobId]);

  useEffect(() => {
    if (!inspectJobId) {
      setModalVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setModalVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeInspectModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectJobId]);

  const openInspectModal = (
    jobId: string,
    defaultTab: ModalTabKey = "overview"
  ) => {
    setInspectJobId(jobId);
    setActiveModalTab(defaultTab);
  };

  const closeInspectModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setInspectJobId(null);
      setModerationNotes("");
      setActiveModalTab("overview");
    }, 220);
  };

  const telemetryQuery = useQuery({
    queryKey: ["admin-jobs-telemetry"],
    queryFn: adminGovernanceApi.getJobTelemetry,
  });

  const jobsQuery = useQuery({
    queryKey: ["admin-moderation-jobs", queueFilter, search],
    queryFn: () =>
      adminGovernanceApi.listJobs({
        status: queueFilter,
        q: search || undefined,
        limit: 50,
      }),
  });

  const jobDetailQuery = useQuery({
    queryKey: ["admin-job-detail", inspectJobId],
    queryFn: () => adminGovernanceApi.getJobDetail(inspectJobId!),
    enabled: Boolean(inspectJobId),
  });

  const moderateMutation = useMutation({
    mutationFn: (payload: {
      jobId: string;
      decision: "APPROVE_AND_ACTIVATE" | "REJECT" | "SUSPEND";
      moderation_notes?: string;
    }) =>
      adminGovernanceApi.moderateJob(payload.jobId, {
        decision: payload.decision,
        moderation_notes: payload.moderation_notes,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-moderation-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-jobs-telemetry"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-job-detail", updated.job_id],
      });
      onToast({
        type: "success",
        title: "Moderation Applied",
        message: `"${updated.job_title}" is now ${updated.status}.`,
      });
      closeInspectModal();
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Moderation Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const tel = telemetryQuery.data;
  const jobs = jobsQuery.data?.items ?? [];
  const jobDetail = jobDetailQuery.data;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Telemetry Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {[
          {
            label: "Pending Review",
            value: tel?.pending_review_count ?? 0,
            key: "PENDING_REVIEW" as const,
          },
          {
            label: "Published Live",
            value: tel?.published_live_count ?? 0,
            key: "PUBLISHED" as const,
          },
          {
            label: "Rejected",
            value: tel?.rejected_count ?? 0,
            key: "REJECTED" as const,
          },
          {
            label: "Suspended",
            value: tel?.suspended_count ?? 0,
            key: "SUSPENDED" as const,
          },
        ].map((card) => {
          const active = queueFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setQueueFilter(card.key)}
              className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all duration-200 sm:p-4 ${
                active
                  ? "border-[#041E42] bg-[#041E42] text-white shadow-md shadow-[#041E42]/15"
                  : "border-white/80 bg-white/95 text-[#041E42] hover:bg-white"
              }`}
            >
              <p className="text-[10px] font-extrabold tracking-wider uppercase opacity-75 sm:text-[11px]">
                {card.label}
              </p>
              <p className="mt-1 text-xl font-extrabold sm:text-2xl">
                {card.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-2xs sm:flex-row sm:items-center sm:p-4">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search job title, city, or company..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
          />
        </div>

        <select
          value={queueFilter}
          onChange={(e) =>
            setQueueFilter(e.target.value as AdminJobStatusFilter)
          }
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#041E42]"
        >
          <option value="PENDING_REVIEW">Pending Review Queue</option>
          <option value="PUBLISHED">Published Live</option>
          <option value="REJECTED">Rejected</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="ALL">All Jobs</option>
        </select>
      </div>

      {/* Queue Cards — Mobile-Adaptive & Clean Desktop Rows */}
      {jobsQuery.isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-white/90"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-2xl border border-white/80 bg-white p-10 text-center">
          <p className="text-sm font-extrabold text-[#041E42]">
            No jobs in {queueFilter.replaceAll("_", " ")}.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {jobs.map((job) => (
            <div
              key={job.job_id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-white/80 bg-white p-4 shadow-2xs transition-all duration-200 hover:shadow-md sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-extrabold text-[#041E42]">
                    {job.job_title}
                  </h3>
                  <span className="rounded-full bg-[#C69749] px-2.5 py-0.5 text-[10px] font-extrabold text-[#041E42]">
                    {job.status}
                  </span>
                  {job.is_client_confidential && (
                    <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-[10px] font-extrabold text-[#C69749]">
                      Confidential Client:{" "}
                      {job.client_company_name || "Unmasked"}
                    </span>
                  )}
                </div>

                <p className="truncate text-xs font-bold text-slate-600">
                  {job.company_name} • {job.job_location || "Remote"} •{" "}
                  {job.salary_min_lpa != null && job.salary_max_lpa != null
                    ? `₹${job.salary_min_lpa}–${job.salary_max_lpa} LPA`
                    : "CTC Not Disclosed"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                <button
                  type="button"
                  onClick={() => openInspectModal(job.job_id, "overview")}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-slate-900"
                >
                  <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Inspect</span>
                </button>

                <button
                  type="button"
                  onClick={() => openInspectModal(job.job_id, "decision")}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Moderate</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* COMPACT TAB-BY-TAB POP-UP MODAL (Mobile App Sheet + Desktop Compact Dialog) */}
      {inspectJobId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Job Moderation Review"
          onClick={closeInspectModal}
          className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-4 ${
            modalVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[78dvh] sm:rounded-3xl ${
              modalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-8 scale-95 opacity-0"
            }`}
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2.5 sm:hidden">
              <div className="h-1.5 w-10 rounded-full bg-slate-300" />
            </div>

            {/* Compact Header */}
            <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-100 px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-extrabold text-[#041E42] sm:text-base">
                    {jobDetail?.job_title || "Loading Role..."}
                  </h3>
                  <p className="truncate text-[11px] font-semibold text-slate-500">
                    {jobDetail
                      ? `${jobDetail.company_name} • ${jobDetail.status}`
                      : "Fetching details"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeInspectModal}
                aria-label="Close modal"
                className="shrink-0 cursor-pointer rounded-xl bg-slate-900 p-2 text-white transition hover:bg-[#041E42]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Horizontal Pop-Up Tab Switcher */}
            <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-slate-100 bg-[#F6F7F9] p-2">
              {[
                { id: "overview" as const, label: "1. Overview" },
                { id: "jd" as const, label: "2. JD & Skills" },
                { id: "decision" as const, label: "3. Decision" },
              ].map((t) => {
                const active = activeModalTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveModalTab(t.id)}
                    className={`cursor-pointer rounded-xl py-2 text-xs font-extrabold transition-all duration-200 ${
                      active
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:bg-white/80 hover:text-[#041E42]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Compact Tab Content Stage */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {jobDetailQuery.isLoading || !jobDetail ? (
                <div className="space-y-3">
                  <div className="h-20 animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                </div>
              ) : (
                <div
                  key={activeModalTab}
                  className="animate-[fadeIn_200ms_ease-out]"
                >
                  {/* TAB 1: OVERVIEW */}
                  {activeModalTab === "overview" && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F6F7F9] p-3.5">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">
                            Hiring Org
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            <span className="truncate">
                              {jobDetail.company_name}
                            </span>
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {jobDetail.posted_by_email || "—"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">
                            Unmasked Client
                          </p>
                          <p className="mt-0.5 truncate text-xs font-extrabold text-[#041E42]">
                            {jobDetail.client_company_name || "Direct Hiring"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {jobDetail.is_client_confidential
                              ? "Confidential Mandate"
                              : "Public Mandate"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">
                            Location &amp; Mode
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            <span className="truncate">
                              {jobDetail.job_location || "Remote"} (
                              {jobDetail.workplace_type})
                            </span>
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">
                            Compensation
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                            <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            <span>
                              {jobDetail.salary_min_lpa != null &&
                              jobDetail.salary_max_lpa != null
                                ? `${jobDetail.salary_min_lpa}–${jobDetail.salary_max_lpa} LPA`
                                : "Not Disclosed"}
                            </span>
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">
                            Experience &amp; Openings
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                            <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            <span>
                              {jobDetail.experience_range?.replace("_", "–") ||
                                "Any"}{" "}
                              Yrs • {jobDetail.number_of_openings} Seats
                            </span>
                          </p>
                        </div>

                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">
                            Deadline
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                            <span>
                              {jobDetail.application_deadline || "Open"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveModalTab("jd")}
                          className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2 text-xs font-extrabold text-white"
                        >
                          Read JD &rarr;
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveModalTab("decision")}
                          className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white"
                        >
                          Take Decision &rarr;
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: JD & TARGET SKILLS */}
                  {activeModalTab === "jd" && (
                    <div className="space-y-3.5">
                      {jobDetail.target_skills.length > 0 && (
                        <div>
                          <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                            Target Skills ({jobDetail.target_skills.length})
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {jobDetail.target_skills.map((sk) => (
                              <span
                                key={sk}
                                className="rounded-lg bg-[#041E42] px-2.5 py-1 text-[11px] font-extrabold text-white"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                          <FileText className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Job Description</span>
                        </p>
                        <div className="mt-1.5 max-h-52 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed whitespace-pre-line text-slate-700">
                          {jobDetail.job_description ||
                            "No description provided."}
                        </div>
                      </div>

                      <div className="flex justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveModalTab("overview")}
                          className="cursor-pointer rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-700"
                        >
                          &larr; Overview
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveModalTab("decision")}
                          className="cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-extrabold text-white"
                        >
                          Take Decision &rarr;
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: MODERATION DECISION */}
                  {activeModalTab === "decision" && (
                    <div className="space-y-3.5">
                      {jobDetail.moderation_notes && (
                        <div className="rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] p-3 text-xs text-[#041E42]">
                          <p className="font-extrabold">Previous Note:</p>
                          <p className="mt-0.5 text-slate-700">
                            {jobDetail.moderation_notes}
                          </p>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-extrabold text-[#041E42]">
                          Review Notes (Min 10 chars for Reject / Suspend)
                        </label>
                        <textarea
                          rows={3}
                          value={moderationNotes}
                          onChange={(e) => setModerationNotes(e.target.value)}
                          placeholder="Add approval note or clear rejection reason..."
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={
                            moderateMutation.isPending ||
                            jobDetail.status === "DRAFT"
                          }
                          onClick={() =>
                            moderateMutation.mutate({
                              jobId: jobDetail.job_id,
                              decision: "APPROVE_AND_ACTIVATE",
                              moderation_notes:
                                moderationNotes.trim() || undefined,
                            })
                          }
                          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {moderateMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          <span>Approve &amp; Activate Live</span>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={
                              moderateMutation.isPending ||
                              moderationNotes.trim().length < 10
                            }
                            onClick={() =>
                              moderateMutation.mutate({
                                jobId: jobDetail.job_id,
                                decision: "REJECT",
                                moderation_notes: moderationNotes.trim(),
                              })
                            }
                            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-extrabold text-white transition hover:bg-red-700 disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" />
                            <span>Reject Job</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              moderateMutation.isPending ||
                              moderationNotes.trim().length < 10
                            }
                            onClick={() =>
                              moderateMutation.mutate({
                                jobId: jobDetail.job_id,
                                decision: "SUSPEND",
                                moderation_notes: moderationNotes.trim(),
                              })
                            }
                            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-800 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-900 disabled:opacity-50"
                          >
                            <Ban className="h-4 w-4 text-[#C69749]" />
                            <span>Suspend</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}