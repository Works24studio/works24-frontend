"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { ProvisionStaffModal } from "@/components/admin/staff/provision-staff-modal";
import { StaffManageModal } from "@/components/admin/staff/staff-manage-modal";
import { RbacMatrixTab } from "@/components/admin/staff/rbac-matrix-tab";
import { adminSupportCrmApi } from "@/lib/api/admin-support-crm";
import type {
  InternalStaffMember,
  InternalStaffRoleName,
} from "@/types/admin-support-crm";

export function StaffCommandCentre() {
  const [subTab, setSubTab] = useState<"directory" | "matrix">("directory");
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | InternalStaffRoleName>(
    "ALL"
  );
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [manageStaff, setManageStaff] = useState<InternalStaffMember | null>(
    null
  );

  const staffQuery = useQuery({
    queryKey: ["admin-internal-staff"],
    queryFn: adminSupportCrmApi.listStaff,
    staleTime: 30_000,
  });

  const workloadQuery = useQuery({
    queryKey: ["admin-support-team-dashboard"],
    queryFn: adminSupportCrmApi.getTeamDashboard,
    staleTime: 30_000,
    refetchInterval: 45_000,
  });

  const workloadMap = useMemo(() => {
    const map = new Map<
      string,
      { active: number; resolved: number; breached: number }
    >();
    for (const w of workloadQuery.data?.team_workload ?? []) {
      map.set(w.staff_user_id, {
        active: w.active_tickets,
        resolved: w.resolved_tickets,
        breached: w.sla_breached_tickets,
      });
    }
    return map;
  }, [workloadQuery.data]);

  const allStaff = staffQuery.data?.items ?? [];

  const filteredStaff = useMemo(() => {
    return allStaff.filter((s) => {
      if (roleFilter !== "ALL" && !s.roles.includes(roleFilter)) return false;
      if (
        search.trim() &&
        !s.email.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [allStaff, roleFilter, search]);

  const activeStaffCount = allStaff.filter(
    (s) => s.account_status === "ACTIVE"
  ).length;
  const superAdminCount = allStaff.filter((s) =>
    s.roles.includes("SUPER_ADMIN")
  ).length;
  const leadCount = allStaff.filter((s) =>
    s.roles.includes("SUPPORT_LEAD")
  ).length;
  const agentCount = allStaff.filter((s) =>
    s.roles.includes("SUPPORT_AGENT")
  ).length;
  const totalActiveTickets = useMemo(
    () =>
      (workloadQuery.data?.team_workload ?? []).reduce(
        (sum, w) => sum + (w.active_tickets ?? 0),
        0
      ),
    [workloadQuery.data]
  );

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-4 sm:space-y-5">
        {/* Crisp Solid Sub-Screen Switcher */}
        <div className="sticky top-18 z-20 flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setSubTab("directory")}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-start sm:text-sm ${
                subTab === "directory"
                  ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                  : "text-slate-700 hover:bg-[#F6F7F9] hover:text-[#041E42]"
              }`}
            >
              <Users
                className={`h-4 w-4 shrink-0 ${
                  subTab === "directory" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span>Staff Directory ({allStaff.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("matrix")}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:justify-start sm:text-sm ${
                subTab === "matrix"
                  ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                  : "text-slate-700 hover:bg-[#F6F7F9] hover:text-[#041E42]"
              }`}
            >
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  subTab === "matrix" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span>RBAC Matrix</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setProvisionOpen(true)}
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98] sm:w-auto sm:text-sm"
          >
            <UserPlus className="h-4 w-4 shrink-0 text-[#C69749]" />
            <span>Provision Staff</span>
          </button>
        </div>

        <div
          key={subTab}
          className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both] space-y-4 sm:space-y-5"
        >
          {subTab === "directory" ? (
            <>
              {/* Accurate Staff & Workload KPI Strip */}
              <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Total Staff Accounts
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
                    {allStaff.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {activeStaffCount} active ·{" "}
                    {allStaff.length - activeStaffCount} inactive
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Super Admins
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
                    {superAdminCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Full governance &amp; RBAC access
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Support Leads &amp; Agents
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] tabular-nums sm:text-3xl">
                    {leadCount + agentCount}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {leadCount} leads · {agentCount} agents
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
                  <p className="text-xs font-medium text-slate-500">
                    Active Queue Tickets
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums sm:text-3xl">
                    {totalActiveTickets}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Assigned across staff
                  </p>
                </div>
              </section>

              {/* Aligned Search & Role Filter Bar */}
              <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter staff by email..."
                    className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
                  />
                </div>

                <select
                  value={roleFilter}
                  onChange={(e) =>
                    setRoleFilter(
                      e.target.value as "ALL" | InternalStaffRoleName
                    )
                  }
                  className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:w-auto sm:text-sm"
                >
                  <option value="ALL">All Internal Roles</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  <option value="SUPPORT_LEAD">SUPPORT_LEAD</option>
                  <option value="SUPPORT_AGENT">SUPPORT_AGENT</option>
                </select>
              </div>

              {/* Staff Table & Mobile Cards */}
              {staffQuery.isLoading ? (
                <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]"
                    />
                  ))}
                </div>
              ) : filteredStaff.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-[#041E42]">
                  No internal staff members match this filter.
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
                    <table className="w-full min-w-[920px] table-fixed border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                          <th className="w-[29%] py-3.5 pr-3 pl-5">
                            Staff Email
                          </th>
                          <th className="w-[18%] px-3 py-3.5">RBAC Role</th>
                          <th className="w-[25%] px-3 py-3.5">
                            Ticket Workload
                          </th>
                          <th className="w-[13%] px-3 py-3.5">Status</th>
                          <th className="w-[15%] py-3.5 pr-5 pl-3 text-right">
                            Governance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStaff.map((s) => {
                          const wl = workloadMap.get(s.user_id) ?? {
                            active: 0,
                            resolved: 0,
                            breached: 0,
                          };
                          return (
                            <tr
                              key={s.user_id}
                              className="align-middle transition-colors hover:bg-[#FBF7F0]/45"
                            >
                              <td className="py-3.5 pr-3 pl-5">
                                <p className="truncate text-sm font-semibold text-[#041E42]">
                                  {s.email}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  Joined{" "}
                                  {new Date(s.created_at).toLocaleDateString(
                                    "en-IN"
                                  )}
                                </p>
                              </td>
                              <td className="px-3 py-3.5">
                                <span
                                  className={`inline-block whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                    s.roles.includes("SUPER_ADMIN")
                                      ? "bg-[#041E42] text-[#C69749]"
                                      : s.roles.includes("SUPPORT_LEAD")
                                        ? "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                                        : "border border-slate-200 bg-[#F6F7F9] text-slate-700"
                                  }`}
                                >
                                  {s.roles.join(", ")}
                                </span>
                              </td>
                              <td className="px-3 py-3.5 font-medium text-slate-700">
                                Active: {wl.active} · Resolved: {wl.resolved}
                                {wl.breached > 0 && (
                                  <span className="ml-1.5 font-semibold text-red-600">
                                    ({wl.breached} breached)
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3.5">
                                <span
                                  className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                    s.account_status === "ACTIVE"
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                      : "border-red-200 bg-red-50 text-red-700"
                                  }`}
                                >
                                  {s.account_status}
                                </span>
                              </td>
                              <td className="py-3.5 pr-5 pl-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setManageStaff(s)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#041E42] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#0A2E5C] active:scale-[0.98]"
                                >
                                  <UserCog className="h-3.5 w-3.5 text-[#C69749]" />
                                  <span>Manage</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile & Tablet Cards */}
                  <div className="space-y-3 lg:hidden">
                    {filteredStaff.map((s) => {
                      const wl = workloadMap.get(s.user_id) ?? {
                        active: 0,
                        resolved: 0,
                        breached: 0,
                      };
                      return (
                        <div
                          key={s.user_id}
                          className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-[#041E42]">
                                {s.email}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="rounded-md bg-[#041E42] px-2 py-0.5 text-[10px] font-semibold text-[#C69749]">
                                  {s.roles.join(", ")}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  Active: {wl.active} · Resolved: {wl.resolved}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                                s.account_status === "ACTIVE"
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-red-200 bg-red-50 text-red-700"
                              }`}
                            >
                              {s.account_status}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setManageStaff(s)}
                            className="mt-3 inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2 text-xs font-medium text-white active:scale-[0.98]"
                          >
                            <UserCog className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Manage Role &amp; Access</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          ) : (
            <RbacMatrixTab />
          )}
        </div>
      </div>

      <ProvisionStaffModal
        isOpen={provisionOpen}
        onClose={() => setProvisionOpen(false)}
        onToast={setToast}
      />

      <StaffManageModal
        staff={manageStaff}
        onClose={() => setManageStaff(null)}
        onToast={setToast}
      />
    </AdminShell>
  );
}