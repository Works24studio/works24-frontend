"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  Building2,
  CheckCircle2,
  IndianRupee,
  MapPin,
  Send,
  Trash2,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobDetailModal } from "@/components/shared/job-detail-modal";
import { candidateEngagementApi } from "@/lib/api/candidate-engagement";

export default function CandidateSavedJobsPage() {
  const queryClient = useQueryClient();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const savedQuery = useQuery({
    queryKey: ["candidate-saved-jobs"],
    queryFn: candidateEngagementApi.listSavedJobs,
  });

  const unsaveMutation = useMutation({
    mutationFn: (jobId: string) => candidateEngagementApi.removeSavedJob(jobId),
    onSuccess: () => {
      setToast({
        type: "success",
        title: "Bookmark Removed",
        message: "Job removed from your saved list.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-saved-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
    },
  });

  const items = savedQuery.data?.items ?? [];

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
              Saved Jobs ({savedQuery.data?.total ?? 0})
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Review bookmarked opportunities and apply before deadlines close
            </p>
          </div>
          <Link
            href="/jobs"
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
          >
            Find More Roles
          </Link>
        </div>

        {savedQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Bookmark className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
              No saved jobs yet
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Bookmark roles while browsing to compare compensation and apply later.
            </p>
            <Link
              href="/jobs"
              className="mt-4 inline-block rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white"
            >
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const { job } = item;
              return (
                <article
                  key={item.saved_job_id}
                  className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedJobId(job.id)}
                          className="cursor-pointer text-left text-base font-extrabold text-[#041E42] hover:text-[#0A2E5C] sm:text-lg"
                        >
                          {job.job_title}
                        </button>
                        <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-extrabold text-[#C69749]">
                          {item.ai_match_score}% Profile Fit
                        </span>
                        {item.has_already_applied ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            <CheckCircle2 className="h-3 w-3" />
                            Applied
                          </span>
                        ) : item.is_still_accepting_applications ? (
                          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            Open
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-600 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            Closed
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                          {job.hiring_organisation_display}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {job.job_location || "India"} ({job.workplace_type})
                        </span>
                        {job.salary_min_lpa != null &&
                          job.salary_max_lpa != null && (
                            <span className="inline-flex items-center gap-1 font-bold text-[#041E42]">
                              <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                              {job.salary_min_lpa}–{job.salary_max_lpa} LPA
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex lg:shrink-0 lg:items-center">
                      <button
                        type="button"
                        disabled={unsaveMutation.isPending}
                        onClick={() => unsaveMutation.mutate(job.id)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-extrabold text-white transition hover:bg-red-700 sm:w-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>

                      {!item.has_already_applied &&
                        item.is_still_accepting_applications && (
                          <button
                            type="button"
                            onClick={() => setSelectedJobId(job.id)}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
                          >
                            <Send className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Apply Now</span>
                          </button>
                        )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <JobDetailModal
        jobId={selectedJobId}
        onClose={() => {
          setSelectedJobId(null);
          queryClient.invalidateQueries({ queryKey: ["candidate-saved-jobs"] });
        }}
        onSelectJob={(id) => setSelectedJobId(id)}
      />
    </CandidateShell>
  );
}