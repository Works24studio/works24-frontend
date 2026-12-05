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
        title: "Resume Re-Checked",
        message: `${updated.full_name}'s resume was re-checked (Quality: ${
          updated.cv_quality_score ?? "—"
        }).`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Resume Check Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const tel = telemetryQuery.data;
  const rows = analysesQuery.data?.items ?? [];

  return (
    <div className="space-y-4">
      {/* CV Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          {
            label: "Profiles Checked",
            value: tel?.with_cv_count ?? tel?.total_profiles ?? 0,
          },
          {
            label: "Total Profiles",
            value: tel?.total_profiles ?? 0,
          },
          {
            label: "Unreadable PDFs",
            value: tel?.unreadable_cv_count ?? 0,
          },
          {
            label: "Avg Resume Quality",
            value:
              tel?.avg_quality_score != null
                ? `${tel.avg_quality_score}/10`
                : "—",
          },
          {
            label: "Avg Profile Match",
            value:
              tel?.avg_match_score != null ? `${tel.avg_match_score}%` : "—",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]"
          >
            <p className="text-[11px] font-medium text-slate-500">
              {card.label}
            </p>
            <p className="mt-1 text-xl font-semibold text-[#041E42] tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by candidate name, email, or resume file..."
            className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <select
          value={readableFilter}
          onChange={(e) =>
            setReadableFilter(
              e.target.value as "ALL" | "READABLE" | "UNREADABLE"
            )
          }
          className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
        >
          <option value="ALL">All Resumes</option>
          <option value="READABLE">Readable Only</option>
          <option value="UNREADABLE">Unreadable / Scanned PDFs</option>
        </select>
      </div>

      {/* Analyses List */}
      {analysesQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs font-medium text-[#041E42] sm:text-sm">
          No resume check records match this filter.
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((r) => (
            <div
              key={r.profile_id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#041E42]">
                    {r.full_name}
                  </h3>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      r.is_readable !== false
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {r.is_readable !== false ? "Readable" : "Unreadable Scan"}
                  </span>
                  {r.sync_badge && (
                    <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                      {r.sync_badge}
                    </span>
                  )}
                </div>

                <p className="truncate text-xs text-slate-600">
                  {r.cv_filename || "Resume"} · Quality:{" "}
                  <strong className="text-[#041E42]">
                    {r.cv_quality_score != null
                      ? `${r.cv_quality_score}/10`
                      : "—"}
                  </strong>{" "}
                  · Match:{" "}
                  <strong className="text-[#041E42]">
                    {r.cv_match_score != null ? `${r.cv_match_score}%` : "—"}
                  </strong>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenCandidateResume(r.profile_id)}
                  className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-medium text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Inspect</span>
                </button>

                <button
                  type="button"
                  disabled={reanalyzeMutation.isPending}
                  onClick={() => reanalyzeMutation.mutate(r.profile_id)}
                  className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:bg-[#C69749] hover:text-[#041E42] active:scale-[0.98] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      reanalyzeMutation.isPending ? "animate-spin" : ""
                    }`}
                  />
                  <span>Re-Check</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}