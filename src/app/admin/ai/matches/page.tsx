"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, Search, Sparkles } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminApplicationsApi } from "@/lib/api/admin-applications";
import { adminPlatformOpsApi } from "@/lib/api/admin-platform-ops";
import {
  ApplicationDetailModal,
  getFitScoreBarColor,
  getStageProgressMeta,
} from "@/components/admin/users/application-detail-modal";
import { CandidateDossierModal } from "@/components/admin/users/candidate-dossier-modal";

export default function AdminAiMatchesPage() {
  const [search, setSearch] = useState("");
  const [minMatchScore, setMinMatchScore] = useState<number>(1);
  const [selectedApplicationId, setSelectedApplicationId] = useState<
    string | null
  >(null);
  const [dossierProfileId, setDossierProfileId] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const summaryQuery = useQuery({
    queryKey: ["admin-ai-usage-summary"],
    queryFn: adminPlatformOpsApi.getAiUsageSummary,
  });

  const appsQuery = useQuery({
    queryKey: ["admin-ai-match-applications", search, minMatchScore],
    queryFn: () =>
      adminApplicationsApi.listApplications({
        q: search || undefined,
        min_match_score: minMatchScore > 0 ? minMatchScore : undefined,
        limit: 80,
      }),
  });

  const sum = summaryQuery.data;
  const items = appsQuery.data?.items ?? [];

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Management</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            AI Match Jobs
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Inspect candidate-to-job AI match scores, skill gap evaluations, and
            role fit distributions across active applications.
          </p>
        </section>

        {/* KPI Strip */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Evaluated Matches
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums">
              {sum?.total_ai_match_evaluations ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Strong Matches (75%+)
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums">
              {sum?.strong_matches_count ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Moderate Matches (50–74%)
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] tabular-nums">
              {sum?.moderate_matches_count ?? "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Average AI Match Score
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums">
              {sum ? `${sum.average_ai_match_score}%` : "—"}
            </p>
          </div>
        </section>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate, job title, or company..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={minMatchScore}
            onChange={(e) => setMinMatchScore(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs font-medium text-[#041E42] sm:text-sm"
          >
            <option value={1}>All AI Scored Applications</option>
            <option value={75}>Strong Fit Only (75%+)</option>
            <option value={50}>Moderate &amp; Strong (50%+)</option>
            <option value={0}>Include Unscored (0%+)</option>
          </select>
        </div>

        {/* Table */}
        {appsQuery.isLoading ? (
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-14 animate-pulse rounded-xl bg-[#F6F7F9]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-[#041E42]">
            No AI job match evaluations found for the selected threshold.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)]">
            <table className="w-full min-w-[920px] table-fixed border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[24%] py-3.5 pr-3 pl-5">Candidate</th>
                  <th className="w-[25%] px-3 py-3.5">Job &amp; Organisation</th>
                  <th className="w-[22%] px-3 py-3.5">AI Match Score</th>
                  <th className="w-[15%] px-3 py-3.5">ATS Stage</th>
                  <th className="w-[14%] py-3.5 pr-5 pl-3 text-right">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((app) => {
                  const stageMeta = getStageProgressMeta(app.status);
                  return (
                    <tr
                      key={app.application_id}
                      className="align-middle hover:bg-[#FBF7F0]/45"
                    >
                      <td className="py-3.5 pr-3 pl-5">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {app.candidate_name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {app.candidate_email}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="truncate font-semibold text-[#041E42]">
                          {app.job_title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {app.company_name}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#041E42]">
                          <span>{app.ai_match_score}% Fit</span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{
                              width: `${Math.min(100, app.ai_match_score)}%`,
                            }}
                            className={`h-full rounded-full ${getFitScoreBarColor(
                              app.ai_match_score
                            )}`}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${stageMeta.badgeClass}`}
                        >
                          {stageMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 pr-5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedApplicationId(app.application_id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0A2E5C]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ApplicationDetailModal
        applicationId={selectedApplicationId}
        onClose={() => setSelectedApplicationId(null)}
        onOpenCandidateDossier={(pid) => setDossierProfileId(pid)}
        onNotify={setToast}
      />

      <CandidateDossierModal
        profileId={dossierProfileId}
        initialTab="overview"
        onClose={() => setDossierProfileId(null)}
        onNotify={setToast}
      />
    </AdminShell>
  );
}