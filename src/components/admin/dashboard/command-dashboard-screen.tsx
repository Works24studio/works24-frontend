"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import {
  CommandKpiGrid,
  type CommandKpiMetric,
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

  const supportDashQuery = useQuery({
    queryKey: ["admin-support-team-dashboard"],
    queryFn: adminSupportCrmApi.getTeamDashboard,
    retry: false,
    staleTime: 25_000,
    refetchInterval: 45_000,
  });

  const candidatesQuery = useQuery({
    queryKey: ["admin-dashboard-candidates-sample"],
    queryFn: () => adminUsersGovernanceApi.listCandidates({ limit: 50 }),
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
    staleTime: 25_000,
    refetchInterval: 45_000,
  });

  const isAnyLoading =
    supportDashQuery.isLoading ||
    candidatesQuery.isLoading ||
    cvTelemetryQuery.isLoading ||
    auditQuery.isLoading;

  const isAnyFetching =
    supportDashQuery.isFetching ||
    candidatesQuery.isFetching ||
    cvTelemetryQuery.isFetching ||
    usersQuery.isFetching ||
    auditQuery.isFetching;

  const handleRefreshAll = () => {
    setAnchorTimeMs(Date.now());
    supportDashQuery.refetch();
    candidatesQuery.refetch();
    cvTelemetryQuery.refetch();
    usersQuery.refetch();
    auditQuery.refetch();
  };

  const kpis = supportDashQuery.data?.kpis;
  const waitingOnUserCount =
    (kpis as { waiting_on_user_count?: number } | undefined)
      ?.waiting_on_user_count ?? 0;
  const workload = supportDashQuery.data?.team_workload ?? [];
  const cvTel = cvTelemetryQuery.data;
  const candidateTotal = candidatesQuery.data?.total ?? 0;
  const usersTotal = usersQuery.data?.total ?? 0;
  const userItems = usersQuery.data?.items ?? [];
  const auditLogs = auditQuery.data?.items ?? [];
  const auditTotal = auditQuery.data?.total ?? auditLogs.length;

  const analyzedCvCount = cvTel?.with_cv_count ?? cvTel?.total_profiles ?? 0;
  const avgCvQuality = cvTel?.avg_quality_score ?? null;
  const avgCvMatch = cvTel?.avg_match_score ?? null;
  const unreadableCvCount = cvTel?.unreadable_cv_count ?? 0;

  const topKpiMetrics: CommandKpiMetric[] = useMemo(
    () => [
      {
        id: "candidates",
        label: "Candidate Profiles",
        value: candidateTotal,
        sublabel: `${usersTotal} total realm accounts`,
        href: "/admin/users",
        accentClass: "text-[#041E42]",
        icon: "users",
      },
      {
        id: "open-tickets",
        label: "Open & In-Progress",
        value: (kpis?.open_count ?? 0) + (kpis?.in_progress_count ?? 0),
        sublabel: `${kpis?.unassigned_count ?? 0} unassigned in pool`,
        href: "/admin/support",
        accentClass: "text-[#041E42]",
        icon: "support",
      },
      {
        id: "sla-breach",
        label: "SLA Breached",
        value: kpis?.sla_breached_count ?? 0,
        sublabel:
          kpis?.average_csat != null
            ? `Avg CSAT ${kpis.average_csat}/5`
            : "SLA monitor active",
        href: "/admin/support",
        accentClass:
          (kpis?.sla_breached_count ?? 0) > 0
            ? "text-red-600"
            : "text-[#041E42]",
        icon: "sla",
      },
      {
        id: "resolved-today",
        label: "Resolved Today",
        value: kpis?.resolved_today_count ?? 0,
        sublabel: `${waitingOnUserCount} waiting on user`,
        href: "/admin/support",
        accentClass: "text-emerald-700",
        icon: "resolved",
      },
      {
        id: "cv-intelligence",
        label: "Resumes Checked",
        value: analyzedCvCount,
        sublabel:
          avgCvQuality != null
            ? `Avg Quality ${avgCvQuality}/10`
            : `${unreadableCvCount} unreadable`,
        href: "/admin/users",
        accentClass: "text-[#9A6F26]",
        icon: "cv",
      },
      {
        id: "audit-events",
        label: "Audit Trail Events",
        value: auditTotal,
        sublabel:
          avgCvMatch != null
            ? `Avg Resume Match ${avgCvMatch}%`
            : `${unreadableCvCount} unreadable PDFs`,
        href: "/admin/audit-logs",
        accentClass: "text-[#041E42]",
        icon: "audit",
      },
    ],
    [
      candidateTotal,
      usersTotal,
      kpis,
      waitingOnUserCount,
      analyzedCvCount,
      avgCvQuality,
      avgCvMatch,
      unreadableCvCount,
      auditTotal,
    ]
  );

  const pieSlices: PieSliceItem[] = useMemo(() => {
    if (pieMode === "tickets") {
      return [
        {
          label: "Open",
          value: kpis?.open_count ?? 0,
          color: "#041E42",
        },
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
        {
          label: "SLA Breached",
          value: kpis?.sla_breached_count ?? 0,
          color: "#DC2626",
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
      {
        label: "Direct Employers",
        value: roleCounts.EMPLOYER_ADMIN,
        color: "#C69749",
      },
      { label: "Recruiters", value: roleCounts.RECRUITER, color: "#059669" },
      { label: "Internal Staff", value: roleCounts.STAFF, color: "#64748B" },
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
          label: "Unassigned Pool",
          value: kpis?.unassigned_count ?? 0,
          color: "#C69749",
        },
        {
          label: "Open Tickets",
          value: kpis?.open_count ?? 0,
          color: "#041E42",
        },
        {
          label: "In Progress",
          value: kpis?.in_progress_count ?? 0,
          color: "#2563EB",
        },
        {
          label: "SLA Breached",
          value: kpis?.sla_breached_count ?? 0,
          color: "#DC2626",
        },
      ];
    }

    return [
      {
        label: "Resumes Checked",
        value: analyzedCvCount,
        color: "#041E42",
      },
      {
        label: "Avg Quality (/10)",
        value: Number((avgCvQuality ?? 0).toFixed(1)),
        color: "#C69749",
      },
      {
        label: "Avg Match (%)",
        value: Math.round(avgCvMatch ?? 0),
        color: "#059669",
      },
      {
        label: "Unreadable PDFs",
        value: unreadableCvCount,
        color: "#DC2626",
      },
    ];
  }, [
    barMode,
    workload,
    kpis,
    analyzedCvCount,
    avgCvQuality,
    avgCvMatch,
    unreadableCvCount,
  ]);

  const linePoints: LineSeriesPoint[] = useMemo(() => {
    const bucketCount =
      trendWindow === "7D" ? 7 : trendWindow === "14D" ? 7 : 6;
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
        const bucketStart = now - spanMs + idx * stepMs;
        const d = new Date(bucketStart + stepMs);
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
      const rawIdx = Math.floor(((spanMs - diff) / spanMs) * bucketCount);
      const safeIdx = Math.min(bucketCount - 1, Math.max(0, rawIdx));
      buckets[safeIdx].primary += 1;

      const act = log.action.toUpperCase();
      if (
        act.includes("TICKET") ||
        act.includes("STATUS") ||
        act.includes("VERIFY") ||
        act.includes("TASK")
      ) {
        buckets[safeIdx].secondary = (buckets[safeIdx].secondary ?? 0) + 1;
      }
    }

    return buckets;
  }, [auditLogs, trendWindow, anchorTimeMs]);

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:px-6 sm:py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                Command Center
              </span>
              <span className="text-xs text-slate-500">
                Real-Time Operations
              </span>
            </div>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
              Executive Operations Overview
            </h1>
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98] sm:w-auto sm:text-sm"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#C69749] ${
                isAnyFetching ? "animate-spin" : ""
              }`}
            />
            <span>Sync</span>
          </button>
        </section>

        <CommandKpiGrid metrics={topKpiMetrics} isLoading={isAnyLoading} />

        <div
          key={`line-${trendWindow}`}
          className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          <CommandLineChart
            title="Governance & Support Activity Trend"
            subtitle="Audit log volume and operational action velocity across the selected window"
            points={linePoints}
            primaryLabel="Audit Events"
            secondaryLabel="Governance / Ticket Signals"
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
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#041E42]"
                    }`}
                  >
                    {win}
                  </button>
                ))}
              </div>
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div
            key={`pie-${pieMode}`}
            className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            <CommandPieChart
              title={
                pieMode === "tickets"
                  ? "Support Queue Distribution"
                  : "Platform Account Mix"
              }
              subtitle={
                pieMode === "tickets"
                  ? "Live breakdown across open, active, waiting, and resolved states"
                  : "Sampled account roles across the platform directory"
              }
              slices={pieSlices}
              centerLabel={pieMode === "tickets" ? "Signals" : "Sampled"}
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
                    className={`h-7 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-all ${
                      pieMode === "tickets"
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#041E42]"
                    }`}
                  >
                    Tickets
                  </button>
                  <button
                    type="button"
                    onClick={() => setPieMode("accounts")}
                    className={`h-7 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-all ${
                      pieMode === "accounts"
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#041E42]"
                    }`}
                  >
                    Accounts
                  </button>
                </div>
              }
            />
          </div>

          <div
            key={`bar-${barMode}`}
            className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
          >
            <CommandBarChart
              title={
                barMode === "workload"
                  ? "Team Workload & Queue Depth"
                  : "Resume Intelligence Benchmarks"
              }
              subtitle={
                barMode === "workload"
                  ? "Resolved vs. active ticket load across specialists and queues"
                  : "Resume review volume, quality score, match rate, and unreadable files"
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
                <div
                  role="group"
                  aria-label="Chart benchmark view"
                  className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] p-1"
                >
                  <button
                    type="button"
                    aria-pressed={barMode === "workload"}
                    onClick={() => setBarMode("workload")}
                    className={`h-7 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-all ${
                      barMode === "workload"
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#041E42]"
                    }`}
                  >
                    Workload
                  </button>
                  <button
                    type="button"
                    aria-pressed={barMode === "cv"}
                    onClick={() => setBarMode("cv")}
                    className={`h-7 cursor-pointer whitespace-nowrap rounded-lg px-2.5 text-[11px] font-semibold transition-all ${
                      barMode === "cv"
                        ? "bg-[#041E42] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#041E42]"
                    }`}
                  >
                    Resumes
                  </button>
                </div>
              }
            />
          </div>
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