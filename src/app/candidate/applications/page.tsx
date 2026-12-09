"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Video,
  XCircle,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import {
  candidateEngagementApi,
  type ApplicationStatus,
  type CandidateApplicationItem,
} from "@/lib/api/candidate-engagement";
import { extractApiErrorMessage } from "@/lib/api/client";

const STAGE_STEPS: {
  key: ApplicationStatus;
  label: string;
  short: string;
  barActiveClass: string;
  wordActiveClass: string;
}[] = [
  {
    key: "APPLIED",
    label: "Applied",
    short: "Applied",
    barActiveClass: "bg-[#041E42]",
    wordActiveClass: "text-[#041E42] font-semibold",
  },
  {
    key: "VIEWED",
    label: "Viewed",
    short: "Viewed",
    barActiveClass: "bg-sky-600",
    wordActiveClass: "text-sky-700 font-semibold",
  },
  {
    key: "SHORTLISTED",
    label: "Shortlisted",
    short: "Shortlist",
    barActiveClass: "bg-[#C69749]",
    wordActiveClass: "text-[#9A6F26] font-semibold",
  },
  {
    key: "INTERVIEW_SCHEDULED",
    label: "Interview",
    short: "Interview",
    barActiveClass: "bg-indigo-600",
    wordActiveClass: "text-indigo-700 font-semibold",
  },
  {
    key: "OFFERED",
    label: "Offered / Hired",
    short: "Offer",
    barActiveClass: "bg-emerald-600",
    wordActiveClass: "text-emerald-700 font-semibold",
  },
];

const STATUS_BADGES: Record<ApplicationStatus, string> = {
  APPLIED: "border border-slate-200 bg-slate-100 text-slate-800",
  VIEWED: "border border-sky-200 bg-sky-50 text-sky-800",
  SHORTLISTED: "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  INTERVIEW_SCHEDULED: "bg-[#041E42] text-white",
  OFFERED: "border border-emerald-200 bg-emerald-50 text-emerald-800",
  HIRED: "bg-emerald-600 text-white",
  REJECTED: "border border-red-200 bg-red-50 text-red-700",
  WITHDRAWN: "border border-slate-200 bg-slate-100 text-slate-600",
};

function getStageIndex(status: ApplicationStatus): number {
  if (status === "HIRED" || status === "OFFERED") return 4;
  return STAGE_STEPS.findIndex((s) => s.key === status);
}

export default function CandidateApplicationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">(
    "ALL"
  );
  const [withdrawTarget, setWithdrawTarget] =
    useState<CandidateApplicationItem | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const appsQuery = useQuery({
    queryKey: ["candidate-applications", statusFilter],
    queryFn: () =>
      candidateEngagementApi.listApplications(
        statusFilter === "ALL" ? undefined : statusFilter
      ),
  });

  const withdrawMutation = useMutation({
    mutationFn: (appId: string) =>
      candidateEngagementApi.withdrawApplication(appId),
    onSuccess: () => {
      setWithdrawTarget(null);
      setToast({
        type: "success",
        title: "Application Withdrawn",
        message: "Your application has been withdrawn.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-applications"] });
      queryClient.invalidateQueries({
        queryKey: ["candidate-engagement-summary"],
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const items = appsQuery.data?.items ?? [];

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="animate-auth-enter space-y-5">
        <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-xl font-semibold text-[#041E42] sm:text-2xl">
              My Applications ({appsQuery.data?.total ?? 0})
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Track recruiter views, shortlists, and scheduled interviews
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            Explore More Jobs
          </Link>
        </div>

        {/* Status Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { key: "ALL", label: "All" },
              { key: "APPLIED", label: "Applied" },
              { key: "VIEWED", label: "Viewed" },
              { key: "SHORTLISTED", label: "Shortlisted" },
              { key: "INTERVIEW_SCHEDULED", label: "Interviews" },
              { key: "OFFERED", label: "Offered" },
              { key: "REJECTED", label: "Not Selected" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                statusFilter === tab.key
                  ? "bg-[#041E42] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-[#C69749] hover:text-[#041E42]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {appsQuery.isLoading ? (
          <div className="space-y-3.5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Briefcase className="mx-auto h-9 w-9 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-[#041E42]">
              No applications in this view
            </h3>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Apply to verified jobs across India and track every recruiter update here.
            </p>
            <Link
              href="/jobs"
              className="mt-4 inline-flex items-center rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
            >
              Browse Verified Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((app) => {
              const currentStep = getStageIndex(app.status);
              const activeStageMeta =
                currentStep >= 0 ? STAGE_STEPS[currentStep] : null;
              const isTerminalNegative =
                app.status === "REJECTED" || app.status === "WITHDRAWN";
              const canWithdraw = ![
                "HIRED",
                "REJECTED",
                "WITHDRAWN",
              ].includes(app.status);

              return (
                <article
                  key={app.application_id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors hover:border-[#C69749]/70 sm:p-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/jobs?job=${app.job.job_id}`}
                          className="text-base font-semibold text-[#041E42] transition-colors hover:text-[#9A6F26] sm:text-lg"
                        >
                          {app.job.job_title}
                        </Link>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-medium ${
                            STATUS_BADGES[app.status]
                          }`}
                        >
                          {app.status.replaceAll("_", " ")}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 sm:text-sm">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                          {app.job.hiring_organisation_display}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {app.job.job_location || "India"} (
                          {app.job.workplace_type})
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          Applied{" "}
                          {new Date(app.applied_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    {canWithdraw && (
                      <button
                        type="button"
                        onClick={() => setWithdrawTarget(app)}
                        className="min-h-9 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 sm:w-auto"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>

                  {!isTerminalNegative && (
                    <div className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-2.5">
                      {STAGE_STEPS.map((step, idx) => {
                        const completed = currentStep >= idx;
                        const isCurrent = currentStep === idx;
                        const barColorClass = completed
                          ? activeStageMeta?.barActiveClass ||
                            step.barActiveClass
                          : "bg-slate-200";
                        const wordColorClass = completed
                          ? activeStageMeta?.wordActiveClass ||
                            step.wordActiveClass
                          : "text-slate-400 font-medium";

                        return (
                          <div key={step.key} className="space-y-1.5">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${barColorClass} ${
                                isCurrent ? "ring-2 ring-offset-1 ring-current/25" : ""
                              }`}
                            />
                            <p
                              className={`truncate text-[11px] transition-colors duration-300 sm:text-xs ${wordColorClass}`}
                            >
                              <span className="sm:hidden">{step.short}</span>
                              <span className="hidden sm:inline">
                                {step.label}
                              </span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {app.interview_details && (
                    <div className="mt-4 rounded-xl border border-[#C69749] bg-[#FBF7F0] p-4 text-xs text-[#041E42] sm:text-sm">
                      <p className="flex items-center gap-1.5 font-medium">
                        <Calendar className="h-4 w-4 shrink-0 text-[#B28336]" />
                        <span>
                          Interview Scheduled:{" "}
                          {app.interview_details.scheduled_for} (
                          {app.interview_details.mode})
                        </span>
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-slate-700">
                        <Video className="h-3.5 w-3.5 shrink-0 text-[#041E42]" />
                        <span className="break-all">
                          {app.interview_details.meeting_link_or_address}
                        </span>
                        {app.interview_details.meeting_link_or_address.startsWith(
                          "http"
                        ) && (
                          <a
                            href={app.interview_details.meeting_link_or_address}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#041E42] px-2.5 py-1 text-xs font-medium text-white"
                          >
                            Join <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </p>
                    </div>
                  )}

                  {app.timeline.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:text-sm">
                      <span className="font-medium text-[#041E42]">
                        Latest update:
                      </span>{" "}
                      {app.timeline[app.timeline.length - 1].note ||
                        `Moved to ${app.status.replaceAll("_", " ")}`}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {withdrawTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#041E42]/55 p-4 backdrop-blur-xs">
          <div className="animate-auth-enter w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center gap-2.5 text-red-600">
              <XCircle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-semibold text-[#041E42]">
                Withdraw Application?
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Are you sure you want to withdraw your application for{" "}
              <span className="font-medium text-[#041E42]">
                {withdrawTarget.job.job_title}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setWithdrawTarget(null)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
              >
                Keep Application
              </button>
              <button
                type="button"
                disabled={withdrawMutation.isPending}
                onClick={() =>
                  withdrawMutation.mutate(withdrawTarget.application_id)
                }
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 sm:text-sm"
              >
                {withdrawMutation.isPending && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>Confirm Withdraw</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </CandidateShell>
  );
}