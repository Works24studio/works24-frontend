"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Clock,
  Cpu,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Server,
} from "lucide-react";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

type WorkerTaskAlias =
  | "auto_expire_jobs"
  | "escalate_sla_tickets"
  | "send_ai_digests"
  | "purge_tokens";

const MANUAL_TASKS: {
  alias: WorkerTaskAlias;
  title: string;
  queue: string;
  description: string;
}[] = [
  {
    alias: "escalate_sla_tickets",
    title: "Escalate SLA-Breached Support Tickets",
    queue: "default",
    description:
      "Scans open or waiting tickets past SLA target and alerts Support Leads.",
  },
  {
    alias: "auto_expire_jobs",
    title: "Auto-Expire Past-Deadline Jobs",
    queue: "default",
    description:
      "Transitions published jobs whose application deadline has passed into CLOSED status.",
  },
  {
    alias: "send_ai_digests",
    title: "Dispatch Candidate Job Digests",
    queue: "matching",
    description:
      "Computes personalized job alert digests for candidates with active alert preferences.",
  },
  {
    alias: "purge_tokens",
    title: "Purge Expired & Revoked Refresh Tokens",
    queue: "default",
    description:
      "Cleans up expired cross-realm JWT refresh tokens from PostgreSQL.",
  },
];

export function BackgroundWorkersTab({
  onToast,
}: {
  onToast: (t: SideToastState) => void;
}) {
  const queryClient = useQueryClient();
  const [triggeringAlias, setTriggeringAlias] =
    useState<WorkerTaskAlias | null>(null);

  const workersQuery = useQuery({
    queryKey: ["admin-system-workers"],
    queryFn: adminSupportCrmApi.getWorkerHealth,
    retry: false,
    staleTime: 15_000,
    refetchInterval: (query) => (query.state.data?.degraded ? false : 20_000),
  });

  const triggerMutation = useMutation({
    mutationFn: (alias: WorkerTaskAlias) => {
      setTriggeringAlias(alias);
      return adminSupportCrmApi.triggerWorkerTask(alias);
    },
    onSuccess: (res) => {
      setTriggeringAlias(null);
      queryClient.invalidateQueries({ queryKey: ["admin-system-workers"] });
      queryClient.invalidateQueries({ queryKey: ["admin-global-audit-logs"] });
      onToast({
        type: "success",
        title: "Worker Task Queued",
        message: `${res.task_alias} enqueued (Task ID: ${res.celery_task_id.slice(0, 12)}...).`,
      });
    },
    onError: (err) => {
      setTriggeringAlias(null);
      onToast({
        type: "error",
        title: "Task Trigger Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const health = workersQuery.data;
  const activeWorkers = health?.active_workers ?? [];
  const queueEntries = Object.entries(health?.queue_depths ?? {});
  const totalQueued = queueEntries.reduce(
    (acc, [, v]) => acc + (v >= 0 ? v : 0),
    0
  );
  const beatSchedules = health?.beat_schedules ?? [];
  const isDegraded = Boolean(health?.degraded);

  return (
    <div className="space-y-5">
      {isDegraded && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-4 text-xs text-[#041E42] sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B28336]" />
            <div className="min-w-0">
              <p className="font-semibold">
                Live Worker Ping Unavailable (Fallback Telemetry Active)
              </p>
              <p className="mt-0.5 text-slate-600">
                {health?.diagnostic ||
                  "Broker telemetry fallback active; manual task triggers remain available."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => workersQuery.refetch()}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition hover:bg-[#0A2E5C]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#C69749] ${
                workersQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Retry Probe</span>
          </button>
        </div>
      )}

      {/* Live Cluster Health KPIs */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Worker Status</p>
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                activeWorkers.length > 0
                  ? "animate-pulse bg-emerald-500"
                  : isDegraded
                    ? "bg-[#C69749]"
                    : "bg-slate-400"
              }`}
            />
          </div>
          <p className="mt-1.5 text-xl font-semibold text-[#041E42] tabular-nums sm:text-2xl">
            {activeWorkers.length > 0
              ? `${activeWorkers.length} Node(s)`
              : "Quiet / Unprobed"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Queue Backlog
          </p>
          <p className="mt-1.5 text-xl font-semibold text-[#041E42] tabular-nums sm:text-2xl">
            {isDegraded ? "N/A" : `${totalQueued} Pending`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              Scheduled Beat Jobs
            </p>
            <button
              type="button"
              onClick={() => workersQuery.refetch()}
              aria-label="Refresh worker telemetry"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-[#F6F7F9] text-[#041E42] transition hover:border-[#C69749]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  workersQuery.isFetching ? "animate-spin" : ""
                }`}
              />
            </button>
          </div>
          <p className="mt-1.5 text-xl font-semibold text-[#9A6F26] tabular-nums sm:text-2xl">
            {beatSchedules.length} Configured
          </p>
        </div>
      </section>

      {/* Queue Depths */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 shrink-0 text-[#B28336]" />
          <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
            Broker Queue Depths
          </h3>
        </div>

        {workersQuery.isLoading ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl bg-[#F6F7F9]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {queueEntries.map(([qName, depth]) => (
              <div
                key={qName}
                className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-3.5"
              >
                <p className="truncate font-mono text-xs font-semibold text-[#041E42]">
                  {qName}
                </p>
                <p className="mt-1 text-xl font-semibold text-[#041E42] tabular-nums">
                  {depth < 0 ? "—" : depth}{" "}
                  <span className="text-[11px] font-normal text-slate-500">
                    {depth < 0 ? "unprobed" : "tasks"}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* On-Demand Scheduled Task Triggers */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 shrink-0 text-[#B28336]" />
          <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
            On-Demand Background Task Triggers
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Manually enqueue scheduled maintenance tasks; every trigger is logged
          in Global Audit Logs.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {MANUAL_TASKS.map((task) => {
            const running = triggeringAlias === task.alias;
            return (
              <div
                key={task.alias}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 transition-colors hover:border-[#C69749]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-xs font-semibold text-[#041E42] sm:text-sm">
                      {task.title}
                    </h4>
                    <span className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#041E42]">
                      {task.queue}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {task.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={triggerMutation.isPending}
                  onClick={() => triggerMutation.mutate(task.alias)}
                  className="mt-4 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#041E42] py-2 text-xs font-semibold text-white transition hover:bg-[#0A2E5C] active:scale-[0.98] disabled:opacity-50"
                >
                  {running ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C69749]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 text-[#C69749]" />
                  )}
                  <span>Run {task.alias}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Connected Workers & Beat Schedules */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
            <Server className="h-4 w-4 shrink-0 text-[#B28336]" />
            <span>Worker Transport Diagnostic</span>
          </p>
          {activeWorkers.length === 0 ? (
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              {health?.diagnostic ||
                "Remote control ping is disabled or unprobed under the current broker configuration."}
            </p>
          ) : (
            <div className="mt-3 space-y-1.5">
              {activeWorkers.map((w) => (
                <div
                  key={w}
                  className="flex items-center gap-2 rounded-xl bg-[#F6F7F9] px-3 py-2 font-mono text-xs font-medium text-[#041E42]"
                >
                  <Activity className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="truncate">{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
            <Clock className="h-4 w-4 shrink-0 text-[#B28336]" />
            <span>Registered Beat Schedules (IST)</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {beatSchedules.map((bs) => (
              <span
                key={bs}
                className="whitespace-nowrap rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 font-mono text-[11px] font-medium text-[#041E42]"
              >
                {bs}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}