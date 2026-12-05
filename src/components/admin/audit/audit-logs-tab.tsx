"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import { AuditEventModal } from "@/components/admin/audit/audit-event-modal";
import type { SystemAuditLogItem } from "@/types/admin-support-crm";

const RESOURCE_TYPES = [
  "ALL",
  "USER",
  "COMPANY",
  "JOB",
  "SUPPORT_TICKET",
  "CANDIDATE_PROFILE",
  "WORKER_TASK",
  "AUTH",
];

function getActionBadgeStyle(action: string): string {
  const upper = action.toUpperCase();
  if (
    upper.includes("SUSPEND") ||
    upper.includes("REJECT") ||
    upper.includes("BREACH") ||
    upper.includes("REVOKE")
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (
    upper.includes("APPROVE") ||
    upper.includes("VERIFY") ||
    upper.includes("ACTIVATE") ||
    upper.includes("RESOLVED")
  ) {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (
    upper.includes("ASSIGN") ||
    upper.includes("ESCALAT") ||
    upper.includes("TRIGGERED")
  ) {
    return "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]";
  }
  return "border-slate-200 bg-[#F6F7F9] text-[#041E42]";
}

export function AuditLogsTab() {
  const [actionSearch, setActionSearch] = useState("");
  const [resourceType, setResourceType] = useState("ALL");
  const [actorIdFilter, setActorIdFilter] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 40;

  const [selectedEvent, setSelectedEvent] =
    useState<SystemAuditLogItem | null>(null);

  const logsQuery = useQuery({
    queryKey: [
      "admin-global-audit-logs",
      actionSearch,
      resourceType,
      actorIdFilter,
      offset,
    ],
    queryFn: () =>
      adminSupportCrmApi.listAuditLogs({
        action: actionSearch || undefined,
        resource_type: resourceType === "ALL" ? undefined : resourceType,
        actor_user_id: actorIdFilter.trim() || undefined,
        limit,
        offset,
      }),
    staleTime: 20_000,
    refetchInterval: 45_000,
  });

  const logs = logsQuery.data?.items ?? [];
  const total = logsQuery.data?.total ?? 0;

  const exportAuditExcel = () => {
    const rowsHtml = logs
      .map(
        (item, idx) => `
        <tr>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;white-space:nowrap;">${offset + idx + 1}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;font-weight:bold;color:#041E42;white-space:nowrap;">${item.action}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;white-space:nowrap;">${item.resource_type}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;white-space:nowrap;">${item.resource_id || "—"}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;white-space:nowrap;">${item.actor_user_id || "SYSTEM"}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;white-space:nowrap;">${item.ip_address || "—"}</td>
          <td style="padding:7px 10px;border:1px solid #CBD5E1;white-space:nowrap;">${new Date(item.created_at).toLocaleString("en-IN")}</td>
        </tr>
      `
      )
      .join("");

    const doc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="utf-8" /></head>
        <body>
          <table style="border-collapse:collapse;width:100%;">
            <tr><td colspan="7" style="background:#041E42;color:#C69749;font-size:14pt;font-weight:bold;padding:10px 14px;border:1px solid #041E42;">WORKS24 — AUDIT LOG REPORT</td></tr>
            <tr style="background:#C69749;color:#041E42;font-weight:bold;">
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">#</th>
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">Action</th>
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">Resource Type</th>
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">Resource ID</th>
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">Actor ID</th>
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">IP Address</th>
              <th style="padding:8px 10px;border:1px solid #041E42;white-space:nowrap;">Timestamp</th>
            </tr>
            ${rowsHtml}
          </table>
        </body>
      </html>
    `;
    const blob = new Blob(["\ufeff", doc], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `works24-audit-logs-${new Date().toISOString().slice(0, 10)}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      {/* Aligned Filter & Export Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs xl:flex-row xl:items-center xl:justify-between">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:flex xl:flex-1 xl:flex-wrap xl:items-center">
          <div className="relative sm:col-span-2 lg:col-span-1 xl:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={actionSearch}
              onChange={(e) => {
                setOffset(0);
                setActionSearch(e.target.value);
              }}
              placeholder="Search action (e.g. SUPPORT_TICKET, JOB)..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={resourceType}
            onChange={(e) => {
              setOffset(0);
              setResourceType(e.target.value);
            }}
            className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            {RESOURCE_TYPES.map((rt) => (
              <option key={rt} value={rt}>
                {rt === "ALL" ? "All Resource Types" : rt}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={actorIdFilter}
            onChange={(e) => {
              setOffset(0);
              setActorIdFilter(e.target.value);
            }}
            placeholder="Filter by Actor UUID..."
            className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 font-mono text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none xl:w-52"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center xl:shrink-0">
          <button
            type="button"
            onClick={() => logsQuery.refetch()}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-[#F6F7F9] px-3.5 text-xs font-semibold text-[#041E42] transition hover:bg-slate-100"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#B28336] ${
                logsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={logs.length === 0}
            onClick={exportAuditExcel}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#C69749]" />
            <span>Export (.xls)</span>
          </button>
        </div>
      </div>

      {/* Audit Stream */}
      {logsQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-[#B28336]" />
          <p className="mt-2 text-sm font-semibold text-[#041E42]">
            No audit events match your filter criteria.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
            <table className="w-full min-w-[920px] table-fixed border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[31%] py-3.5 pr-3 pl-5">Action Event</th>
                  <th className="w-[22%] px-3 py-3.5">Resource</th>
                  <th className="w-[20%] px-3 py-3.5">Actor</th>
                  <th className="w-[16%] px-3 py-3.5">Timestamp</th>
                  <th className="w-[11%] py-3.5 pr-5 pl-3 text-right">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((item) => (
                  <tr
                    key={item.id}
                    className="align-middle transition-colors hover:bg-[#FBF7F0]/45"
                  >
                    <td className="py-3.5 pr-3 pl-5">
                      <span
                        className={`inline-block max-w-full truncate rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold ${getActionBadgeStyle(
                          item.action
                        )}`}
                      >
                        {item.action}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="truncate font-semibold text-[#041E42]">
                        {item.resource_type}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                        {item.resource_id
                          ? `${item.resource_id.slice(0, 18)}...`
                          : "—"}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 font-mono text-[11px] text-slate-700">
                      {item.actor_user_id ? (
                        <span className="block truncate">
                          {item.actor_user_id.slice(0, 18)}...
                        </span>
                      ) : (
                        <span className="inline-block whitespace-nowrap rounded-md border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 font-sans text-[10px] font-semibold text-slate-600">
                          SYSTEM
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-slate-600">
                      {new Date(item.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 pr-5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(item)}
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#041E42] px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#0A2E5C]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="space-y-2.5 lg:hidden">
            {logs.map((item) => (
              <article
                key={item.id}
                onClick={() => setSelectedEvent(item)}
                className="cursor-pointer rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all hover:border-[#C69749] active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`max-w-[72%] truncate rounded-lg border px-2 py-0.5 font-mono text-[10px] font-semibold ${getActionBadgeStyle(
                      item.action
                    )}`}
                  >
                    {item.action}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-[10px] font-medium text-slate-400">
                    {new Date(item.created_at).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold text-[#041E42]">
                  {item.resource_type}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                  Actor: {item.actor_user_id || "SYSTEM"}
                </p>
              </article>
            ))}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs">
            <p className="font-medium text-slate-600 tabular-nums">
              Showing {offset + 1}–{Math.min(offset + logs.length, total)} of{" "}
              {total} events
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - limit))}
                className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 font-semibold text-[#041E42] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={offset + logs.length >= total}
                onClick={() => setOffset(offset + limit)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#041E42] px-3 font-semibold text-white disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5 text-[#C69749]" />
              </button>
            </div>
          </div>
        </>
      )}

      <AuditEventModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </div>
  );
}