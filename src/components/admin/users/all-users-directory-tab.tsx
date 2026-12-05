"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, LogOut, Search, ShieldAlert } from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

export function AllUsersDirectoryTab({
  onToast,
}: {
  onToast: (t: SideToastState) => void;
}) {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "SUSPENDED"
  >("ALL");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reason, setReason] = useState("");

  const usersQuery = useQuery({
    queryKey: ["admin-platform-users", roleFilter, statusFilter, search],
    queryFn: () =>
      adminUsersGovernanceApi.listPlatformUsers({
        role: roleFilter || undefined,
        account_status: statusFilter === "ALL" ? undefined : statusFilter,
        q: search || undefined,
        limit: 60,
      }),
  });

  const bulkStatusMutation = useMutation({
    mutationFn: async (payload: {
      userIds: string[];
      account_status: "ACTIVE" | "SUSPENDED";
      reason: string;
    }) => {
      await Promise.all(
        payload.userIds.map((uid) =>
          adminUsersGovernanceApi.updateUserAccountStatus(uid, {
            account_status: payload.account_status,
            reason: payload.reason,
          })
        )
      );
      return { count: payload.userIds.length, status: payload.account_status };
    },
    onSuccess: (res) => {
      setSelectedIds([]);
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-platform-users"] });
      onToast({
        type: "success",
        title: "Accounts Updated",
        message: `${res.count} account(s) set to ${res.status.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Could Not Update Accounts",
        message: extractApiErrorMessage(err),
      }),
  });

  const revokeMutation = useMutation({
    mutationFn: (userId: string) =>
      adminUsersGovernanceApi.revokeUserSessions(userId),
    onSuccess: (res) =>
      onToast({
        type: "success",
        title: "Sessions Signed Out",
        message: res.message || "Active sessions for this account were ended.",
      }),
    onError: (err) =>
      onToast({
        type: "error",
        title: "Could Not Sign Out Sessions",
        message: extractApiErrorMessage(err),
      }),
  });

  const items = usersQuery.data?.items ?? [];
  const allChecked =
    items.length > 0 && items.every((u) => selectedIds.includes(u.user_id));

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email or phone number..."
            className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setSelectedIds([]);
            setRoleFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
        >
          <option value="">All Roles</option>
          <option value="CANDIDATE">Candidate</option>
          <option value="EMPLOYER_ADMIN">Employer Admin</option>
          <option value="RECRUITER">Recruiter</option>
          <option value="SUPPORT_AGENT">Support Agent</option>
          <option value="SUPPORT_LEAD">Support Lead</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "SUSPENDED")
          }
          className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="animate-[fadeSlideUp_200ms_cubic-bezier(0.22,1,0.36,1)_both] space-y-2.5 rounded-2xl border border-[#C69749] bg-[#041E42] p-4 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-xl bg-[#C69749] px-3 py-1 text-xs font-semibold text-[#041E42]">
              {selectedIds.length} account{selectedIds.length === 1 ? "" : "s"}{" "}
              selected
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={bulkStatusMutation.isPending}
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedIds,
                    account_status: "ACTIVE",
                    reason: "Reactivated via Admin Users Directory",
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Activate Selected</span>
              </button>
              <button
                type="button"
                disabled={
                  bulkStatusMutation.isPending || reason.trim().length < 8
                }
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedIds,
                    account_status: "SUSPENDED",
                    reason: reason.trim(),
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-red-700 active:scale-[0.98] disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Suspend Selected</span>
              </button>
            </div>
          </div>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Add a note explaining why these accounts are being suspended (at least 8 characters)..."
            className="w-full rounded-xl bg-white px-3.5 py-2 text-xs text-[#041E42] focus:outline-none sm:text-sm"
          />
        </div>
      )}

      {/* Loading / Table / Mobile Cards */}
      {usersQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
            <table className="w-full table-fixed border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="w-12 py-3.5 pr-2 pl-4">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={() =>
                        setSelectedIds(
                          allChecked ? [] : items.map((u) => u.user_id)
                        )
                      }
                      aria-label="Select all users"
                      className="h-4 w-4 cursor-pointer accent-[#041E42]"
                    />
                  </th>
                  <th className="w-[28%] px-3 py-3.5">Account &amp; Phone</th>
                  <th className="w-[22%] px-3 py-3.5">Roles</th>
                  <th className="w-[13%] px-3 py-3.5">Status</th>
                  <th className="w-[13%] px-3 py-3.5">Joined</th>
                  <th className="w-[14%] py-3.5 pr-5 pl-2 text-right">
                    Session Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u) => {
                  const checked = selectedIds.includes(u.user_id);
                  return (
                    <tr
                      key={u.user_id}
                      className="transition-colors duration-150 hover:bg-[#FBF7F0]/55"
                    >
                      <td className="py-3.5 pr-2 pl-4 align-top">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(u.user_id)
                                ? prev.filter((id) => id !== u.user_id)
                                : [...prev, u.user_id]
                            )
                          }
                          aria-label={`Select ${u.email}`}
                          className="h-4 w-4 cursor-pointer accent-[#041E42]"
                        />
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <p className="truncate font-semibold text-[#041E42]">
                          {u.email}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {u.phone || "No phone listed"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <span
                              key={r}
                              className="rounded-md border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-medium text-[#041E42]"
                            >
                              {r.replaceAll("_", " ")}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            u.account_status === "ACTIVE"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {u.account_status}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 align-top text-xs text-slate-600">
                        {new Date(u.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3.5 pr-5 pl-2 text-right align-top">
                        <button
                          type="button"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(u.user_id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#041E42] transition-all duration-150 hover:bg-slate-50 active:scale-[0.98]"
                        >
                          <LogOut className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>Sign Out Devices</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:hidden">
            {items.map((u) => (
              <div
                key={u.user_id}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:border-[#C69749]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#041E42]">
                      {u.email}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {u.roles.map((r) => r.replaceAll("_", " ")).join(" · ")}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      u.account_status === "ACTIVE"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {u.account_status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => revokeMutation.mutate(u.user_id)}
                  className="mt-3 inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 text-xs font-medium text-[#041E42] transition-all duration-150 hover:bg-white active:scale-[0.98]"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>Sign Out All Devices</span>
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}