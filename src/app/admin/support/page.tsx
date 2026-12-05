"use client";

import { useState } from "react";
import { Headphones } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { SupportHelpdeskScreen } from "@/components/admin/crm/support-helpdesk-screen";

export default function AdminSupportPage() {
  const [toast, setToast] = useState<SideToastState | null>(null);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both] flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              <Headphones className="h-3.5 w-3.5 text-[#B28336]" />
              <span>Support Helpdesk</span>
            </span>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
              Specialist Queue, SLA &amp; Ticket Resolution
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Claim unassigned tickets, reply publicly or add internal notes,
              escalate priorities, and monitor team SLA performance.
            </p>
          </div>
        </section>

        <SupportHelpdeskScreen onToast={setToast} />
      </div>
    </AdminShell>
  );
}