"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import {
  CommandKpiGrid,
  type BusinessOverviewCard,
} from "@/components/admin/dashboard/command-kpi-grid";
import {
  CommandPieChart,
  type PieSliceItem,
} from "@/components/admin/dashboard/command-pie-chart";
import {
  CommandBarChart,
  type BarDatumItem,
} from "@/components/admin/dashboard/command-bar-chart";
import {
  CommandLineChart,
  type LineSeriesPoint,
} from "@/components/admin/dashboard/command-line-chart";
import { PriorityPulsePanel } from "@/components/admin/dashboard/priority-pulse-panel";
import { adminOverviewApi } from "@/lib/api/admin-overview";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";

type TrendWindow = "7D" | "14D" | "30D";
type PieMode = "tickets" | "accounts";
type BarMode = "workload" | "cv";

export function CommandDashboardScreen() {
  const [trendWindow, setTrendWindow] = useState<TrendWindow>("7D");
  const [pieMode, setPieMode] = useState<PieMode>("tickets");
  const [barMode, setBarMode] = useState<BarMode>("workload");
  const [anchorTimeMs, setAnchorTimeMs] = useState<number | null>(null);

  useEffect(() => {
    setAnchorTimeMs(Date.now());
  }, []);

  const overviewQuery = useQuery({
    queryKey: ["admin-business-overview"],
    queryFn: adminOverviewApi.getBusinessOverview,
    staleTime: 30_000,
    refetchInterval: 45_000,
  });

  const supportDashQuery = useQuery({
    queryKey: ["admin-support-team-dashboard"],
    queryFn: adminSupportCrmApi.getTeamDashboard,
    retry: false,
    staleTime: 30_000,
  });

  const cvTelemetryQuery = useQuery({
    queryKey: ["admin-cv-telemetry"],
    queryFn: adminUsersGovernanceApi.getCvTelemetry,
    retry: false,
    staleTime: 30_000,
  });

  const usersQuery = useQuery({
    queryKey: ["admin-dashboard-users-sample"],
    queryFn: () => adminUsersGovernanceApi.listPlatformUsers({ limit: 100 }),
    retry: false,
    staleTime: 30_000,
  });

  const auditQuery = useQuery({
    queryKey: ["admin-dashboard-audit-recent"],
    queryFn: () => adminSupportCrmApi.listAuditLogs({ limit: 100, offset: 0 }),
    retry: false,
    staleTime: 30_000,
  });

  const isAnyFetching =
    overviewQuery.isFetching ||
    supportDashQuery.isFetching ||
    cvTelemetryQuery.isFetching ||
    auditQuery.isFetching;

  const handleRefreshAll = () => {
    setAnchorTimeMs(Date.now());
    overviewQuery.refetch();
    supportDashQuery.refetch();
    cvTelemetryQuery.refetch();
    usersQuery.refetch();
    auditQuery.refetch();
  };

  const ov = overviewQuery.data;
  const kpis = supportDashQuery.data?.kpis;
  const waitingOnUserCount =
    (kpis as { waiting_on_user_count?: number } | undefined)
      ?.waiting_on_user_count ?? 0;
  const workload = supportDashQuery.data?.team_workload ?? [];
  const cvTel = cvTelemetryQuery.data;
  const userItems = usersQuery.data?.items ?? [];
  const auditLogs = auditQuery.data?.items ?? [];

  const businessCards: BusinessOverviewCard[] = useMemo(
    () => [
      {
        id: "total-candidates",
        label: "Total Candidates",
        value: ov?.total_candidates ?? "—",
        sublabel: "Live platform data",
        href: "/admin/users",
        icon: "candidates",
      },
      {
        id: "total-employers",
        label: "Total Employers",
        value: ov?.total_employers ?? "—",
        sublabel: "Live platform data",
        href: "/admin/verifications",
        icon: "employers",
      },
      {
        id: "total-consultancies",
        label: "Total Consultancies",
        value: ov?.total_consultancies ?? "—",
        sublabel: "Live platform data",
        href: "/admin/verifications",
        icon: "consultancies",
      },
      {
        id: "active-jobs",
        label: "Active Jobs",
        value: ov?.active_jobs ?? "—",
        sublabel: "Live platform data",
        href: "/admin/jobs",
        icon: "jobs",
      },
      {
        id: "total-applications",
        label: "Total Applications",
        value: ov?.total_applications ?? "—",
        sublabel: "Live platform data",
        href: "/admin/users?tab=applications",
        icon: "applications",
      },
      {
        id: "successful-hiring",
        label: "Successful Hiring",
        value: ov?.successful_hiring ?? "—",
        sublabel: "Live platform data",
        href: "/admin/users?tab=applications",
        icon: "hiring",
      },
      {
        id: "paid-subscribers",
        label: "Paid Subscribers",
        value: ov?.paid_subscribers ?? 0,
        sublabel: "Live platform data",
        href: "/pricing",
        icon: "subscribers",
      },
      {
        id: "monthly-revenue",
        label: "Monthly Revenue",
        value:
          ov?.monthly_revenue_inr != null
            ? `₹${ov.monthly_revenue_inr.toLocaleString("en-IN")}`
            : "₹0",
        sublabel: "Live platform data",
        href: "/pricing",
        icon: "revenue",
      },
      {
        id: "resume-downloads",
        label: "Resume Downloads",
        value: ov?.resume_downloads ?? "—",
        sublabel: "Live platform data",
        href: "/admin/users",
        icon: "downloads",
      },
      {
        id: "ai-matches",
        label: "AI Matches",
        value: ov?.ai_matches ?? "—",
        sublabel: "Live platform data",
        href: "/admin/users?tab=applications",
        icon: "ai_matches",
      },
      {
        id: "pending-approvals",
        label: "Pending Approvals",
        value: ov?.pending_approvals ?? "—",
        sublabel: "Live platform data",
        href: "/admin/jobs",
        icon: "approvals",
      },
      {
        id: "active-users-today",
        label: "Active Users Today",
        value: ov?.active_users_today ?? "—",
        sublabel: "Live platform data",
        href: "/admin/audit-logs",
        icon: "active_users",
      },
    ],
    [ov]
  );

  const pieSlices: PieSliceItem[] = useMemo(() => {
    if (pieMode === "tickets") {
      return [
        { label: "Open", value: kpis?.open_count ?? 0, color: "#041E42" },
        {
          label: "In Progress",
          value: kpis?.in_progress_count ?? 0,
          color: "#C69749",
        },
        {
          label: "Waiting on User",
          value: waitingOnUserCount,
          color: "#3B82F6",
        },
        {
          label: "Resolved Today",
          value: kpis?.resolved_today_count ?? 0,
          color: "#059669",
        },
      ];
    }

    const roleCounts = {
      CANDIDATE: 0,
      EMPLOYER_ADMIN: 0,
      RECRUITER: 0,
      STAFF: 0,
    };
    for (const u of userItems) {
      if (u.roles.includes("CANDIDATE")) roleCounts.CANDIDATE += 1;
      else if (u.roles.includes("EMPLOYER_ADMIN"))
        roleCounts.EMPLOYER_ADMIN += 1;
      else if (u.roles.includes("RECRUITER")) roleCounts.RECRUITER += 1;
      else roleCounts.STAFF += 1;
    }

    return [
      { label: "Candidates", value: roleCounts.CANDIDATE, color: "#041E42" },
      { label: "Employers", value: roleCounts.EMPLOYER_ADMIN, color: "#C69749" },
      { label: "Recruiters", value: roleCounts.RECRUITER, color: "#059669" },
      { label: "Admin Team", value: roleCounts.STAFF, color: "#64748B" },
    ];
  }, [pieMode, kpis, waitingOnUserCount, userItems]);

  const barData: BarDatumItem[] = useMemo(() => {
    if (barMode === "workload") {
      if (workload.length > 0) {
        return workload.slice(0, 5).map((w) => ({
          label: w.email.split("@")[0] || w.email,
          value: w.resolved_tickets,
          secondaryValue: w.active_tickets,
          color: "#041E42",
        }));
      }
      return [
        {
          label: "Unassigned Tickets",
          value: kpis?.unassigned_count ?? 0,
          color: "#C69749",
        },
        { label: "Open Tickets", value: kpis?.open_count ?? 0, color: "#041E42" },
        {
          label: "In Progress",
          value: kpis?.in_progress_count ?? 0,
          color: "#2563EB",
        },
      ];
    }

    return [
      {
        label: "Resumes Checked",
        value: cvTel?.with_cv_count ?? cvTel?.total_profiles ?? 0,
        color: "#041E42",
      },
      {
        label: "Avg Quality (/10)",
        value: Number((cvTel?.avg_quality_score ?? 0).toFixed(1)),
        color: "#C69749",
      },
      {
        label: "Avg Match (%)",
        value: Math.round(cvTel?.avg_match_score ?? 0),
        color: "#059669",
      },
    ];
  }, [barMode, workload, kpis, cvTel]);

  const linePoints: LineSeriesPoint[] = useMemo(() => {
    const bucketCount = trendWindow === "30D" ? 6 : 7;
    const spanMs =
      trendWindow === "7D"
        ? 7 * 86_400_000
        : trendWindow === "14D"
          ? 14 * 86_400_000
          : 30 * 86_400_000;
    const stepMs = spanMs / bucketCount;

    if (anchorTimeMs === null) {
      return Array.from({ length: bucketCount }).map((_, idx) => ({
        label: `Day ${idx + 1}`,
        primary: 0,
        secondary: 0,
      }));
    }

    const now = anchorTimeMs;
    const buckets: LineSeriesPoint[] = Array.from({ length: bucketCount }).map(
      (_, idx) => {
        const d = new Date(now - spanMs + (idx + 1) * stepMs);
        return {
          label: d.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
          }),
          primary: 0,
          secondary: 0,
        };
      }
    );

    for (const log of auditLogs) {
      const ts = new Date(log.created_at).getTime();
      if (Number.isNaN(ts)) continue;
      const diff = now - ts;
      if (diff < 0 || diff > spanMs) continue;
      const safeIdx = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor(((spanMs - diff) / spanMs) * bucketCount))
      );
      buckets[safeIdx].primary += 1;
      if (
        log.action.toUpperCase().includes("VERIFY") ||
        log.action.toUpperCase().includes("TICKET") ||
        log.action.toUpperCase().includes("STATUS")
      ) {
        buckets[safeIdx].secondary = (buckets[safeIdx].secondary ?? 0) + 1;
      }
    }

    return buckets;
  }, [auditLogs, trendWindow, anchorTimeMs]);

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
              Business Overview
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Live summary of candidates, employers, jobs, applications, and platform activity.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#C69749] ${
                isAnyFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>
        </section>

        <CommandKpiGrid
          metrics={businessCards}
          isLoading={overviewQuery.isLoading}
        />

        <CommandLineChart
          title="Platform Activity Trend"
          subtitle="Recent platform actions and approvals across the selected period"
          points={linePoints}
          primaryLabel="Total Activity"
          secondaryLabel="Approvals & Support"
          isLoading={auditQuery.isLoading}
          rightSlot={
            <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
              {(["7D", "14D", "30D"] as TrendWindow[]).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => {
                    setAnchorTimeMs(Date.now());
                    setTrendWindow(win);
                  }}
                  className={`h-7 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-all ${
                    trendWindow === win
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600 hover:text-[#041E42]"
                  }`}
                >
                  {win}
                </button>
              ))}
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CommandPieChart
            title={
              pieMode === "tickets"
                ? "Support Tickets Breakdown"
                : "User Account Mix"
            }
            subtitle={
              pieMode === "tickets"
                ? "Current open, active, and resolved support requests"
                : "Distribution of registered accounts across Works24"
            }
            slices={pieSlices}
            centerLabel={pieMode === "tickets" ? "Tickets" : "Accounts"}
            isLoading={
              pieMode === "tickets"
                ? supportDashQuery.isLoading
                : usersQuery.isLoading
            }
            rightSlot={
              <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
                <button
                  type="button"
                  onClick={() => setPieMode("tickets")}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold ${
                    pieMode === "tickets"
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600"
                  }`}
                >
                  Tickets
                </button>
                <button
                  type="button"
                  onClick={() => setPieMode("accounts")}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold ${
                    pieMode === "accounts"
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600"
                  }`}
                >
                  Accounts
                </button>
              </div>
            }
          />

          <CommandBarChart
            title={
              barMode === "workload"
                ? "Support Team Activity"
                : "Resume Quality Summary"
            }
            subtitle={
              barMode === "workload"
                ? "Resolved vs. active tickets across your support team"
                : "Resume checks, average quality score, and match rate"
            }
            data={barData}
            primaryLabel={barMode === "workload" ? "Resolved" : "Value"}
            secondaryLabel={barMode === "workload" ? "Active" : undefined}
            isLoading={
              barMode === "workload"
                ? supportDashQuery.isLoading
                : cvTelemetryQuery.isLoading
            }
            rightSlot={
              <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
                <button
                  type="button"
                  onClick={() => setBarMode("workload")}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold ${
                    barMode === "workload"
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600"
                  }`}
                >
                  Support
                </button>
                <button
                  type="button"
                  onClick={() => setBarMode("cv")}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold ${
                    barMode === "cv"
                      ? "bg-[#041E42] text-white"
                      : "text-slate-600"
                  }`}
                >
                  Resumes
                </button>
              </div>
            }
          />
        </div>

        <PriorityPulsePanel
          recentLogs={auditLogs}
          slaBreachedCount={kpis?.sla_breached_count ?? 0}
          unassignedCount={kpis?.unassigned_count ?? 0}
          isLoading={auditQuery.isLoading}
        />
      </div>
    </AdminShell>
  );
}