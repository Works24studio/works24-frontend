"use client";

import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  FileSearch,
  Headphones,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import type { SystemAuditLogItem } from "@/types/admin-support-crm";

interface PriorityPulsePanelProps {
  recentLogs: SystemAuditLogItem[];
  slaBreachedCount: number;
  unassignedCount: number;
  isLoading?: boolean;
}

const QUICK_ROUTES = [
  {
    href: "/admin/verifications",
    label: "Company Verification",
    desc: "Review pending employers and consultancies",
    icon: ClipboardCheck,
  },
  {
    href: "/admin/users",
    label: "Candidates & Resumes",
    desc: "Browse profiles, resumes, and applications",
    icon: UserCheck,
  },
  {
    href: "/admin/support",
    label: "Support Tickets",
    desc: "Respond to employer and candidate queries",
    icon: Headphones,
  },
  {
    href: "/admin/staff",
    label: "Team & Access",
    desc: "Manage internal admin team members",
    icon: Users,
  },
  {
    href: "/admin/audit-logs",
    label: "Activity Logs",
    desc: "Review recent administrative actions",
    icon: FileSearch,
  },
];

function formatActivityLabel(action: string): string {
  return action
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function PriorityPulsePanel({
  recentLogs,
  slaBreachedCount,
  unassignedCount,
  isLoading,
}: PriorityPulsePanelProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 lg:col-span-7">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#B28336]" />
            <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
              Recent Platform Activity
            </h3>
          </div>
          <Link
            href="/admin/audit-logs"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#9A6F26] transition hover:text-[#041E42]"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-4 space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-[#F6F7F9]"
              />
            ))}
          </div>
        ) : recentLogs.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-[#F6F7F9] p-6 text-center text-xs font-medium text-slate-500">
            No recent activity recorded yet.
          </div>
        ) : (
          <div className="mt-3.5 divide-y divide-slate-100">
            {recentLogs.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[#041E42]">
                    {formatActivityLabel(item.action)}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {formatActivityLabel(item.resource_type)}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-slate-400 tabular-nums">
                  {new Date(item.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 lg:col-span-5">
        <div>
          <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
            Quick Shortcuts
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Jump directly to approvals, users, and support queues.
          </p>

          {(slaBreachedCount > 0 || unassignedCount > 0) && (
            <div className="mt-3 rounded-xl border border-[#C69749] bg-[#FBF7F0] p-3 text-xs">
              <p className="font-semibold text-[#041E42]">
                Support Attention Needed
              </p>
              <p className="mt-0.5 text-slate-600 tabular-nums">
                <strong>{unassignedCount}</strong> unassigned and{" "}
                <strong className="text-red-600">{slaBreachedCount}</strong>{" "}
                overdue tickets waiting.
              </p>
            </div>
          )}

          <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {QUICK_ROUTES.map((r) => {
              const Icon = r.icon;
              return (
                <Link
                  key={r.href}
                  href={r.href}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F6F7F9]/75 p-3 text-xs transition-all duration-150 hover:border-[#041E42] hover:bg-[#041E42] hover:text-white"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749] transition-colors group-hover:bg-white/15">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{r.label}</p>
                      <p className="truncate text-[10px] text-slate-500 group-hover:text-slate-300">
                        {r.desc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#C69749]" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}