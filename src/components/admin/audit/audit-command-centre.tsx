"use client";

import { useState } from "react";
import { Cpu, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { AuditLogsTab } from "@/components/admin/audit/audit-logs-tab";
import { BackgroundWorkersTab } from "@/components/admin/audit/background-workers-tab";

export function AuditCommandCentre() {
  const [subTab, setSubTab] = useState<"audit" | "workers">("audit");
  const [toast, setToast] = useState<SideToastState | null>(null);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-4 sm:space-y-5">
        {/* Mobile-Adaptive Frosted Glass Sub-Screen Bar */}
        <div className="sticky top-18 z-20 rounded-2xl border border-white/85 bg-white/90 p-2 shadow-md shadow-slate-900/5 backdrop-blur-xl">
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setSubTab("audit")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all duration-200 sm:justify-start sm:px-4 ${
                subTab === "audit"
                  ? "bg-[#041E42] text-white shadow-sm shadow-[#041E42]/20"
                  : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/70 sm:bg-transparent"
              }`}
            >
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  subTab === "audit" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span>
                <span className="sm:hidden">Audit Logs</span>
                <span className="hidden sm:inline">
                  1. Global Audit Log Explorer
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("workers")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all duration-200 sm:justify-start sm:px-4 ${
                subTab === "workers"
                  ? "bg-[#041E42] text-white shadow-sm shadow-[#041E42]/20"
                  : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/70 sm:bg-transparent"
              }`}
            >
              <Cpu
                className={`h-4 w-4 shrink-0 ${
                  subTab === "workers" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span>
                <span className="sm:hidden">Workers</span>
                <span className="hidden sm:inline">
                  2. Background Workers &amp; Queues
                </span>
              </span>
            </button>
          </div>
        </div>

        <div key={subTab} className="animate-[fadeIn_240ms_ease-out]">
          {subTab === "audit" ? (
            <AuditLogsTab />
          ) : (
            <BackgroundWorkersTab onToast={setToast} />
          )}
        </div>
      </div>
    </AdminShell>
  );
}