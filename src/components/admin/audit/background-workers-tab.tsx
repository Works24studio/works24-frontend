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
      "Scans OPEN / IN_PROGRESS / WAITING_ON_USER tickets past SLA target and alerts Support Leads.",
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
    title: "Dispatch Candidate AI Job Digests",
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
        title: "Celery Task Queued",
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
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4 text-xs text-[#041E42] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C69749]" />
            <div>
              <p className="font-extrabold">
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
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white"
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

      {/* Live Cluster Health Telemetry */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              Worker Status
            </p>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                activeWorkers.length > 0
                  ? "animate-pulse bg-emerald-500"
                  : isDegraded
                    ? "bg-[#C69749]"
                    : "bg-slate-400"
              }`}
            />
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#041E42] sm:text-2xl">
            {activeWorkers.length > 0
              ? `${activeWorkers.length} Node(s)`
              : "Quiet / Unprobed"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
            Redis Queue Backlog
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#041E42] sm:text-2xl">
            {isDegraded ? "N/A" : `${totalQueued} Pending`}
          </p>
        </div>

        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              Beat Schedules
            </p>
            <button
              type="button"
              onClick={() => workersQuery.refetch()}
              className="cursor-pointer rounded-lg bg-slate-100 p-1 text-[#041E42]"
              title="Refresh worker telemetry"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  workersQuery.isFetching ? "animate-spin" : ""
                }`}
              />
            </button>
          </div>
          <p className="mt-1 text-xl font-extrabold text-[#C69749] sm:text-2xl">
            {beatSchedules.length} Configured
          </p>
        </div>
      </div>

      {/* Redis Queue Depths */}
      <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#C69749]" />
          <h3 className="text-sm font-extrabold text-[#041E42] sm:text-base">
            Redis Broker Queues
          </h3>
        </div>

        {workersQuery.isLoading ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl bg-slate-100"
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
                <p className="font-mono text-xs font-extrabold text-[#041E42]">
                  {qName}
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#041E42]">
                  {depth < 0 ? "—" : depth}{" "}
                  <span className="text-[11px] font-bold text-slate-500">
                    {depth < 0 ? "unprobed" : "tasks"}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* On-Demand Scheduled Task Triggers */}
      <div className="rounded-3xl border border-white/80 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-[#C69749]" />
          <h3 className="text-sm font-extrabold text-[#041E42] sm:text-base">
            On-Demand Background Task Triggers
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Manually enqueue scheduled maintenance tasks into Celery (every
          manual trigger is recorded in Global Audit Logs).
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {MANUAL_TASKS.map((task) => {
            const running = triggeringAlias === task.alias;
            return (
              <div
                key={task.alias}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold text-[#041E42] sm:text-sm">
                      {task.title}
                    </h4>
                    <span className="rounded-md bg-[#041E42]/8 px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#041E42]">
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
                  className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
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
        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#041E42]">
            <Server className="h-4 w-4 text-[#C69749]" />
            <span>Worker Transport Diagnostic</span>
          </p>
          {activeWorkers.length === 0 ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {health?.diagnostic ||
                "Remote control ping is disabled or unprobed under the current Redis/Celery configuration."}
            </p>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {activeWorkers.map((w) => (
                <div
                  key={w}
                  className="flex items-center gap-2 rounded-xl bg-[#F6F7F9] px-3 py-2 font-mono text-xs font-bold text-[#041E42]"
                >
                  <Activity className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="truncate">{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs">
          <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#041E42]">
            <Clock className="h-4 w-4 text-[#C69749]" />
            <span>Registered Celery Beat Schedules (IST)</span>
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {beatSchedules.map((bs) => (
              <span
                key={bs}
                className="rounded-lg bg-[#041E42] px-2.5 py-1 font-mono text-[11px] font-bold text-[#C69749]"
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