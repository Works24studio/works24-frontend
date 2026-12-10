"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Eye,
  Filter,
  Info,
  RefreshCw,
  Search,
  Table2,
  UserCheck,
  Users,
} from "lucide-react";
import { adminApplicationsApi } from "@/lib/api/admin-applications";
import {
  ApplicationDetailModal,
  getFitScoreBarColor,
  getStageProgressMeta,
  STAGE_GUIDE_ITEMS,
} from "@/components/admin/users/application-detail-modal";
import type { SideToastState } from "@/components/shared/side-toast";
import type { AdminApplicationListItem } from "@/types/admin-applications";

type AtsSubView = "table" | "company" | "candidate" | "analytics";

interface AtsApplicationTrackerTabProps {
  initialStatusFilter?: string;
  onOpenCandidateDossier: (profileId: string) => void;
  onNotify: (toast: SideToastState) => void;
}

const STAGE_OPTIONS = [
  { value: "", label: "All Pipeline Stages" },
  { value: "APPLIED", label: "Applied" },
  { value: "VIEWED", label: "Viewed" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEW_SCHEDULED", label: "Interview Scheduled" },
  { value: "OFFERED", label: "Offered" },
  { value: "HIRED", label: "Hired" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

export function AtsApplicationTrackerTab({
  initialStatusFilter = "",
  onOpenCandidateDossier,
  onNotify,
}: AtsApplicationTrackerTabProps) {
  const [subView, setSubView] = useState<AtsSubView>("table");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [minMatchFilter, setMinMatchFilter] = useState<number | undefined>(
    undefined
  );
  const [companyIdFilter, setCompanyIdFilter] = useState<string>("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  );
  const [selectedApplicationId, setSelectedApplicationId] = useState<
    string | null
  >(null);
  const [tableStageGuideOpen, setTableStageGuideOpen] = useState(false);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  // Real-time Telemetry KPIs
  const telemetryQuery = useQuery({
    queryKey: ["admin-applications-telemetry"],
    queryFn: adminApplicationsApi.getTelemetry,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  // Real-time Applications Stream
  const applicationsQuery = useQuery({
    queryKey: [
      "admin-applications",
      statusFilter,
      companyIdFilter,
      minMatchFilter,
      searchTerm,
    ],
    queryFn: () =>
      adminApplicationsApi.listApplications({
        status: statusFilter || undefined,
        company_id: companyIdFilter || undefined,
        min_match_score: minMatchFilter,
        q: searchTerm || undefined,
        limit: 100,
        offset: 0,
      }),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const tel = telemetryQuery.data;
  const items = applicationsQuery.data?.items ?? [];
  const totalMatching = applicationsQuery.data?.total ?? items.length;

  // Group by Company
  const companyGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        company_id: string;
        company_name: string;
        hiring_account_type?: string | null;
        applications: AdminApplicationListItem[];
        avgMatch: number;
        activeCount: number;
        hiredCount: number;
      }
    >();

    items.forEach((app) => {
      const existing = map.get(app.company_id);
      const isProgressed = [
        "SHORTLISTED",
        "INTERVIEW_SCHEDULED",
        "OFFERED",
        "HIRED",
      ].includes(app.status);
      if (!existing) {
        map.set(app.company_id, {
          company_id: app.company_id,
          company_name: app.company_name,
          hiring_account_type: app.hiring_account_type,
          applications: [app],
          avgMatch: app.ai_match_score,
          activeCount: isProgressed ? 1 : 0,
          hiredCount: app.status === "HIRED" ? 1 : 0,
        });
      } else {
        existing.applications.push(app);
        existing.avgMatch += app.ai_match_score;
        if (isProgressed) existing.activeCount += 1;
        if (app.status === "HIRED") existing.hiredCount += 1;
      }
    });

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        avgMatch: Math.round(g.avgMatch / Math.max(1, g.applications.length)),
      }))
      .sort((a, b) => b.applications.length - a.applications.length);
  }, [items]);

  // Group by Candidate
  const candidateGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        candidate_profile_id: string;
        candidate_name: string;
        candidate_email: string;
        candidate_phone?: string | null;
        applications: AdminApplicationListItem[];
        avgMatch: number;
        furthestApp: AdminApplicationListItem;
      }
    >();

    items.forEach((app) => {
      const existing = map.get(app.candidate_profile_id);
      if (!existing) {
        map.set(app.candidate_profile_id, {
          candidate_profile_id: app.candidate_profile_id,
          candidate_name: app.candidate_name,
          candidate_email: app.candidate_email,
          candidate_phone: app.candidate_phone,
          applications: [app],
          avgMatch: app.ai_match_score,
          furthestApp: app,
        });
      } else {
        existing.applications.push(app);
        existing.avgMatch += app.ai_match_score;
        const currentPct = getStageProgressMeta(
          existing.furthestApp.status
        ).percent;
        const nextPct = getStageProgressMeta(app.status).percent;
        if (nextPct > currentPct) {
          existing.furthestApp = app;
        }
      }
    });

    return Array.from(map.values())
      .map((g) => ({
        ...g,
        avgMatch: Math.round(g.avgMatch / Math.max(1, g.applications.length)),
      }))
      .sort((a, b) => b.applications.length - a.applications.length);
  }, [items]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: prev[key] === undefined ? false : !prev[key],
    }));
  };

  const handleManualSync = () => {
    telemetryQuery.refetch();
    applicationsQuery.refetch();
  };

  const isRefreshing =
    telemetryQuery.isFetching || applicationsQuery.isFetching;

  const funnelStages = [
    { key: "APPLIED", label: "Applied", count: tel?.applied_count ?? 0 },
    { key: "VIEWED", label: "Viewed", count: tel?.viewed_count ?? 0 },
    {
      key: "SHORTLISTED",
      label: "Shortlisted",
      count: tel?.shortlisted_count ?? 0,
    },
    {
      key: "INTERVIEW_SCHEDULED",
      label: "Interview Scheduled",
      count: tel?.interview_scheduled_count ?? 0,
    },
    { key: "OFFERED", label: "Offered", count: tel?.offered_count ?? 0 },
    { key: "HIRED", label: "Hired", count: tel?.hired_count ?? 0 },
    { key: "REJECTED", label: "Rejected", count: tel?.rejected_count ?? 0 },
    { key: "WITHDRAWN", label: "Withdrawn", count: tel?.withdrawn_count ?? 0 },
  ];

  const fitBuckets = useMemo(() => {
    const strong = items.filter((a) => a.ai_match_score >= 75).length;
    const moderate = items.filter(
      (a) => a.ai_match_score >= 50 && a.ai_match_score < 75
    ).length;
    const low = items.filter((a) => a.ai_match_score < 50).length;
    return [
      {
        label: "Strong Fit (75% – 100%)",
        count: strong,
        barClass: "bg-emerald-600",
      },
      {
        label: "Moderate Fit (50% – 74%)",
        count: moderate,
        barClass: "bg-[#C69749]",
      },
      {
        label: "Low Fit (Below 50%)",
        count: low,
        barClass: "bg-amber-500",
      },
    ];
  }, [items]);

  return (
    <div className="space-y-5">
      {/* Real-Time Telemetry KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]">
          <p className="text-[11px] font-medium text-slate-500">
            Total Applications
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#041E42] tabular-nums">
            {tel?.total_applications ?? totalMatching}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Across all companies
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]">
          <p className="text-[11px] font-medium text-slate-500">
            New &amp; Viewed
          </p>
          <p className="mt-1 text-2xl font-semibold text-sky-700 tabular-nums">
            {(tel?.applied_count ?? 0) + (tel?.viewed_count ?? 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {tel?.applied_count ?? 0} new · {tel?.viewed_count ?? 0} viewed
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]">
          <p className="text-[11px] font-medium text-slate-500">Shortlisted</p>
          <p className="mt-1 text-2xl font-semibold text-[#9A6F26] tabular-nums">
            {tel?.shortlisted_count ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Selected for next step
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]">
          <p className="text-[11px] font-medium text-slate-500">Interviews</p>
          <p className="mt-1 text-2xl font-semibold text-indigo-700 tabular-nums">
            {tel?.interview_scheduled_count ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Active interview rounds
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]">
          <p className="text-[11px] font-medium text-slate-500">
            Offered &amp; Hired
          </p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700 tabular-nums">
            {(tel?.offered_count ?? 0) + (tel?.hired_count ?? 0)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {tel?.offered_count ?? 0} offered · {tel?.hired_count ?? 0} hired
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]">
          <p className="text-[11px] font-medium text-slate-500">
            Avg Fit &amp; Closed
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#041E42] tabular-nums">
            {tel?.average_ai_match_score != null
              ? `${tel.average_ai_match_score}%`
              : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {(tel?.rejected_count ?? 0) + (tel?.withdrawn_count ?? 0)} closed
          </p>
        </div>
      </section>

      {/* View Switcher & Live Sync Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
          {(
            [
              {
                key: "table",
                label: "Tabular View",
                icon: Table2,
              },
              {
                key: "company",
                label: "Company-Wise View",
                icon: Building2,
              },
              {
                key: "candidate",
                label: "Candidate View",
                icon: Users,
              },
              {
                key: "analytics",
                label: "Graphical Analyser",
                icon: BarChart3,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubView(tab.key)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 transition-colors ${
                    active ? "text-[#C69749]" : "text-slate-500"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
            <span>Live Sync (30s)</span>
          </span>
          <button
            type="button"
            onClick={handleManualSync}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-medium text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#B28336] ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span>Sync Now</span>
          </button>
        </div>
      </div>

      {/* Filter Control Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search candidate name, email, job title, or company..."
            className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="hidden h-3.5 w-3.5 text-[#B28336] sm:block" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            {STAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={minMatchFilter ?? ""}
            onChange={(e) =>
              setMinMatchFilter(
                e.target.value ? Number(e.target.value) : undefined
              )
            }
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="">All Fit Scores</option>
            <option value="80">80%+ Strong Fit</option>
            <option value="65">65%+ Good Fit</option>
            <option value="50">50%+ Moderate Fit</option>
          </select>

          {companyIdFilter && (
            <button
              type="button"
              onClick={() => setCompanyIdFilter("")}
              className="cursor-pointer rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-2 text-xs font-medium text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
            >
              Clear Company Filter ×
            </button>
          )}
        </div>
      </div>

      {/* Sub-View Content */}
      <div
        key={subView}
        className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        {applicationsQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Briefcase className="mx-auto h-10 w-10 text-[#B28336]" />
            <p className="mt-3 text-base font-semibold text-[#041E42]">
              No applications match your current filters
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing the stage or search filter to inspect all platform
              applications.
            </p>
          </div>
        ) : (
          <>
            {/* 1. TABULAR VIEW */}
            {subView === "table" && (
              <>
                <div className="hidden overflow-visible rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1040px] table-fixed border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                          <th className="w-[23%] py-3.5 pr-3 pl-5">
                            Candidate
                          </th>
                          <th className="w-[24%] px-3 py-3.5">
                            Role &amp; Hiring Organisation
                          </th>
                          <th className="w-[12%] px-3 py-3.5">Fit Score</th>
                          <th className="w-[21%] px-3 py-3.5">
                            <div
                              onMouseEnter={() => setTableStageGuideOpen(true)}
                              onMouseLeave={() => setTableStageGuideOpen(false)}
                              className="relative inline-flex items-center gap-1.5"
                            >
                              <span>ATS Stage &amp; Progress</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setTableStageGuideOpen((prev) => !prev)
                                }
                                aria-label="Pipeline stage legend"
                                className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 hover:border-[#C69749] hover:text-[#041E42]"
                              >
                                <Info className="h-2.5 w-2.5 text-[#B28336]" />
                              </button>

                              {tableStageGuideOpen && (
                                <div
                                  role="tooltip"
                                  className="animate-[fadeSlideUp_150ms_cubic-bezier(0.22,1,0.36,1)_both] absolute top-6 left-0 z-30 w-64 rounded-xl border border-slate-200 bg-white p-3 text-left font-normal tracking-normal normal-case shadow-xl"
                                >
                                  <p className="text-[11px] font-semibold text-[#041E42]">
                                    Pipeline Progress Colors
                                  </p>
                                  <div className="mt-2 space-y-1">
                                    {STAGE_GUIDE_ITEMS.map((st) => {
                                      const meta = getStageProgressMeta(st.key);
                                      return (
                                        <div
                                          key={st.key}
                                          className="flex items-center justify-between text-[11px]"
                                        >
                                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                                            <span
                                              className={`h-2 w-2 rounded-full ${meta.dotColor}`}
                                            />
                                            <span>{st.label}</span>
                                          </span>
                                          <span className="font-medium text-slate-500 tabular-nums">
                                            {st.percent}%
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </th>
                          <th className="w-[9%] px-3 py-3.5">Applied</th>
                          <th className="w-[11%] py-3.5 pr-5 pl-3 text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {items.map((app) => {
                          const stage = getStageProgressMeta(app.status);
                          return (
                            <tr
                              key={app.application_id}
                              onClick={() =>
                                setSelectedApplicationId(app.application_id)
                              }
                              className="cursor-pointer transition-colors duration-150 hover:bg-[#FBF7F0]/55"
                            >
                              {/* 1. Candidate */}
                              <td className="py-3.5 pr-3 pl-5 align-middle">
                                <p className="truncate text-sm font-semibold text-[#041E42]">
                                  {app.candidate_name}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                  {app.candidate_email}
                                </p>
                                {app.candidate_phone && (
                                  <p className="mt-0.5 text-[11px] text-slate-400">
                                    {app.candidate_phone}
                                  </p>
                                )}
                              </td>

                              {/* 2. Role & Hiring Organisation */}
                              <td className="px-3 py-3.5 align-middle">
                                <p className="truncate font-semibold text-[#041E42]">
                                  {app.job_title}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
                                  {app.company_name}
                                </p>
                                {app.client_company_name && (
                                  <span className="mt-1 inline-block rounded-md border border-[#C69749]/60 bg-[#FBF7F0] px-1.5 py-0.5 text-[10px] font-medium text-[#9A6F26]">
                                    Client: {app.client_company_name}
                                  </span>
                                )}
                              </td>

                              {/* 3. Fit Score */}
                              <td className="px-3 py-3.5 align-middle">
                                <span className="text-xs font-semibold text-[#041E42] tabular-nums">
                                  {app.ai_match_score}%
                                </span>
                                <div className="mt-1.5 h-1.5 w-full max-w-[96px] overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        app.ai_match_score
                                      )}%`,
                                    }}
                                    className={`h-full rounded-full transition-all duration-300 ${getFitScoreBarColor(
                                      app.ai_match_score
                                    )}`}
                                  />
                                </div>
                              </td>

                              {/* 4. ATS Stage & Dynamic Progress */}
                              <td className="px-3 py-3.5 align-middle">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`truncate rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${stage.badgeClass}`}
                                  >
                                    {stage.label}
                                  </span>
                                  <span className="shrink-0 text-[11px] font-medium text-slate-500 tabular-nums">
                                    {stage.percent}%
                                  </span>
                                </div>
                                <div
                                  className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${stage.trackColor}`}
                                >
                                  <div
                                    style={{ width: `${stage.percent}%` }}
                                    className={`h-full rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${stage.barColor}`}
                                  />
                                </div>
                              </td>

                              {/* 5. Applied Date */}
                              <td className="px-3 py-3.5 align-middle text-[11px] whitespace-nowrap text-slate-600">
                                {new Date(app.applied_at).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "2-digit",
                                  }
                                )}
                              </td>

                              {/* 6. Aligned Actions */}
                              <td
                                onClick={(e) => e.stopPropagation()}
                                className="py-3.5 pr-5 pl-3 text-right align-middle"
                              >
                                <div className="inline-flex flex-col items-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedApplicationId(
                                        app.application_id
                                      )
                                    }
                                    className="inline-flex min-w-[78px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#041E42] px-2.5 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98]"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                                    <span>Audit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onOpenCandidateDossier(
                                        app.candidate_profile_id
                                      )
                                    }
                                    className="cursor-pointer text-[11px] font-medium text-[#9A6F26] transition-colors hover:text-[#041E42]"
                                  >
                                    View Profile
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile & Tablet Cards */}
                <div className="space-y-3 lg:hidden">
                  {items.map((app) => {
                    const stage = getStageProgressMeta(app.status);
                    return (
                      <article
                        key={app.application_id}
                        onClick={() =>
                          setSelectedApplicationId(app.application_id)
                        }
                        className="cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:border-[#C69749]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-[#041E42]">
                              {app.candidate_name}
                            </h3>
                            <p className="truncate text-xs text-slate-600">
                              {app.job_title} · {app.company_name}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${stage.badgeClass}`}
                          >
                            {stage.label}
                          </span>
                        </div>

                        <div
                          className={`mt-3 h-2 w-full overflow-hidden rounded-full ${stage.trackColor}`}
                        >
                          <div
                            style={{ width: `${stage.percent}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${stage.barColor}`}
                          />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                          <span>
                            Fit:{" "}
                            <strong className="text-[#041E42]">
                              {app.ai_match_score}%
                            </strong>
                          </span>
                          <span>
                            Applied{" "}
                            {new Date(app.applied_at).toLocaleDateString(
                              "en-IN"
                            )}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}

            {/* 2. COMPANY-WISE VIEW */}
            {subView === "company" && (
              <div className="space-y-3.5">
                {companyGroups.map((group) => {
                  const isOpen = expandedGroups[group.company_id] ?? true;
                  return (
                    <div
                      key={group.company_id}
                      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)]"
                    >
                      <div
                        onClick={() => toggleGroup(group.company_id)}
                        className="flex cursor-pointer flex-col justify-between gap-3 bg-[#F6F7F9]/80 p-4 transition-colors hover:bg-[#FBF7F0]/60 sm:flex-row sm:items-center sm:px-5"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Building2 className="h-4 w-4 shrink-0 text-[#B28336]" />
                            <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                              {group.company_name}
                            </h3>
                            {group.hiring_account_type && (
                              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                {group.hiring_account_type.replaceAll("_", " ")}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600">
                            <strong>{group.applications.length}</strong>{" "}
                            applications ·{" "}
                            <strong>{group.activeCount}</strong> shortlisted /
                            interviewing ·{" "}
                            <strong>{group.hiredCount}</strong> hired · Avg Fit{" "}
                            <strong>{group.avgMatch}%</strong>
                          </p>
                        </div>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setCompanyIdFilter(group.company_id);
                              setSubView("table");
                            }}
                            className="cursor-pointer rounded-xl border border-[#C69749] bg-white px-3 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                          >
                            Filter Table
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleGroup(group.company_id)}
                            aria-label="Toggle company applications"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-[#041E42]"
                          >
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="divide-y divide-slate-100 p-4 sm:px-5">
                          {group.applications.map((app) => {
                            const stage = getStageProgressMeta(app.status);
                            return (
                              <div
                                key={app.application_id}
                                onClick={() =>
                                  setSelectedApplicationId(app.application_id)
                                }
                                className="flex cursor-pointer flex-col justify-between gap-2 py-3 transition-colors hover:bg-[#FBF7F0]/40 sm:flex-row sm:items-center"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-[#041E42] sm:text-sm">
                                    {app.candidate_name}{" "}
                                    <span className="font-normal text-slate-400">
                                      →
                                    </span>{" "}
                                    <span className="font-medium text-slate-700">
                                      {app.job_title}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {app.candidate_email}
                                    {app.client_company_name
                                      ? ` · Client: ${app.client_company_name}`
                                      : ""}
                                  </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-3">
                                  <div className="w-24">
                                    <div
                                      className={`h-1.5 w-full overflow-hidden rounded-full ${stage.trackColor}`}
                                    >
                                      <div
                                        style={{ width: `${stage.percent}%` }}
                                        className={`h-full rounded-full ${stage.barColor}`}
                                      />
                                    </div>
                                  </div>
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${stage.badgeClass}`}
                                  >
                                    {stage.label}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 3. CANDIDATE VIEW */}
            {subView === "candidate" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {candidateGroups.map((cand) => {
                  const furthestStage = getStageProgressMeta(
                    cand.furthestApp.status
                  );
                  return (
                    <div
                      key={cand.candidate_profile_id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:border-[#C69749] sm:p-5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                              {cand.candidate_name}
                            </h3>
                            <p className="truncate text-xs text-slate-500">
                              {cand.candidate_email}
                              {cand.candidate_phone
                                ? ` · ${cand.candidate_phone}`
                                : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCandidateDossier(cand.candidate_profile_id)
                            }
                            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0A2E5C]"
                          >
                            <UserCheck className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Candidate Profile</span>
                          </button>
                        </div>

                        <div className="mt-3 rounded-xl bg-[#F6F7F9]/80 p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-600">
                              Furthest Stage:{" "}
                              <strong className="text-[#041E42]">
                                {furthestStage.label}
                              </strong>
                            </span>
                            <span className="font-semibold text-[#041E42]">
                              Avg Fit: {cand.avgMatch}%
                            </span>
                          </div>
                          <div
                            className={`mt-2 h-2 w-full overflow-hidden rounded-full ${furthestStage.trackColor}`}
                          >
                            <div
                              style={{ width: `${furthestStage.percent}%` }}
                              className={`h-full rounded-full transition-all duration-300 ${furthestStage.barColor}`}
                            />
                          </div>
                        </div>

                        <div className="mt-3 divide-y divide-slate-100">
                          {cand.applications.map((app) => {
                            const st = getStageProgressMeta(app.status);
                            return (
                              <div
                                key={app.application_id}
                                onClick={() =>
                                  setSelectedApplicationId(app.application_id)
                                }
                                className="flex cursor-pointer items-center justify-between gap-2 py-2 text-xs transition-colors hover:bg-[#FBF7F0]/50"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-[#041E42]">
                                    {app.job_title}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">
                                    {app.company_name} · {app.ai_match_score}%
                                    Fit
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                                >
                                  {st.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 4. GRAPHICAL ANALYSER */}
            {subView === "analytics" && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-[#041E42]">
                      Platform ATS Funnel Distribution
                    </h2>
                    <span className="text-xs font-medium text-slate-500">
                      {tel?.total_applications ?? items.length} total
                    </span>
                  </div>

                  <div className="space-y-3">
                    {funnelStages.map((st) => {
                      const meta = getStageProgressMeta(st.key);
                      const denom = Math.max(
                        1,
                        tel?.total_applications ?? items.length
                      );
                      const pct = Math.round((st.count / denom) * 100);
                      return (
                        <div key={st.key} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between font-medium text-[#041E42]">
                            <span>{st.label}</span>
                            <span className="tabular-nums">
                              {st.count} ({pct}%)
                            </span>
                          </div>
                          <div
                            className={`h-2.5 w-full overflow-hidden rounded-full ${meta.trackColor}`}
                          >
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                    <h2 className="text-base font-semibold text-[#041E42]">
                      Candidate Fit Score Distribution
                    </h2>
                    {fitBuckets.map((b) => {
                      const pct = Math.round(
                        (b.count / Math.max(1, items.length)) * 100
                      );
                      return (
                        <div key={b.label} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between font-medium text-[#041E42]">
                            <span>{b.label}</span>
                            <span className="tabular-nums">
                              {b.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full rounded-full transition-all duration-300 ${b.barClass}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                    <h2 className="text-base font-semibold text-[#041E42]">
                      Top Hiring Organisations by Volume
                    </h2>
                    {companyGroups.slice(0, 5).map((g) => {
                      const pct = Math.round(
                        (g.applications.length / Math.max(1, items.length)) *
                          100
                      );
                      return (
                        <div key={g.company_id} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between font-medium text-[#041E42]">
                            <span className="truncate">{g.company_name}</span>
                            <span className="shrink-0 tabular-nums">
                              {g.applications.length} apps ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              style={{ width: `${pct}%` }}
                              className="h-full rounded-full bg-[#041E42] transition-all duration-300"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Application Detail & Governance Override Modal */}
      <ApplicationDetailModal
        applicationId={selectedApplicationId}
        onClose={() => setSelectedApplicationId(null)}
        onOpenCandidateDossier={(pid) => onOpenCandidateDossier(pid)}
        onNotify={onNotify}
      />
    </div>
  );
}