"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, Building2, CheckCircle2, ShieldCheck } from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";

export function GovernanceAnalyticsScreen() {
  const telemetryQuery = useQuery({
    queryKey: ["admin-jobs-telemetry"],
    queryFn: adminGovernanceApi.getJobTelemetry,
  });

  const companiesQuery = useQuery({
    queryKey: ["admin-employers-analytics"],
    queryFn: () => adminGovernanceApi.listEmployers({ limit: 100 }),
  });

  const tel = telemetryQuery.data;
  const companies = companiesQuery.data?.items ?? [];

  const verifiedOrgs = companies.filter(
    (c) => c.verification_status === "VERIFIED"
  ).length;
  const pendingOrgs = companies.filter(
    (c) => c.verification_status === "PENDING"
  ).length;
  const rejectedOrgs = companies.filter(
    (c) => c.verification_status === "REJECTED"
  ).length;
  const totalOrgs = Math.max(1, companies.length);

  const directCount = companies.filter(
    (c) => c.account_type === "DIRECT_EMPLOYER"
  ).length;
  const agencyCount = companies.filter(
    (c) => c.account_type === "RECRUITMENT_AGENCY"
  ).length;

  const jobBars = [
    {
      label: "Published Live",
      count: tel?.published_live_count ?? 0,
      color: "bg-emerald-600",
    },
    {
      label: "Pending Review",
      count: tel?.pending_review_count ?? 0,
      color: "bg-[#C69749]",
    },
    {
      label: "Drafts",
      count: tel?.draft_count ?? 0,
      color: "bg-[#041E42]",
    },
    {
      label: "Paused / Closed",
      count: tel?.paused_or_closed_count ?? 0,
      color: "bg-slate-500",
    },
    {
      label: "Rejected",
      count: tel?.rejected_count ?? 0,
      color: "bg-red-600",
    },
    {
      label: "Suspended",
      count: tel?.suspended_count ?? 0,
      color: "bg-rose-800",
    },
  ];
  const maxJobCount = Math.max(1, ...jobBars.map((b) => b.count));

  if (telemetryQuery.isLoading || companiesQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl bg-white/90" />
        <div className="h-72 animate-pulse rounded-2xl bg-white/90" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Total Organisations
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#041E42]">
            {companies.length}
          </p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Verified Rate
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {Math.round((verifiedOrgs / totalOrgs) * 100)}%
          </p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Direct vs. Agency
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#041E42]">
            {directCount} / {agencyCount}
          </p>
        </div>
        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Live Jobs Ratio
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#C69749]">
            {tel?.published_live_count ?? 0} Live
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#C69749]" />
            <h3 className="text-sm font-extrabold text-[#041E42] sm:text-base">
              Job Moderation &amp; Lifecycle Distribution
            </h3>
          </div>

          <div className="mt-5 space-y-3.5">
            {jobBars.map((bar) => {
              const pct = Math.round((bar.count / maxJobCount) * 100);
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-slate-700">{bar.label}</span>
                    <span className="text-[#041E42]">{bar.count}</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${bar.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#C69749]" />
            <h3 className="text-sm font-extrabold text-[#041E42] sm:text-base">
              Organisation Verification Funnel
            </h3>
          </div>

          <div className="mt-5 space-y-4">
            {[
              {
                label: "Verified Organisations",
                count: verifiedOrgs,
                color: "bg-emerald-600",
              },
              {
                label: "Pending Verification",
                count: pendingOrgs,
                color: "bg-[#C69749]",
              },
              {
                label: "Rejected Organisations",
                count: rejectedOrgs,
                color: "bg-red-600",
              },
            ].map((item) => {
              const pct = Math.round((item.count / totalOrgs) * 100);
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-slate-700">{item.label}</span>
                    <span className="text-[#041E42]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                    />
                  </div>
                </div>
              );
            })}

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-[#F6F7F9] p-4">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-[#041E42]" />
                <div>
                  <p className="text-[11px] font-bold text-slate-500">
                    Direct Employers
                  </p>
                  <p className="text-sm font-extrabold text-[#041E42]">
                    {directCount}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#C69749]" />
                <div>
                  <p className="text-[11px] font-bold text-slate-500">
                    Recruitment Agencies
                  </p>
                  <p className="text-sm font-extrabold text-[#041E42]">
                    {agencyCount}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}