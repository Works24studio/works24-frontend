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

const STAGE_STEPS: { key: ApplicationStatus; label: string; short: string }[] = [
  { key: "APPLIED", label: "Applied", short: "Applied" },
  { key: "VIEWED", label: "Viewed", short: "Viewed" },
  { key: "SHORTLISTED", label: "Shortlisted", short: "Shortlist" },
  { key: "INTERVIEW_SCHEDULED", label: "Interview", short: "Interview" },
  { key: "OFFERED", label: "Offered / Hired", short: "Offer" },
];

const STATUS_BADGES: Record<ApplicationStatus, string> = {
  APPLIED: "bg-slate-800 text-white",
  VIEWED: "bg-sky-700 text-white",
  SHORTLISTED: "bg-[#C69749] text-[#041E42]",
  INTERVIEW_SCHEDULED: "bg-[#041E42] text-[#C69749]",
  OFFERED: "bg-emerald-600 text-white",
  HIRED: "bg-emerald-700 text-white",
  REJECTED: "bg-red-600 text-white",
  WITHDRAWN: "bg-slate-500 text-white",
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

      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
              My Applications ({appsQuery.data?.total ?? 0})
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Track live recruiter views, shortlists, and scheduled interviews
            </p>
          </div>

          <Link
            href="/jobs"
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
          >
            Explore More Jobs
          </Link>
        </div>

        {/* Horizontal Scroll-Safe Status Filter Pills on Mobile */}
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
              className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-extrabold transition ${
                statusFilter === tab.key
                  ? "bg-[#041E42] text-white shadow-2xs"
                  : "bg-slate-200/80 text-slate-800 hover:bg-slate-300/80"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {appsQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
              No applications in this view
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Apply to verified jobs across India and track every recruiter update here.
            </p>
            <Link
              href="/jobs"
              className="mt-4 inline-block rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              Browse Verified Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((app) => {
              const currentStep = getStageIndex(app.status);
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
                  className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 sm:p-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/jobs?job=${app.job.job_id}`}
                          className="text-base font-extrabold text-[#041E42] hover:text-[#0A2E5C] sm:text-lg"
                        >
                          {app.job.job_title}
                        </Link>
                        <span
                          className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold ${
                            STATUS_BADGES[app.status]
                          }`}
                        >
                          {app.status.replaceAll("_", " ")}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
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
                        className="w-full cursor-pointer rounded-xl bg-slate-800 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-red-600 sm:w-auto"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>

                  {/* Adaptive Visual Stage Stepper */}
                  {!isTerminalNegative && (
                    <div className="mt-5 grid grid-cols-5 gap-1.5 sm:gap-2.5">
                      {STAGE_STEPS.map((step, idx) => {
                        const completed = currentStep >= idx;
                        return (
                          <div key={step.key} className="space-y-1.5">
                            <div
                              className={`h-2 rounded-full transition-colors duration-300 ${
                                completed ? "bg-[#041E42]" : "bg-slate-200"
                              }`}
                            />
                            <p
                              className={`truncate text-[10px] font-extrabold sm:text-xs ${
                                completed ? "text-[#041E42]" : "text-slate-400"
                              }`}
                            >
                              <span className="sm:hidden">{step.short}</span>
                              <span className="hidden sm:inline">{step.label}</span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Scheduled Interview Details Callout */}
                  {app.interview_details && (
                    <div className="mt-4 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] p-4 text-xs text-[#041E42]">
                      <p className="flex items-center gap-1.5 font-extrabold">
                        <Calendar className="h-4 w-4 shrink-0 text-[#C69749]" />
                        <span>
                          Interview Scheduled: {app.interview_details.scheduled_for}{" "}
                          ({app.interview_details.mode})
                        </span>
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 font-medium text-slate-700">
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
                            className="inline-flex items-center gap-1 rounded-lg bg-[#041E42] px-2.5 py-1 text-[11px] font-extrabold text-white"
                          >
                            Join <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </p>
                    </div>
                  )}

                  {/* Latest Status Note */}
                  {app.timeline.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <span className="font-extrabold text-[#041E42]">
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

      {/* Withdraw Confirmation Dialog */}
      {withdrawTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center gap-2.5 text-red-600">
              <XCircle className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-extrabold text-[#041E42]">
                Withdraw Application?
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Are you sure you want to withdraw your application for{" "}
              <strong className="text-[#041E42]">
                {withdrawTarget.job.job_title}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setWithdrawTarget(null)}
                className="cursor-pointer rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white"
              >
                Keep Application
              </button>
              <button
                type="button"
                disabled={withdrawMutation.isPending}
                onClick={() =>
                  withdrawMutation.mutate(withdrawTarget.application_id)
                }
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-red-700"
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