"use client";

import { useState } from "react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { UsersCommandCentre } from "@/components/admin/users/users-command-centre";

export default function AdminUsersGovernancePage() {
  const [toast, setToast] = useState<SideToastState | null>(null);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="animate-[fadeSlideUp_240ms_cubic-bezier(0.22,1,0.36,1)_both] flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:border-[#C69749]/80 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              Candidate Directory
            </span>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
              Candidates, Resumes &amp; Applications
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Inspect candidate profiles, review resume scores, check job
              applications, view visual insights, and download formatted Excel
              reports.
            </p>
          </div>
        </section>

        <UsersCommandCentre onNotify={(payload) => setToast(payload)} />
      </div>
    </AdminShell>
  );
}