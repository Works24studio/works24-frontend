"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Info,
  LayoutGrid,
  Mail,
  Search,
  ShieldCheck,
  Table2,
  UserPlus,
  Users,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { InviteTeamModal } from "@/components/employer/invite-team-modal";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

type ViewMode = "cards" | "table";
type RoleFilter = "ALL" | "EMPLOYER_ADMIN" | "RECRUITER";

export default function EmployerTeamPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();

  const activeCompany =
    getActiveCompany() ??
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const canInviteMembers = Boolean(
    activeCompany?.permissions?.includes("company:members:invite") ||
      activeCompany?.roles?.includes("EMPLOYER_ADMIN")
  );

  const [inviteOpen, setInviteOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<SideToastState | null>(null);

  const teamQuery = useQuery({
    queryKey: ["employer-team", activeCompanyId],
    queryFn: employerApi.listTeam,
  });

  const inviteMutation = useMutation({
    mutationFn: employerApi.inviteTeamMember,
    onSuccess: (created) => {
      setInviteOpen(false);
      setToast({
        type: "success",
        title: "Team Member Added",
        message: `${created.email} now has access to ${
          activeCompany?.company_name || "your workspace"
        }.`,
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-team", activeCompanyId],
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Could Not Send Invite",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const members = teamQuery.data ?? [];

  const filteredMembers = members.filter((m) => {
    const matchesRole =
      roleFilter === "ALL" || m.roles.includes(roleFilter);
    if (!matchesRole) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      m.email.toLowerCase().includes(q) ||
      (m.job_title ?? "").toLowerCase().includes(q) ||
      m.roles.some((r) => r.toLowerCase().includes(q))
    );
  });

  const adminCount = members.filter((m) =>
    m.roles.includes("EMPLOYER_ADMIN")
  ).length;
  const recruiterCount = members.filter((m) =>
    m.roles.includes("RECRUITER")
  ).length;

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {/* Top Adaptive Header */}
        <div
          style={{ perspective: "1200px" }}
          className="animate-auth-enter flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749]/80 sm:flex-row sm:items-center sm:justify-between sm:p-6"
        >
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              {activeCompany?.company_name || "Hiring Workspace"}
            </span>
            <h1 className="mt-1.5 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Hiring Team &amp; Recruiters ({members.length})
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Manage recruiter seats, role permissions, and team access for posting roles and reviewing candidates.
            </p>
          </div>

          {canInviteMembers && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:w-auto sm:text-sm"
            >
              <UserPlus className="h-4 w-4 text-[#C69749]" />
              <span>Invite Team Member</span>
            </button>
          )}
        </div>

        {/* Summary KPI Strip */}
        <section
          style={{ perspective: "1200px" }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
        >
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">Total Seats</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
              {members.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Active workspace members</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">
              Employer Admins
            </p>
            <p className="mt-1.5 text-2xl font-semibold text-[#041E42] sm:text-3xl">
              {adminCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Profile, billing &amp; team invites
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
            <p className="text-xs font-medium text-slate-500">Recruiters</p>
            <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] sm:text-3xl">
              {recruiterCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Roles, clients &amp; ATS pipeline
            </p>
          </div>
        </section>

        {/* Filter, Search & View Mode Bar */}
        <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
              {(
                [
                  { key: "ALL", label: "All Members" },
                  { key: "EMPLOYER_ADMIN", label: "Admins" },
                  { key: "RECRUITER", label: "Recruiters" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRoleFilter(tab.key)}
                  className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                    roleFilter === tab.key
                      ? "bg-[#041E42] text-white"
                      : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="inline-flex self-start rounded-xl border border-slate-200 bg-[#F6F7F9] p-1 sm:self-auto">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  viewMode === "cards"
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5 text-[#C69749]" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  viewMode === "table"
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                <Table2 className="h-3.5 w-3.5 text-[#C69749]" />
                <span>Table</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by email, job title, or role..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2.5 pr-4 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-[#F6F7F9]/80 px-3.5 py-2 text-xs text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B28336]" />
            <span>
              Note: Inviting a teammate sends a welcome email and immediately assigns their workspace role so they can collaborate on jobs and applicants.
            </span>
          </div>
        </div>

        {/* Team Members List / Table */}
        {teamQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Users className="mx-auto h-10 w-10 text-[#B28336]" />
            <h2 className="mt-3 text-base font-semibold text-[#041E42] sm:text-lg">
              No team members match this filter
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Clear your search or invite a recruiter to join this hiring workspace.
            </p>
            {canInviteMembers && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#0A2E5C] sm:text-sm"
              >
                <UserPlus className="h-4 w-4 text-[#C69749]" />
                <span>Invite Team Member</span>
              </button>
            )}
          </div>
        ) : viewMode === "table" ? (
          <div className="animate-auth-enter overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_4px_0_0_rgba(4,30,66,0.06)]">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="py-3.5 pr-4 pl-5">Member Email</th>
                  <th className="px-3 py-3.5">Job Title</th>
                  <th className="px-3 py-3.5">Workspace Roles</th>
                  <th className="py-3.5 pr-5 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => {
                  const isAdmin = member.roles.includes("EMPLOYER_ADMIN");
                  return (
                    <tr
                      key={member.membership_id}
                      className="transition-colors hover:bg-[#FBF7F0]/55"
                    >
                      <td className="py-3.5 pr-4 pl-5 font-semibold text-[#041E42]">
                        <span className="inline-flex items-center gap-2 break-all">
                          <Mail className="h-4 w-4 shrink-0 text-[#B28336]" />
                          <span>{member.email}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-slate-600">
                        {member.job_title || "Recruiter"}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {member.roles.map((role) => (
                            <span
                              key={role}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                                isAdmin
                                  ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                                  : "border-slate-200 bg-[#F6F7F9] text-slate-700"
                              }`}
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>{role.replaceAll("_", " ")}</span>
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 pr-5 pl-3 text-right">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            member.membership_status === "ACTIVE"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {member.membership_status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            style={{ perspective: "1200px" }}
            className="space-y-3"
          >
            {filteredMembers.map((member, idx) => {
              const isAdmin = member.roles.includes("EMPLOYER_ADMIN");
              return (
                <div
                  key={member.membership_id}
                  style={{ animationDelay: `${idx * 35}ms` }}
                  className="animate-auth-enter flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] hover:shadow-[0_12px_24px_-12px_rgba(4,30,66,0.14)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 break-all text-sm font-semibold text-[#041E42] sm:text-base">
                        <Mail className="h-4 w-4 shrink-0 text-[#B28336]" />
                        <span>{member.email}</span>
                      </span>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          member.membership_status === "ACTIVE"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-100 text-slate-600"
                        }`}
                      >
                        {member.membership_status}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {member.job_title || "Recruiter"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {member.roles.map((role) => (
                      <span
                        key={role}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                          isAdmin
                            ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                            : "border-slate-200 bg-[#F6F7F9] text-slate-700"
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{role.replaceAll("_", " ")}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <InviteTeamModal
        isOpen={inviteOpen}
        isSubmitting={inviteMutation.isPending}
        onClose={() => setInviteOpen(false)}
        onSubmit={(payload) => inviteMutation.mutate(payload)}
      />
    </EmployerShell>
  );
}