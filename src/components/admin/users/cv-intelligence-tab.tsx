"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, RefreshCw, Search } from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

interface CvIntelligenceTabProps {
  onOpenCandidateResume: (profileId: string) => void;
  onToast: (t: SideToastState) => void;
}

export function CvIntelligenceTab({
  onOpenCandidateResume,
  onToast,
}: CvIntelligenceTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [readableFilter, setReadableFilter] = useState<
    "ALL" | "READABLE" | "UNREADABLE"
  >("ALL");

  const telemetryQuery = useQuery({
    queryKey: ["admin-cv-telemetry"],
    queryFn: adminUsersGovernanceApi.getCvTelemetry,
  });

  const analysesQuery = useQuery({
    queryKey: ["admin-cv-analyses", search, readableFilter],
    queryFn: () =>
      adminUsersGovernanceApi.listCvAnalyses({
        q: search || undefined,
        is_readable:
          readableFilter === "ALL"
            ? undefined
            : readableFilter === "READABLE",
        limit: 50,
      }),
  });

  const reanalyzeMutation = useMutation({
    mutationFn: (profileId: string) =>
      adminUsersGovernanceApi.forceReanalyzeCv(profileId),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-cv-analyses"] });
      queryClient.invalidateQueries({ queryKey: ["admin-cv-telemetry"] });
      onToast({
        type: "success",
        title: "Resume Re-Parsed",
        message: `${updated.full_name}'s CV re-analyzed (Quality: ${updated.quality_score ?? "—"}).`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Re-Analysis Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const tel = telemetryQuery.data;
  const rows = analysesQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      {/* CV Intelligence Telemetry KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {[
          {
            label: "Analyzed Resumes",
            value: tel?.total_analyzed_cvs ?? 0,
          },
          {
            label: "Unreadable PDFs",
            value: tel?.unreadable_cv_count ?? 0,
          },
          {
            label: "Avg CV Quality",
            value:
              tel?.average_quality_score != null
                ? `${tel.average_quality_score}/10`
                : "—",
          },
          {
            label: "Avg 100-Pt Match",
            value:
              tel?.average_match_percentage != null
                ? `${tel.average_match_percentage}%`
                : "—",
          },
          {
            label: "Sync Commits",
            value: tel?.total_sync_commits_logged ?? 0,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-white/80 bg-white p-3.5 shadow-2xs"
          >
            <p className="text-[10px] font-extrabold uppercase text-slate-500">
              {card.label}
            </p>
            <p className="mt-1 text-xl font-extrabold text-[#041E42]">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidate, email, filename, or SHA-256..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#041E42] sm:text-sm"
          />
        </div>

        <select
          value={readableFilter}
          onChange={(e) =>
            setReadableFilter(
              e.target.value as "ALL" | "READABLE" | "UNREADABLE"
            )
          }
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#041E42]"
        >
          <option value="ALL">All Parsed Resumes</option>
          <option value="READABLE">Readable Only</option>
          <option value="UNREADABLE">Unreadable / Scanned PDFs</option>
        </select>
      </div>

      {/* Analyses List */}
      {analysesQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl bg-white p-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm font-extrabold text-[#041E42]">
          No CV analysis records match this filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((r) => (
            <div
              key={r.analysis_id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-white/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-extrabold text-[#041E42]">
                    {r.full_name}
                  </h4>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      r.is_readable
                        ? "bg-emerald-600 text-white"
                        : "bg-red-600 text-white"
                    }`}
                  >
                    {r.is_readable ? "Readable" : "Unreadable Scan"}
                  </span>
                  {r.header_badge && (
                    <span className="rounded-full bg-[#C69749] px-2.5 py-0.5 text-[10px] font-extrabold text-[#041E42]">
                      {r.header_badge}
                    </span>
                  )}
                </div>

                <p className="truncate text-xs text-slate-600">
                  {r.cv_filename || "resume"} ({r.file_ext.toUpperCase()}) •
                  Quality: <strong>{r.quality_score ?? "—"}</strong> • Match:{" "}
                  <strong>{r.match_percentage ?? "—"}%</strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenCandidateResume(r.profile_id)}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white"
                >
                  <FileText className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Inspect</span>
                </button>

                <button
                  type="button"
                  disabled={reanalyzeMutation.isPending}
                  onClick={() => reanalyzeMutation.mutate(r.profile_id)}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-3.5 py-2 text-xs font-extrabold text-[#041E42]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Re-Parse</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}