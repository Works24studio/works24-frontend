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
import { extractApiErrorMessage } from "@/lib/api/client";

export default function CandidateSavedJobsPage() {
  const queryClient = useQueryClient();
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<SideToastState | null>(null);

  const savedQuery = useQuery({
    queryKey: ["candidate-saved-jobs"],
    queryFn: () => candidateEngagementApi.listSavedJobs(),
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
      queryClient.invalidateQueries({ queryKey: ["public-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-matched-jobs"] });
      queryClient.invalidateQueries({
        queryKey: ["candidate-engagement-summary"],
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Could Not Remove Bookmark",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const items = savedQuery.data?.items ?? [];

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="animate-auth-enter space-y-5">
        <div className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-xl font-semibold text-[#041E42] sm:text-2xl">
              Saved Jobs ({savedQuery.data?.total ?? items.length})
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Review bookmarked opportunities and apply before deadlines close
            </p>
          </div>
          <Link
            href="/jobs"
            className="inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            Find More Roles
          </Link>
        </div>

        {savedQuery.isLoading ? (
          <div className="space-y-3.5">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Bookmark className="mx-auto h-9 w-9 text-slate-300" />
            <h3 className="mt-3 text-base font-semibold text-[#041E42]">
              No saved jobs yet
            </h3>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Bookmark roles while browsing to compare compensation and apply
              later.
            </p>
            <Link
              href="/jobs"
              className="mt-4 inline-flex items-center rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
            >
              Browse Jobs
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((item) => {
              const { job } = item;
              const isApplied = Boolean(
                item.has_already_applied || appliedIds.has(job.id)
              );

              return (
                <article
                  key={item.saved_job_id}
                  onClick={() => setSelectedJobId(job.id)}
                  className="cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors hover:border-[#C69749]/70 sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-left text-base font-semibold text-[#041E42] transition-colors hover:text-[#9A6F26] sm:text-lg">
                          {job.job_title}
                        </h3>
                        <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-xs font-medium text-[#9A6F26]">
                          {Math.round(item.ai_match_score)}% Profile Match
                        </span>
                        {isApplied ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Applied
                          </span>
                        ) : item.is_still_accepting_applications ? (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                            Open
                          </span>
                        ) : (
                          <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            Closed
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 sm:text-sm">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                          {job.hiring_organisation_display}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {job.job_location || "India"} ({job.workplace_type})
                        </span>
                        {job.salary_min_lpa != null &&
                          job.salary_max_lpa != null && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#041E42]">
                              <IndianRupee className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                              {job.salary_min_lpa}–{job.salary_max_lpa} LPA
                            </span>
                          )}
                      </div>
                    </div>

                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="grid grid-cols-2 gap-2.5 sm:flex lg:shrink-0 lg:items-center"
                    >
                      <button
                        type="button"
                        disabled={unsaveMutation.isPending}
                        onClick={() => unsaveMutation.mutate(job.id)}
                        className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 sm:w-auto sm:text-sm"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>

                      {isApplied ? (
                        <button
                          type="button"
                          onClick={() => setSelectedJobId(job.id)}
                          className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 sm:w-auto sm:text-sm"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Applied</span>
                        </button>
                      ) : (
                        item.is_still_accepting_applications && (
                          <button
                            type="button"
                            onClick={() => setSelectedJobId(job.id)}
                            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
                          >
                            <Send className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Apply Now</span>
                          </button>
                        )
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
        onAppliedSuccess={(jobId) => {
          setAppliedIds((prev) => new Set(prev).add(jobId));
          queryClient.invalidateQueries({ queryKey: ["candidate-saved-jobs"] });
        }}
      />
    </CandidateShell>
  );
}