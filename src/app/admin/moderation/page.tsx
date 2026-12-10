"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Flag,
  RotateCcw,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import { extractApiErrorMessage } from "@/lib/api/client";

type ModerationTab = "users" | "companies" | "jobs";

export default function AdminModerationHubPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ModerationTab>("users");
  const [toast, setToast] = useState<SideToastState | null>(null);

  const suspendedUsersQuery = useQuery({
    queryKey: ["admin-moderation-suspended-users"],
    queryFn: () =>
      adminUsersGovernanceApi.listPlatformUsers({
        account_status: "SUSPENDED",
        limit: 100,
      }),
  });

  const rejectedOrgsQuery = useQuery({
    queryKey: ["admin-moderation-rejected-orgs"],
    queryFn: () =>
      adminGovernanceApi.listEmployers({
        verification_status: "REJECTED",
        limit: 100,
      }),
  });

  const rejectedJobsQuery = useQuery({
    queryKey: ["admin-moderation-rejected-jobs"],
    queryFn: () =>
      adminGovernanceApi.listJobs({
        status: "REJECTED",
        limit: 100,
      }),
  });

  const suspendedJobsQuery = useQuery({
    queryKey: ["admin-moderation-suspended-jobs"],
    queryFn: () =>
      adminGovernanceApi.listJobs({
        status: "SUSPENDED",
        limit: 100,
      }),
  });

  const reactivateUserMutation = useMutation({
    mutationFn: (userId: string) =>
      adminUsersGovernanceApi.updateUserAccountStatus(userId, {
        account_status: "ACTIVE",
        reason: "Reactivated from Reports & Moderation queue",
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-moderation-suspended-users"],
      });
      setToast({
        type: "success",
        title: "Account Reactivated",
        message: `${res.email} access has been restored.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const reopenJobMutation = useMutation({
    mutationFn: (jobId: string) =>
      adminGovernanceApi.moderateJob(jobId, {
        decision: "REOPEN_REVIEW",
        moderation_notes: "Reopened from Reports & Moderation queue",
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-moderation-rejected-jobs"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin-moderation-suspended-jobs"],
      });
      setToast({
        type: "success",
        title: "Job Moved to Review",
        message: `"${updated.job_title}" is back in Pending Review.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const suspendedUsers = suspendedUsersQuery.data?.items ?? [];
  const rejectedOrgs = rejectedOrgsQuery.data?.items ?? [];
  const flaggedJobs = [
    ...(rejectedJobsQuery.data?.items ?? []),
    ...(suspendedJobsQuery.data?.items ?? []),
  ];

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <Flag className="h-3.5 w-3.5" />
            <span>Trust &amp; Safety</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Reports &amp; Moderation
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Review suspended accounts, rejected organisations, and suspended or
            rejected job listings in one queue.
          </p>
        </section>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === "users"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:bg-[#F6F7F9]"
            }`}
          >
            <Users className="h-4 w-4 text-[#C69749]" />
            <span>Suspended Accounts ({suspendedUsers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("companies")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === "companies"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:bg-[#F6F7F9]"
            }`}
          >
            <Building2 className="h-4 w-4 text-[#C69749]" />
            <span>Rejected Organisations ({rejectedOrgs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("jobs")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === "jobs"
                ? "bg-[#041E42] text-white"
                : "text-slate-600 hover:bg-[#F6F7F9]"
            }`}
          >
            <Briefcase className="h-4 w-4 text-[#C69749]" />
            <span>Rejected &amp; Suspended Jobs ({flaggedJobs.length})</span>
          </button>
        </div>

        {/* Tab 1: Suspended Users */}
        {activeTab === "users" && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            {suspendedUsers.length === 0 ? (
              <p className="py-8 text-center text-xs font-medium text-slate-500 sm:text-sm">
                No suspended user accounts at the moment.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {suspendedUsers.map((u) => (
                  <div
                    key={u.user_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#041E42]">
                        {u.email}
                      </p>
                      <p className="mt-0.5 text-slate-500">
                        Roles: {u.roles.join(", ")} · Joined{" "}
                        {new Date(u.created_at).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={reactivateUserMutation.isPending}
                      onClick={() => reactivateUserMutation.mutate(u.user_id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Reactivate Account</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Rejected Organisations */}
        {activeTab === "companies" && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            {rejectedOrgs.length === 0 ? (
              <p className="py-8 text-center text-xs font-medium text-slate-500 sm:text-sm">
                No rejected organisations in the queue.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {rejectedOrgs.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#041E42]">
                        {c.name}
                      </p>
                      <p className="mt-0.5 text-slate-500">
                        {c.work_email || "No email"} · {c.city || "India"}
                      </p>
                    </div>
                    <Link
                      href="/admin/verifications"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                    >
                      <span>Review in Verifications</span>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Flagged / Rejected / Suspended Jobs */}
        {activeTab === "jobs" && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
            {flaggedJobs.length === 0 ? (
              <p className="py-8 text-center text-xs font-medium text-slate-500 sm:text-sm">
                No rejected or suspended jobs found.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {flaggedJobs.map((j) => (
                  <div
                    key={j.job_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#041E42]">
                          {j.job_title}
                        </p>
                        <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                          {j.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-500">
                        {j.company_name} · {j.job_location || "Remote"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={reopenJobMutation.isPending}
                      onClick={() => reopenJobMutation.mutate(j.job_id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 py-2 text-xs font-semibold text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reopen Review</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}