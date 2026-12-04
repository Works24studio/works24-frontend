"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail, ShieldCheck, UserPlus, Users } from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { InviteTeamModal } from "@/components/employer/invite-team-modal";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

export default function EmployerTeamPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId } = useAuthStore();

  const activeCompany =
    platformUser?.companies.find((c) => c.company_id === activeCompanyId) ??
    platformUser?.companies[0];

  const canInviteMembers = Boolean(
    activeCompany?.permissions?.includes("company:members:invite") ||
      activeCompany?.roles?.includes("EMPLOYER_ADMIN")
  );

  const [inviteOpen, setInviteOpen] = useState(false);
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
        title: "Team Member Invited",
        message: `${created.email} has been added to your hiring workspace.`,
      });
      queryClient.invalidateQueries({ queryKey: ["employer-team"] });
    },
    onError: (err) => {
      setToast({
        type: "error",
        title: "Invite Failed",
        message: extractApiErrorMessage(err),
      });
    },
  });

  const members = teamQuery.data ?? [];

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-6">
        {/* Header Card */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
              Hiring Team &amp; Recruiters ({members.length})
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Manage recruiter seats, role permissions, and workspace access
            </p>
          </div>

          {canInviteMembers && (
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] sm:w-auto"
            >
              <UserPlus className="h-4 w-4 text-[#C69749]" />
              <span>Invite Team Member</span>
            </button>
          )}
        </div>

        {/* Team List */}
        {teamQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center sm:p-12">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
              No team members listed yet
            </h2>
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((member) => {
              const isAdmin = member.roles.includes("EMPLOYER_ADMIN");
              return (
                <div
                  key={member.membership_id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-150 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 break-all text-sm font-extrabold text-[#041E42]">
                        <Mail className="h-4 w-4 shrink-0 text-[#C69749]" />
                        <span>{member.email}</span>
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          member.membership_status === "ACTIVE"
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-600 text-white"
                        }`}
                      >
                        {member.membership_status}
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {member.job_title || "Recruiter"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {member.roles.map((role) => (
                      <span
                        key={role}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                          isAdmin
                            ? "bg-[#041E42] text-[#C69749]"
                            : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{role.replace("_", " ")}</span>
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