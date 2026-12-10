"use client";

import Link from "next/link";
import { Shield, Users } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { RbacMatrixTab } from "@/components/admin/staff/rbac-matrix-tab";

export default function AdminRolesPermissionsPage() {
  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <Shield className="h-3.5 w-3.5" />
              <span>Administration</span>
            </span>
            <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Roles &amp; Permissions
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Review access boundaries across Super Admin, Support Lead, and
              Support Agent roles.
            </p>
          </div>

          <Link
            href="/admin/staff"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
          >
            <Users className="h-4 w-4 text-[#C69749]" />
            <span>Manage Team Members</span>
          </Link>
        </section>

        <RbacMatrixTab />
      </div>
    </AdminShell>
  );
}