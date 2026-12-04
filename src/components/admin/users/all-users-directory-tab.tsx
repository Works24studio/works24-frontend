"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Loader2,
  LogOut,
  Search,
  ShieldAlert,
} from "lucide-react";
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
        title: "Users Updated",
        message: `${res.count} account(s) set to ${res.status}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Bulk Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const revokeMutation = useMutation({
    mutationFn: (userId: string) =>
      adminUsersGovernanceApi.revokeUserSessions(userId),
    onSuccess: (res) =>
      onToast({
        type: "success",
        title: "Sessions Revoked",
        message: res.message,
      }),
    onError: (err) =>
      onToast({
        type: "error",
        title: "Revoke Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const items = usersQuery.data?.items ?? [];
  const allChecked =
    items.length > 0 && items.every((u) => selectedIds.includes(u.user_id));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any platform user by email or phone..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#041E42] sm:text-sm"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setSelectedIds([]);
            setRoleFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
        >
          <option value="">All Roles</option>
          <option value="CANDIDATE">CANDIDATE</option>
          <option value="EMPLOYER_ADMIN">EMPLOYER_ADMIN</option>
          <option value="RECRUITER">RECRUITER</option>
          <option value="SUPPORT_AGENT">SUPPORT_AGENT</option>
          <option value="SUPPORT_LEAD">SUPPORT_LEAD</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "SUSPENDED")
          }
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="SUSPENDED">SUSPENDED</option>
        </select>
      </div>

      {selectedIds.length > 0 && (
        <div className="space-y-2.5 rounded-2xl border border-[#C69749] bg-[#041E42] p-4 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-xl bg-[#C69749] px-3 py-1 text-xs font-extrabold text-[#041E42]">
              {selectedIds.length} Users Selected
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={bulkStatusMutation.isPending}
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedIds,
                    account_status: "ACTIVE",
                    reason: "Bulk reactivated via Admin Users Directory",
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Bulk Activate</span>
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
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Bulk Suspend</span>
              </button>
            </div>
          </div>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Mandatory reason for bulk suspension (min 8 chars)..."
            className="w-full rounded-xl bg-white px-3 py-2 text-xs text-[#041E42]"
          />
        </div>
      )}

      {usersQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl bg-white p-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                  <th className="w-11 px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={() =>
                        setSelectedIds(
                          allChecked ? [] : items.map((u) => u.user_id)
                        )
                      }
                      className="h-4 w-4 cursor-pointer accent-[#C69749]"
                    />
                  </th>
                  <th className="px-4 py-3.5 font-extrabold">Email &amp; Phone</th>
                  <th className="px-4 py-3.5 font-extrabold">Roles</th>
                  <th className="px-4 py-3.5 font-extrabold">Status</th>
                  <th className="px-4 py-3.5 font-extrabold">Joined</th>
                  <th className="px-5 py-3.5 text-right font-extrabold">
                    Session Control
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u) => {
                  const checked = selectedIds.includes(u.user_id);
                  return (
                    <tr key={u.user_id} className="hover:bg-[#F6F7F9]">
                      <td className="px-4 py-3.5">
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
                          className="h-4 w-4 cursor-pointer accent-[#041E42]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-extrabold text-[#041E42]">
                          {u.email}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {u.phone || "No phone"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <span
                              key={r}
                              className="rounded-md bg-[#041E42]/8 px-2 py-0.5 text-[10px] font-extrabold text-[#041E42]"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            u.account_status === "ACTIVE"
                              ? "bg-emerald-600 text-white"
                              : "bg-red-600 text-white"
                          }`}
                        >
                          {u.account_status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {new Date(u.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={revokeMutation.isPending}
                          onClick={() => revokeMutation.mutate(u.user_id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-[11px] font-extrabold text-white"
                        >
                          <LogOut className="h-3 w-3 text-[#C69749]" />
                          <span>Revoke Sessions</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-2.5 lg:hidden">
            {items.map((u) => (
              <div
                key={u.user_id}
                className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-[#041E42]">
                      {u.email}
                    </p>
                    <p className="text-xs text-slate-500">
                      {u.roles.join(", ")}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      u.account_status === "ACTIVE"
                        ? "bg-emerald-600 text-white"
                        : "bg-red-600 text-white"
                    }`}
                  >
                    {u.account_status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => revokeMutation.mutate(u.user_id)}
                  className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-extrabold text-white"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#C69749]" />
                  <span>Force Revoke Sessions</span>
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}