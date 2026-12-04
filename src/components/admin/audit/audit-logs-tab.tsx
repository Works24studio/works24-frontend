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
    return "bg-red-600 text-white";
  }
  if (
    upper.includes("APPROVE") ||
    upper.includes("VERIFY") ||
    upper.includes("ACTIVATE") ||
    upper.includes("RESOLVED")
  ) {
    return "bg-emerald-600 text-white";
  }
  if (
    upper.includes("ASSIGN") ||
    upper.includes("ESCALAT") ||
    upper.includes("TRIGGERED")
  ) {
    return "bg-[#C69749] text-[#041E42]";
  }
  return "bg-[#041E42] text-white";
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
  });

  const logs = logsQuery.data?.items ?? [];
  const total = logsQuery.data?.total ?? 0;

  const exportAuditExcel = () => {
    const rowsHtml = logs
      .map(
        (item, idx) => `
        <tr>
          <td style="padding:7px;border:1px solid #CBD5E1;">${offset + idx + 1}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;font-weight:bold;color:#041E42;">${item.action}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${item.resource_type}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${item.resource_id || "-"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${item.actor_user_id || "SYSTEM"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${item.ip_address || "-"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${new Date(item.created_at).toLocaleString("en-IN")}</td>
        </tr>
      `
      )
      .join("");

    const doc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="utf-8" /></head>
        <body>
          <table style="border-collapse:collapse;width:100%;">
            <tr><td colspan="7" style="background:#041E42;color:#C69749;font-size:14pt;font-weight:bold;padding:10px;">WORKS24 IMMUTABLE AUDIT TRAIL REPORT</td></tr>
            <tr style="background:#C69749;color:#041E42;font-weight:bold;">
              <th style="padding:8px;border:1px solid #041E42;">#</th>
              <th style="padding:8px;border:1px solid #041E42;">Action</th>
              <th style="padding:8px;border:1px solid #041E42;">Resource Type</th>
              <th style="padding:8px;border:1px solid #041E42;">Resource ID</th>
              <th style="padding:8px;border:1px solid #041E42;">Actor ID</th>
              <th style="padding:8px;border:1px solid #041E42;">IP Address</th>
              <th style="padding:8px;border:1px solid #041E42;">Timestamp</th>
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
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      {/* Filter & Export Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between lg:p-4">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={actionSearch}
              onChange={(e) => {
                setOffset(0);
                setActionSearch(e.target.value);
              }}
              placeholder="Search action (e.g. SUPPORT_TICKET, JOB)..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#041E42] sm:text-sm"
            />
          </div>

          <select
            value={resourceType}
            onChange={(e) => {
              setOffset(0);
              setResourceType(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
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
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-[#041E42] sm:w-52"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => logsQuery.refetch()}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-[#041E42] transition hover:bg-slate-200"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                logsQuery.isFetching ? "animate-spin" : ""
              }`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            disabled={logs.length === 0}
            onClick={exportAuditExcel}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export (.xls)</span>
          </button>
        </div>
      </div>

      {/* Audit Stream */}
      {logsQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl bg-white p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-[#C69749]" />
          <p className="mt-2 text-sm font-extrabold text-[#041E42]">
            No audit events match your filter criteria.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop High-Density Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                  <th className="px-4 py-3.5 font-extrabold">Action Event</th>
                  <th className="px-4 py-3.5 font-extrabold">Resource</th>
                  <th className="px-4 py-3.5 font-extrabold">Actor UUID</th>
                  <th className="px-4 py-3.5 font-extrabold">Timestamp</th>
                  <th className="px-5 py-3.5 text-right font-extrabold">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((item) => (
                  <tr
                    key={item.id}
                    className="align-middle transition-colors hover:bg-[#F6F7F9]"
                  >
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-1 font-mono text-[11px] font-extrabold ${getActionBadgeStyle(
                          item.action
                        )}`}
                      >
                        {item.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-[#041E42]">
                        {item.resource_type}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {item.resource_id
                          ? `${item.resource_id.slice(0, 18)}...`
                          : "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-700">
                      {item.actor_user_id ? (
                        `${item.actor_user_id.slice(0, 18)}...`
                      ) : (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-sans font-extrabold text-slate-600">
                          SYSTEM
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {new Date(item.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0A2E5C]"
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

          {/* Mobile Adaptive Cards */}
          <div className="space-y-2.5 lg:hidden">
            {logs.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedEvent(item)}
                className="cursor-pointer rounded-2xl border border-white/80 bg-white p-4 shadow-2xs transition active:scale-99"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-extrabold ${getActionBadgeStyle(
                      item.action
                    )}`}
                  >
                    {item.action}
                  </span>
                  <span className="shrink-0 text-[10px] font-bold text-slate-400">
                    {new Date(item.created_at).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <p className="mt-2 text-xs font-extrabold text-[#041E42]">
                  {item.resource_type}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                  Actor: {item.actor_user_id || "SYSTEM"}
                </p>
              </div>
            ))}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white px-4 py-3 text-xs">
            <p className="font-bold text-slate-600">
              Showing {offset + 1}–{Math.min(offset + logs.length, total)} of{" "}
              {total} events
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - limit))}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 font-extrabold text-[#041E42] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={offset + logs.length >= total}
                onClick={() => setOffset(offset + limit)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 font-extrabold text-white disabled:opacity-40"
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