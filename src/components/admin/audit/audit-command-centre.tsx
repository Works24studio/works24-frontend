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

      <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
        {/* Crisp Solid Sub-Screen Switcher */}
        <div className="sticky top-18 z-20 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs">
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setSubTab("audit")}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-start sm:px-4 sm:text-sm ${
                subTab === "audit"
                  ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                  : "text-slate-700 hover:bg-[#F6F7F9] hover:text-[#041E42]"
              }`}
            >
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  subTab === "audit" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span>Global Audit Logs</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("workers")}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-start sm:px-4 sm:text-sm ${
                subTab === "workers"
                  ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                  : "text-slate-700 hover:bg-[#F6F7F9] hover:text-[#041E42]"
              }`}
            >
              <Cpu
                className={`h-4 w-4 shrink-0 ${
                  subTab === "workers" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span>Background Workers</span>
            </button>
          </div>
        </div>

        <div
          key={subTab}
          className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
        >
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