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
  });

  const workloadQuery = useQuery({
    queryKey: ["admin-support-team-dashboard"],
    queryFn: adminSupportCrmApi.getTeamDashboard,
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

  const superAdminCount = allStaff.filter((s) =>
    s.roles.includes("SUPER_ADMIN")
  ).length;
  const leadCount = allStaff.filter((s) =>
    s.roles.includes("SUPPORT_LEAD")
  ).length;
  const agentCount = allStaff.filter((s) =>
    s.roles.includes("SUPPORT_AGENT")
  ).length;

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-4 sm:space-y-5">
        {/* Mobile-Adaptive Frosted Glass Sub-Screen Header */}
        <div className="sticky top-18 z-20 flex flex-col gap-2 rounded-2xl border border-white/85 bg-white/90 p-2 shadow-md shadow-slate-900/5 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-2">
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setSubTab("directory")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all duration-200 sm:justify-start sm:px-3.5 ${
                subTab === "directory"
                  ? "bg-[#041E42] text-white shadow-sm shadow-[#041E42]/20"
                  : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/70 sm:bg-transparent"
              }`}
            >
              <Users
                className={`h-4 w-4 shrink-0 ${
                  subTab === "directory" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span className="truncate">
                <span className="sm:hidden">Staff ({allStaff.length})</span>
                <span className="hidden sm:inline">
                  1. Staff Directory ({allStaff.length})
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("matrix")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all duration-200 sm:justify-start sm:px-3.5 ${
                subTab === "matrix"
                  ? "bg-[#041E42] text-white shadow-sm shadow-[#041E42]/20"
                  : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/70 sm:bg-transparent"
              }`}
            >
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  subTab === "matrix" ? "text-[#C69749]" : "text-slate-500"
                }`}
              />
              <span className="truncate">
                <span className="sm:hidden">RBAC Matrix</span>
                <span className="hidden sm:inline">
                  2. RBAC Permission Matrix
                </span>
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setProvisionOpen(true)}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] active:scale-98 sm:w-auto"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>Provision Staff</span>
          </button>
        </div>

        <div
          key={subTab}
          className="animate-[fadeIn_240ms_ease-out] space-y-4 sm:space-y-5"
        >
          {subTab === "directory" ? (
            <>
              {/* Staff Role KPIs */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                {[
                  { label: "Total Staff", value: allStaff.length },
                  { label: "Super Admins", value: superAdminCount },
                  { label: "Support Leads", value: leadCount },
                  { label: "Support Agents", value: agentCount },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-white/80 bg-white p-3.5 shadow-2xs sm:p-4"
                  >
                    <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                      {kpi.label}
                    </p>
                    <p className="mt-1 text-xl font-extrabold text-[#041E42] sm:text-2xl">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Search & Role Filter */}
              <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white p-3.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter staff by email..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />
                </div>

                <select
                  value={roleFilter}
                  onChange={(e) =>
                    setRoleFilter(
                      e.target.value as "ALL" | InternalStaffRoleName
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-extrabold text-[#041E42] sm:w-auto"
                >
                  <option value="ALL">All Internal Roles</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  <option value="SUPPORT_LEAD">SUPPORT_LEAD</option>
                  <option value="SUPPORT_AGENT">SUPPORT_AGENT</option>
                </select>
              </div>

              {/* Staff Table & Mobile Cards */}
              {staffQuery.isLoading ? (
                <div className="space-y-2.5 rounded-2xl bg-white p-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 animate-pulse rounded-xl bg-slate-100"
                    />
                  ))}
                </div>
              ) : filteredStaff.length === 0 ? (
                <div className="rounded-2xl bg-white p-10 text-center text-sm font-extrabold text-[#041E42]">
                  No internal staff members match this filter.
                </div>
              ) : (
                <>
                  {/* Desktop High-Density Table */}
                  <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                          <th className="w-[28%] px-5 py-3.5 font-extrabold">
                            Staff Email
                          </th>
                          <th className="w-[18%] px-4 py-3.5 font-extrabold">
                            RBAC Role
                          </th>
                          <th className="w-[24%] px-4 py-3.5 font-extrabold">
                            Ticket Workload
                          </th>
                          <th className="w-[14%] px-4 py-3.5 font-extrabold">
                            Status
                          </th>
                          <th className="w-[16%] px-5 py-3.5 text-right font-extrabold">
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
                              className="align-middle transition-colors hover:bg-[#F6F7F9]"
                            >
                              <td className="px-5 py-3.5">
                                <p className="font-extrabold text-[#041E42]">
                                  {s.email}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                  Joined{" "}
                                  {new Date(s.created_at).toLocaleDateString(
                                    "en-IN"
                                  )}
                                </p>
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`inline-block rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                                    s.roles.includes("SUPER_ADMIN")
                                      ? "bg-[#041E42] text-[#C69749]"
                                      : s.roles.includes("SUPPORT_LEAD")
                                        ? "bg-[#C69749] text-[#041E42]"
                                        : "bg-slate-200 text-slate-800"
                                  }`}
                                >
                                  {s.roles.join(", ")}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 font-bold text-slate-700">
                                Active: {wl.active} • Resolved: {wl.resolved}
                                {wl.breached > 0 && (
                                  <span className="ml-2 text-red-600">
                                    ({wl.breached} Breached)
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                    s.account_status === "ACTIVE"
                                      ? "bg-emerald-600 text-white"
                                      : "bg-red-600 text-white"
                                  }`}
                                >
                                  {s.account_status}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setManageStaff(s)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0A2E5C]"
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

                  {/* Mobile Adaptive Cards */}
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
                          className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-extrabold text-[#041E42]">
                                {s.email}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span className="rounded-md bg-[#041E42] px-2 py-0.5 text-[10px] font-extrabold text-[#C69749]">
                                  {s.roles.join(", ")}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  Active: {wl.active} • Done: {wl.resolved}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                s.account_status === "ACTIVE"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-red-600 text-white"
                              }`}
                            >
                              {s.account_status}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setManageStaff(s)}
                            className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2.5 text-xs font-extrabold text-white active:scale-98"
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