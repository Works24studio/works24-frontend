"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Users,
  UserCheck,
} from "lucide-react";
import type { EmployerJobItem } from "@/types/employer-jobs";
import type {
  AgencyClientItem,
  EmployerTeamMember,
  HiringProfileResponse,
} from "@/types/employer";

interface EmployerKpisAndAnalyticsProps {
  profile?: HiringProfileResponse;
  jobs: EmployerJobItem[];
  team: EmployerTeamMember[];
  clients: AgencyClientItem[];
}

export function EmployerKpisAndAnalytics({
  profile,
  jobs,
  team,
  clients,
}: EmployerKpisAndAnalyticsProps) {
  const isAgency = profile?.account_type === "RECRUITMENT_AGENCY";

  const publishedCount = jobs.filter((j) => j.status === "PUBLISHED").length;
  const pendingReviewCount = jobs.filter(
    (j) => j.status === "PENDING_REVIEW"
  ).length;
  const draftCount = jobs.filter((j) => j.status === "DRAFT").length;
  const pausedOrClosedCount = jobs.filter((j) =>
    ["PAUSED", "CLOSED", "EXPIRED"].includes(j.status)
  ).length;

  const totalApplicants = jobs.reduce(
    (sum, j) => sum + (j.applications_count ?? 0),
    0
  );
  const totalOpenings = jobs
    .filter((j) => ["PUBLISHED", "PENDING_REVIEW"].includes(j.status))
    .reduce((sum, j) => sum + (j.number_of_openings ?? 1), 0);

  const orgCountStat = isAgency ? clients.length : team.length;
  const orgCountLabel = isAgency ? "Client Mandates" : "Team Members";
  const orgCountHref = isAgency ? "/employer/clients" : "/employer/team";

  const statusBreakdown = [
    {
      label: "Live & Published",
      count: publishedCount,
      barClass: "bg-emerald-600",
    },
    {
      label: "Under Review",
      count: pendingReviewCount,
      barClass: "bg-[#C69749]",
    },
    {
      label: "Drafts",
      count: draftCount,
      barClass: "bg-[#041E42]",
    },
    {
      label: "Paused / Closed",
      count: pausedOrClosedCount,
      barClass: "bg-slate-400",
    },
  ];

  const maxStatusCount = Math.max(1, ...statusBreakdown.map((s) => s.count));
  const totalJobs = Math.max(1, jobs.length);

  return (
    <div className="space-y-5">
      {/* 4 Elevated KPI Cards */}
      <section
        style={{ perspective: "1200px" }}
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <Link
          href="/employer/jobs"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_12px_24px_-8px_rgba(4,30,66,0.16)] active:translate-y-0 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Published Roles
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
              <Briefcase className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
            {publishedCount}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
            <span>{pendingReviewCount} awaiting review</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          href="/employer/jobs"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_12px_24px_-8px_rgba(4,30,66,0.16)] active:translate-y-0 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Total Applicants
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
            {totalApplicants}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
            <span>Open ATS pipeline</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/70 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Active Openings
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
            {totalOpenings}
          </p>
          <span className="mt-2 text-xs text-slate-500">
            Across {jobs.length} total job post{jobs.length === 1 ? "" : "s"}
          </span>
        </div>

        <Link
          href={orgCountHref}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.08)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_12px_24px_-8px_rgba(4,30,66,0.16)] active:translate-y-0 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              {orgCountLabel}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#C69749]/50 bg-[#FBF7F0] text-[#9A6F26] transition-colors group-hover:bg-[#041E42] group-hover:text-[#C69749]">
              <Building2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
            {orgCountStat}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F26] group-hover:text-[#041E42]">
            <span>Manage {isAgency ? "clients" : "team"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>

      {/* Graphical Breakdown: Role Status & Hiring Capacity */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#B28336]" />
              <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
                Job Pipeline Distribution
              </h3>
            </div>
            <span className="text-xs text-slate-500">{jobs.length} roles</span>
          </div>

          <div className="mt-4 space-y-3">
            {statusBreakdown.map((item) => {
              const pct =
                item.count === 0
                  ? 4
                  : Math.max(
                      12,
                      Math.round((item.count / maxStatusCount) * 100)
                    );
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-medium text-slate-700">
                      {item.label}
                    </span>
                    <span className="font-semibold text-[#041E42]">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${item.barClass}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
                {isAgency ? "Agency Mandate Summary" : "Hiring Capacity Summary"}
              </h3>
              <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                {isAgency ? "Agency Mode" : "Employer Mode"}
              </span>
            </div>

            {/* Proportional Stacked Visual Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Role Readiness Mix</span>
                <span>
                  {Math.round((publishedCount / totalJobs) * 100)}% live
                </span>
              </div>
              <div className="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  style={{
                    width: `${(publishedCount / totalJobs) * 100}%`,
                  }}
                  className="bg-emerald-600 transition-all duration-500"
                />
                <div
                  style={{
                    width: `${(pendingReviewCount / totalJobs) * 100}%`,
                  }}
                  className="bg-[#C69749] transition-all duration-500"
                />
                <div
                  style={{
                    width: `${(draftCount / totalJobs) * 100}%`,
                  }}
                  className="bg-[#041E42] transition-all duration-500"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-[#F6F7F9] p-3.5 text-xs">
            <div>
              <p className="text-slate-500">
                {isAgency ? "Registered Clients" : "Planned Hires"}
              </p>
              <p className="mt-0.5 text-base font-semibold text-[#041E42]">
                {isAgency
                  ? clients.length
                  : (profile?.planned_hires ?? "Not specified")}
              </p>
            </div>
            <div>
              <p className="text-slate-500">
                {isAgency ? "Team Size" : "Company Size"}
              </p>
              <p className="mt-0.5 text-base font-semibold text-[#041E42]">
                {isAgency
                  ? profile?.recruiter_team_size || "Not specified"
                  : profile?.company_size || "Not specified"}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}