"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import { adminApplicationsApi } from "@/lib/api/admin-applications";
import { getStageProgressMeta } from "@/components/admin/users/application-detail-modal";

export function GovernanceAnalyticsScreen() {
  const telemetryQuery = useQuery({
    queryKey: ["admin-jobs-telemetry"],
    queryFn: adminGovernanceApi.getJobTelemetry,
    refetchInterval: 30_000,
  });

  const companiesQuery = useQuery({
    queryKey: ["admin-employers-analytics"],
    queryFn: () => adminGovernanceApi.listEmployers({ limit: 100 }),
    refetchInterval: 30_000,
  });

  const appTelemetryQuery = useQuery({
    queryKey: ["admin-applications-telemetry"],
    queryFn: adminApplicationsApi.getTelemetry,
    refetchInterval: 30_000,
  });

  const tel = telemetryQuery.data;
  const companies = companiesQuery.data?.items ?? [];
  const totalOrgs = companiesQuery.data?.total ?? companies.length;
  const appTel = appTelemetryQuery.data;

  const verifiedOrgs = companies.filter(
    (c) => c.verification_status === "VERIFIED"
  ).length;
  const pendingOrgs = companies.filter(
    (c) => c.verification_status === "PENDING"
  ).length;
  const rejectedOrgs = companies.filter(
    (c) => c.verification_status === "REJECTED"
  ).length;
  const denomOrgs = Math.max(1, companies.length);

  const directCount = companies.filter(
    (c) => c.account_type === "DIRECT_EMPLOYER"
  ).length;
  const agencyCount = companies.filter(
    (c) => c.account_type === "RECRUITMENT_AGENCY"
  ).length;

  const totalApps = appTel?.total_applications ?? 0;
  const hiredCount = appTel?.hired_count ?? 0;
  const hireRate =
    totalApps > 0 ? Math.round((hiredCount / totalApps) * 100) : 0;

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
      color: "bg-red-800",
    },
  ];
  const maxJobCount = Math.max(1, ...jobBars.map((b) => b.count));

  const atsStages = [
    { key: "APPLIED", label: "Applied", count: appTel?.applied_count ?? 0 },
    { key: "VIEWED", label: "Viewed", count: appTel?.viewed_count ?? 0 },
    {
      key: "SHORTLISTED",
      label: "Shortlisted",
      count: appTel?.shortlisted_count ?? 0,
    },
    {
      key: "INTERVIEW_SCHEDULED",
      label: "Interview Scheduled",
      count: appTel?.interview_scheduled_count ?? 0,
    },
    { key: "OFFERED", label: "Offered", count: appTel?.offered_count ?? 0 },
    { key: "HIRED", label: "Hired", count: appTel?.hired_count ?? 0 },
  ];

  if (
    telemetryQuery.isLoading ||
    companiesQuery.isLoading ||
    appTelemetryQuery.isLoading
  ) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Accurate KPI Cards */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Total Organisations
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
            {totalOrgs}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {directCount} direct · {agencyCount} agencies
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Verification Rate
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums sm:text-3xl">
            {Math.round((verifiedOrgs / denomOrgs) * 100)}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {verifiedOrgs} verified · {pendingOrgs} pending
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">Live Published Jobs</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
            {tel?.published_live_count ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {tel?.pending_review_count ?? 0} awaiting review
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            ATS Applications &amp; Hires
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] tabular-nums sm:text-3xl">
            {totalApps}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hiredCount} hired ({hireRate}% conversion)
          </p>
        </div>
      </section>

      {/* Visual Breakdown Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Job Lifecycle Chart */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#B28336]" />
            <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
              Job Moderation &amp; Lifecycle Distribution
            </h3>
          </div>

          <div className="mt-5 space-y-3.5">
            {jobBars.map((bar) => {
              const pct = Math.round((bar.count / maxJobCount) * 100);
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700">{bar.label}</span>
                    <span className="font-semibold text-[#041E42] tabular-nums">
                      {bar.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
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

        {/* Organisation Verification + ATS Pipeline Funnel */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#B28336]" />
              <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
                Organisation Verification Funnel
              </h3>
            </div>

            <div className="mt-4 space-y-3.5">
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
                const pct = Math.round((item.count / denomOrgs) * 100);
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-700">{item.label}</span>
                      <span className="font-semibold text-[#041E42] tabular-nums">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F6F7F9] p-3.5">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4 shrink-0 text-[#041E42]" />
                  <div>
                    <p className="text-[11px] text-slate-500">
                      Direct Employers
                    </p>
                    <p className="text-sm font-semibold text-[#041E42] tabular-nums">
                      {directCount}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B28336]" />
                  <div>
                    <p className="text-[11px] text-slate-500">
                      Recruitment Agencies
                    </p>
                    <p className="text-sm font-semibold text-[#041E42] tabular-nums">
                      {agencyCount}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-[#B28336]" />
                <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
                  ATS Application Progression
                </h3>
              </div>
              {appTel?.average_ai_match_score != null && (
                <span className="whitespace-nowrap rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6F26]">
                  Avg Fit: {appTel.average_ai_match_score}%
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3">
              {atsStages.map((st) => {
                const meta = getStageProgressMeta(st.key);
                const pct = Math.round(
                  (st.count / Math.max(1, totalApps)) * 100
                );
                return (
                  <div key={st.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-700">{st.label}</span>
                      <span className="font-semibold text-[#041E42] tabular-nums">
                        {st.count} ({pct}%)
                      </span>
                    </div>
                    <div
                      className={`h-2 w-full overflow-hidden rounded-full ${meta.trackColor}`}
                    >
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${meta.barColor}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}