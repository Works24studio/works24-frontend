"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BrainCircuit,
  FileUp,
  SlidersHorizontal,
  Target,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { JobDetailModal } from "@/components/shared/job-detail-modal";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { AiMatchHeaderKpis } from "@/components/candidate/ai-match/ai-match-header-kpis";
import {
  AiMatchFilterBar,
  type FitTierFilter,
  type MatchSortKey,
  type MatchViewMode,
  type WorkplaceFilter,
} from "@/components/candidate/ai-match/ai-match-filter-bar";
import { AiMatchResultsView } from "@/components/candidate/ai-match/ai-math-results-view";
import { candidateJobActionsApi } from "@/lib/api/jobs";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { PublicJobCard } from "@/types/jobs";

function AiMatchSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div
          key={n}
          className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <div className="h-6 w-28 animate-pulse rounded-full bg-[#FBF7F0]" />
            <div className="h-8 w-8 animate-pulse rounded-xl bg-slate-100" />
          </div>
          <div className="h-1.5 w-full animate-pulse rounded-full bg-slate-100" />
          <div className="h-5 w-4/5 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
          <div className="h-14 w-full animate-pulse rounded-xl bg-[#FBF7F0]/70" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

function AiMatchJobsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const selectedJobId = searchParams.get("job");

  const [searchQuery, setSearchQuery] = useState("");
  const [fitTier, setFitTier] = useState<FitTierFilter>("ALL");
  const [workplaceFilter, setWorkplaceFilter] = useState<WorkplaceFilter>("ALL");
  const [hideApplied, setHideApplied] = useState(false);
  const [sortBy, setSortBy] = useState<MatchSortKey>("match_score");
  const [viewMode, setViewMode] = useState<MatchViewMode>("cards");
  const [isRecalibrating, setIsRecalibrating] = useState(false);
  const [togglingSaveId, setTogglingSaveId] = useState<string | null>(null);
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(new Set());
  const [localUnsavedIds, setLocalUnsavedIds] = useState<Set<string>>(
    new Set()
  );
  const [localAppliedIds, setLocalAppliedIds] = useState<Set<string>>(
    new Set()
  );
  const [toast, setToast] = useState<SideToastState | null>(null);

  const aiMatchQuery = useQuery({
    queryKey: ["candidate-ai-matched-jobs-full"],
    queryFn: () => candidateJobActionsApi.getAiMatchedJobs(30),
    staleTime: 60_000,
  });

  const rawItems: PublicJobCard[] = useMemo(
    () => aiMatchQuery.data?.items ?? [],
    [aiMatchQuery.data]
  );

  const effectiveSavedIds = useMemo(() => {
    const set = new Set<string>();
    rawItems.forEach((j) => {
      if (j.is_saved && !localUnsavedIds.has(j.id)) set.add(j.id);
    });
    localSavedIds.forEach((id) => set.add(id));
    return set;
  }, [rawItems, localSavedIds, localUnsavedIds]);

  const effectiveAppliedIds = useMemo(() => {
    const set = new Set<string>();
    rawItems.forEach((j) => {
      if (j.has_applied) set.add(j.id);
    });
    localAppliedIds.forEach((id) => set.add(id));
    return set;
  }, [rawItems, localAppliedIds]);

  const syncSavedState = (jobId: string, isSaved: boolean) => {
    const id = String(jobId);
    if (isSaved) {
      setLocalUnsavedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setLocalSavedIds((prev) => new Set(prev).add(id));
    } else {
      setLocalSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setLocalUnsavedIds((prev) => new Set(prev).add(id));
    }
  };

  const kpiMetrics = useMemo(() => {
    const total = aiMatchQuery.data?.total_matched ?? rawItems.length;
    const topFit = rawItems.filter(
      (j) => (j.ai_match?.match_score ?? 0) >= 80
    ).length;
    const avg =
      rawItems.length > 0
        ? Math.round(
            rawItems.reduce(
              (sum, j) => sum + (j.ai_match?.match_score ?? 0),
              0
            ) / rawItems.length
          )
        : 0;
    const fullSkills = rawItems.filter((j) => {
      const matched = j.ai_match?.matched_skills?.length ?? 0;
      const missing = j.ai_match?.missing_skills?.length ?? 0;
      return matched > 0 && missing === 0;
    }).length;

    return { total, topFit, avg, fullSkills };
  }, [aiMatchQuery.data?.total_matched, rawItems]);

  const tierCounts = useMemo<Record<FitTierFilter, number>>(() => {
    return {
      ALL: rawItems.length,
      TOP_80: rawItems.filter((j) => (j.ai_match?.match_score ?? 0) >= 80)
        .length,
      STRONG_60: rawItems.filter((j) => {
        const s = j.ai_match?.match_score ?? 0;
        return s >= 60 && s < 80;
      }).length,
      STRETCH: rawItems.filter((j) => (j.ai_match?.match_score ?? 0) < 60)
        .length,
    };
  }, [rawItems]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rawItems
      .filter((job) => {
        const score = job.ai_match?.match_score ?? 0;
        if (fitTier === "TOP_80" && score < 80) return false;
        if (fitTier === "STRONG_60" && (score < 60 || score >= 80)) return false;
        if (fitTier === "STRETCH" && score >= 60) return false;

        if (
          workplaceFilter !== "ALL" &&
          job.workplace_type !== workplaceFilter
        ) {
          return false;
        }

        if (hideApplied && effectiveAppliedIds.has(job.id)) {
          return false;
        }

        if (q) {
          const hay = [
            job.job_title,
            job.job_location,
            job.hiring_organisation_display,
            ...(job.target_skills ?? []),
            ...(job.ai_match?.matched_skills ?? []),
            ...(job.ai_match?.missing_skills ?? []),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "match_score") {
          return (
            (b.ai_match?.match_score ?? 0) - (a.ai_match?.match_score ?? 0)
          );
        }
        const tA = a.published_at ? new Date(a.published_at).getTime() : 0;
        const tB = b.published_at ? new Date(b.published_at).getTime() : 0;
        return tB - tA;
      });
  }, [
    rawItems,
    fitTier,
    workplaceFilter,
    hideApplied,
    effectiveAppliedIds,
    searchQuery,
    sortBy,
  ]);

  const toggleSaveMutation = useMutation({
    mutationFn: async ({
      job,
      currentlySaved,
    }: {
      job: PublicJobCard;
      currentlySaved: boolean;
    }) => {
      setTogglingSaveId(job.id);
      const res = await candidateJobActionsApi.toggleSaveJob(
        job.id,
        currentlySaved
      );
      return { jobId: job.id, isSaved: res.is_saved };
    },
    onMutate: ({ job, currentlySaved }) => {
      syncSavedState(job.id, !currentlySaved);
    },
    onSuccess: ({ jobId, isSaved }) => {
      syncSavedState(jobId, isSaved);
      queryClient.invalidateQueries({ queryKey: ["candidate-saved-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement"] });
      queryClient.invalidateQueries({
        queryKey: ["candidate-engagement-summary"],
      });
      setToast({
        type: "success",
        title: isSaved ? "Saved to Bookmarks" : "Removed from Saved Jobs",
        message: isSaved
          ? "Role bookmarked for quick application."
          : "Role removed from your saved list.",
      });
    },
    onError: (err, { job, currentlySaved }) => {
      syncSavedState(job.id, currentlySaved);
      setToast({
        type: "error",
        title: "Could Not Update Bookmark",
        message: extractApiErrorMessage(err),
      });
    },
    onSettled: () => setTogglingSaveId(null),
  });

  const handleRescan = async () => {
    setIsRecalibrating(true);
    try {
      await queryClient.invalidateQueries({
        queryKey: ["candidate-ai-matched-jobs-full"],
      });
      await aiMatchQuery.refetch();
      setToast({
        type: "success",
        title: "AI Match Feed Refreshed",
        message: "Roles re-scored against your latest profile & skills.",
      });
    } finally {
      setTimeout(() => setIsRecalibrating(false), 450);
    }
  };

  const openJobModal = (jobId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("job", jobId);
    router.push(`/candidate/ai-match?${params.toString()}`, { scroll: false });
  };

  const closeJobModal = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("job");
    const qs = params.toString();
    router.push(qs ? `/candidate/ai-match?${qs}` : "/candidate/ai-match", {
      scroll: false,
    });
    queryClient.invalidateQueries({
      queryKey: ["candidate-ai-matched-jobs-full"],
    });
  };

  const handleJobApplied = (jobId: string) => {
    setLocalAppliedIds((prev) => new Set(prev).add(String(jobId)));
    queryClient.invalidateQueries({
      queryKey: ["candidate-ai-matched-jobs-full"],
    });
  };

  const isScanning = aiMatchQuery.isFetching || isRecalibrating;

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        <AiMatchHeaderKpis
          totalMatched={kpiMetrics.total}
          topFitCount={kpiMetrics.topFit}
          averageScore={kpiMetrics.avg}
          fullSkillMatchCount={kpiMetrics.fullSkills}
          isScanning={isScanning}
          onRescan={handleRescan}
        />

        <AiMatchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          fitTier={fitTier}
          onFitTierChange={setFitTier}
          workplaceFilter={workplaceFilter}
          onWorkplaceFilterChange={setWorkplaceFilter}
          hideApplied={hideApplied}
          onHideAppliedChange={setHideApplied}
          sortBy={sortBy}
          onSortByChange={setSortBy}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          tierCounts={tierCounts}
        />

        {aiMatchQuery.isLoading ? (
          <AiMatchSkeleton />
        ) : rawItems.length === 0 ? (
          <section className="animate-auth-enter rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-2xs sm:p-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] text-[#9A6F26]">
              <BrainCircuit className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-[#041E42] sm:text-lg">
              Help AI Calibrate Your Best Matches
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
              Add your core skills, preferred job titles, and work locations—or
              sync your resume—to unlock personalized 100-point job matches.
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
              <Link
                href="/candidate/cv-tools"
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2 text-xs font-medium text-white hover:bg-[#0A2E5C] sm:text-sm"
              >
                <FileUp className="h-4 w-4 text-[#C69749]" />
                <span>Sync Resume in Works24 Pulse</span>
              </Link>
              <Link
                href="/candidate/profile"
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-white px-5 py-2 text-xs font-medium text-[#9A6F26] hover:bg-[#FBF7F0] sm:text-sm"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Update Skills &amp; Preferences</span>
              </Link>
            </div>
          </section>
        ) : filteredJobs.length === 0 ? (
          <section className="animate-auth-enter rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-2xs sm:p-10">
            <Target className="mx-auto h-9 w-9 text-[#B28336]" />
            <h2 className="mt-3 text-base font-semibold text-[#041E42]">
              No matched roles fit these active filters
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Reset your fit tier or search keyword to view all{" "}
              {rawItems.length} AI-matched roles.
            </p>
            <button
              type="button"
              onClick={() => {
                setFitTier("ALL");
                setWorkplaceFilter("ALL");
                setHideApplied(false);
                setSearchQuery("");
              }}
              className="mt-4 inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-1.5 text-xs font-medium text-[#041E42] hover:bg-[#C69749] hover:text-white"
            >
              Reset Filters
            </button>
          </section>
        ) : (
          <AiMatchResultsView
            jobs={filteredJobs}
            viewMode={viewMode}
            savedIds={effectiveSavedIds}
            appliedIds={effectiveAppliedIds}
            togglingSaveId={togglingSaveId}
            onToggleSave={(job, currentlySaved) =>
              toggleSaveMutation.mutate({ job, currentlySaved })
            }
            onInspectJob={openJobModal}
          />
        )}
      </div>

      <JobDetailModal
        jobId={selectedJobId}
        onClose={closeJobModal}
        onSelectJob={openJobModal}
        onAppliedSuccess={handleJobApplied}
        onSavedChange={syncSavedState}
      />
    </CandidateShell>
  );
}

export default function CandidateAiMatchPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] text-sm font-medium text-[#041E42]">
          Loading AI Match Jobs...
        </div>
      }
    >
      <AiMatchJobsWorkspace />
    </Suspense>
  );
}