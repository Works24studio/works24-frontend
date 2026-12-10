"use client";

import { useQuery } from "@tanstack/react-query";
import { Cpu, IndianRupee, RefreshCw, Sparkles } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { adminPlatformOpsApi } from "@/lib/api/admin-platform-ops";

export default function AdminAiUsageCostsPage() {
  const usageQuery = useQuery({
    queryKey: ["admin-ai-usage-summary"],
    queryFn: adminPlatformOpsApi.getAiUsageSummary,
  });

  const data = usageQuery.data;

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <Cpu className="h-3.5 w-3.5" />
              <span>AI Management</span>
            </span>
            <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
              AI Usage &amp; Costs
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Track resume parsing runs, AI job match evaluations, estimated
              token volume, and monthly cost estimates.
            </p>
          </div>

          <button
            type="button"
            onClick={() => usageQuery.refetch()}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#C69749] ${
                usageQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh Metrics</span>
          </button>
        </section>

        {/* KPI Grid */}
        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">
              Total AI Operations
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums">
              {data
                ? data.resumes_parsed_count + data.total_ai_match_evaluations
                : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {data?.resumes_parsed_count ?? 0} parses ·{" "}
              {data?.total_ai_match_evaluations ?? 0} matches
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">
              Estimated Tokens Processed
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums">
              {data ? data.estimated_total_tokens.toLocaleString("en-IN") : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across resume &amp; JD analysis
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">
              Estimated Cost (INR)
            </p>
            <p className="mt-1.5 flex items-center gap-1 text-2xl font-semibold text-[#9A6F26] tabular-nums">
              <IndianRupee className="h-5 w-5" />
              <span>
                {data
                  ? data.estimated_total_cost_inr.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })
                  : "0.00"}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">Cumulative usage</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <p className="text-xs font-medium text-slate-500">
              Avg Resume Quality
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums">
              {data ? `${data.average_cv_quality_score}/10` : "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {data?.resumes_unreadable_count ?? 0} unreadable files flagged
            </p>
          </div>
        </section>

        {/* Feature Breakdown Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)]">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="py-3.5 pr-3 pl-5">AI Capability</th>
                <th className="px-3 py-3.5">Completed Runs</th>
                <th className="px-3 py-3.5">Est. Tokens</th>
                <th className="px-3 py-3.5">Est. Cost (INR)</th>
                <th className="py-3.5 pr-5 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.feature_breakdown ?? []).map((row) => (
                <tr key={row.feature} className="hover:bg-[#FBF7F0]/45">
                  <td className="py-3.5 pr-3 pl-5 font-semibold text-[#041E42]">
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-[#C69749]" />
                      {row.feature}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 font-semibold tabular-nums">
                    {row.total_runs}
                  </td>
                  <td className="px-3 py-3.5 text-slate-600 tabular-nums">
                    {row.estimated_tokens.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-3.5 font-semibold text-[#041E42] tabular-nums">
                    ₹{row.estimated_cost_inr.toFixed(2)}
                  </td>
                  <td className="py-3.5 pr-5 pl-3 text-right">
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}