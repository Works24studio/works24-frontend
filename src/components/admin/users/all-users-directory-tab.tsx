"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Loader2,
  LogOut,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { apiRequest, extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

interface PlatformUserRow {
  user_id: string;
  email: string;
  phone?: string | null;
  account_status: "ACTIVE" | "SUSPENDED" | string;
  is_verified: boolean;
  roles: string[];
  created_at: string;
}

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

  // Single-user Suspend / Reactivate Modal
  const [statusModalUser, setStatusModalUser] =
    useState<PlatformUserRow | null>(null);
  const [singleStatusReason, setSingleStatusReason] = useState("");

  // Single-user Permanent Delete Modal
  const [deleteModalUser, setDeleteModalUser] =
    useState<PlatformUserRow | null>(null);
  const [confirmDeleteEmail, setConfirmDeleteEmail] = useState("");
  const [deleteReason, setDeleteReason] = useState("");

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

  const invalidateUserLists = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-platform-users"] });
    queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
    queryClient.invalidateQueries({ queryKey: ["admin-business-overview"] });
  };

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
      invalidateUserLists();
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

  const singleStatusMutation = useMutation({
    mutationFn: (payload: {
      userId: string;
      account_status: "ACTIVE" | "SUSPENDED";
      reason: string;
    }) =>
      adminUsersGovernanceApi.updateUserAccountStatus(payload.userId, {
        account_status: payload.account_status,
        reason: payload.reason,
      }),
    onSuccess: (_, vars) => {
      const targetEmail = statusModalUser?.email ?? "Account";
      setStatusModalUser(null);
      setSingleStatusReason("");
      invalidateUserLists();
      onToast({
        type: "success",
        title:
          vars.account_status === "SUSPENDED"
            ? "Account Suspended"
            : "Account Reactivated",
        message:
          vars.account_status === "SUSPENDED"
            ? `${targetEmail} is suspended and blocked from signing in.`
            : `${targetEmail} is active again with all profile data preserved.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Status Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const permanentDeleteMutation = useMutation({
    mutationFn: (payload: {
      userId: string;
      confirm_email: string;
      reason: string;
    }) =>
      apiRequest<{ deleted: boolean; email: string }>(
        `/admin/users/${payload.userId}`,
        {
          method: "DELETE",
          realm: "admin",
          body: {
            confirm_email: payload.confirm_email,
            reason: payload.reason,
          },
        }
      ),
    onSuccess: (res) => {
      setDeleteModalUser(null);
      setConfirmDeleteEmail("");
      setDeleteReason("");
      invalidateUserLists();
      onToast({
        type: "success",
        title: "Account Permanently Deleted",
        message: `${res.email} has been completely removed from Works24.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Deletion Failed",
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

  const items: PlatformUserRow[] = usersQuery.data?.items ?? [];
  const allChecked =
    items.length > 0 && items.every((u) => selectedIds.includes(u.user_id));

  const openSuspendOrActivate = (user: PlatformUserRow) => {
    setStatusModalUser(user);
    setSingleStatusReason(
      user.account_status === "SUSPENDED"
        ? "Suspension revoked by administrator."
        : ""
    );
  };

  const openPermanentDelete = (user: PlatformUserRow) => {
    setDeleteModalUser(user);
    setConfirmDeleteEmail("");
    setDeleteReason("");
  };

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
                  bulkStatusMutation.isPending || reason.trim().length < 5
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
            placeholder="Add a note explaining why these accounts are being suspended (at least 5 characters)..."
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
            <table className="w-full min-w-[1060px] table-fixed border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/90 text-[11px] font-medium tracking-wider text-slate-500 uppercase">
                  <th className="w-11 py-3.5 pr-2 pl-4">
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
                  <th className="w-[24%] px-3 py-3.5">Account &amp; Phone</th>
                  <th className="w-[19%] px-3 py-3.5">Roles</th>
                  <th className="w-[11%] px-3 py-3.5">Status</th>
                  <th className="w-[11%] px-3 py-3.5">Joined</th>
                  <th className="w-[31%] py-3.5 pr-5 pl-2 text-right">
                    Account Controls
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u) => {
                  const checked = selectedIds.includes(u.user_id);
                  const isSuperAdmin = u.roles.includes("SUPER_ADMIN");
                  const isSuspended = u.account_status === "SUSPENDED";

                  return (
                    <tr
                      key={u.user_id}
                      className="transition-colors duration-150 hover:bg-[#FBF7F0]/55"
                    >
                      <td className="py-3.5 pr-2 pl-4 align-middle">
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
                      <td className="px-3 py-3.5 align-middle">
                        <p className="truncate font-semibold text-[#041E42]">
                          {u.email}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {u.phone || "No phone listed"}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 align-middle">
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
                      <td className="px-3 py-3.5 align-middle">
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
                      <td className="px-3 py-3.5 align-middle text-xs text-slate-600">
                        {new Date(u.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3.5 pr-5 pl-2 text-right align-middle">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={revokeMutation.isPending}
                            onClick={() => revokeMutation.mutate(u.user_id)}
                            title="Sign out all active sessions"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#041E42] transition-colors hover:bg-slate-50"
                          >
                            <LogOut className="h-3.5 w-3.5 text-[#B28336]" />
                            <span>Sign Out</span>
                          </button>

                          {!isSuperAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openSuspendOrActivate(u)}
                                className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                  isSuspended
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                    : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
                                }`}
                              >
                                {isSuspended ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Reactivate</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban className="h-3.5 w-3.5" />
                                    <span>Suspend</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => openPermanentDelete(u)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 lg:hidden">
            {items.map((u) => {
              const isSuperAdmin = u.roles.includes("SUPER_ADMIN");
              const isSuspended = u.account_status === "SUSPENDED";
              return (
                <div
                  key={u.user_id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)]"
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

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => revokeMutation.mutate(u.user_id)}
                      className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 text-xs font-medium text-[#041E42]"
                    >
                      <LogOut className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>Sign Out</span>
                    </button>

                    {!isSuperAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openSuspendOrActivate(u)}
                          className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold ${
                            isSuspended
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Activate</span>
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" />
                              <span>Suspend</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => openPermanentDelete(u)}
                          className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-semibold text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Suspend / Reactivate Account Modal */}
      {statusModalUser &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setStatusModalUser(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/60 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#041E42] sm:text-lg">
                    {statusModalUser.account_status === "SUSPENDED"
                      ? "Reactivate User Account"
                      : "Suspend User Account"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    <strong>{statusModalUser.email}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusModalUser(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] p-3 text-xs leading-relaxed text-slate-700">
                {statusModalUser.account_status === "SUSPENDED"
                  ? "Restores full login access immediately. All saved profile data and history remain intact."
                  : "All profile and application records remain safely stored in the database, but this user will be immediately signed out and blocked from accessing their account."}
              </p>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#041E42]">
                  Reason / Audit Note (Min 5 characters) *
                </label>
                <textarea
                  rows={3}
                  value={singleStatusReason}
                  onChange={(e) => setSingleStatusReason(e.target.value)}
                  placeholder="Enter the reason for this action..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] p-3 text-xs text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusModalUser(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    singleStatusMutation.isPending ||
                    singleStatusReason.trim().length < 5
                  }
                  onClick={() =>
                    singleStatusMutation.mutate({
                      userId: statusModalUser.user_id,
                      account_status:
                        statusModalUser.account_status === "SUSPENDED"
                          ? "ACTIVE"
                          : "SUSPENDED",
                      reason: singleStatusReason.trim(),
                    })
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
                    statusModalUser.account_status === "SUSPENDED"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-[#041E42] hover:bg-[#0A2E5C]"
                  }`}
                >
                  {singleStatusMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {statusModalUser.account_status === "SUSPENDED"
                      ? "Confirm Reactivate"
                      : "Confirm Suspend"}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Permanent Delete Account Modal */}
      {deleteModalUser &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setDeleteModalUser(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/65 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                    <Trash2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-red-700 sm:text-lg">
                      Permanently Delete Account
                    </h3>
                    <p className="text-xs text-slate-600">
                      This action cannot be undone.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteModalUser(null)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800">
                Completely removes <strong>{deleteModalUser.email}</strong>, their
                login credentials, profile, applications, and memberships from the
                database.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#041E42]">
                    Type <strong>{deleteModalUser.email}</strong> to confirm *
                  </label>
                  <input
                    type="email"
                    value={confirmDeleteEmail}
                    onChange={(e) => setConfirmDeleteEmail(e.target.value)}
                    placeholder={deleteModalUser.email}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42] focus:border-red-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#041E42]">
                    Compliance / Deletion Reason (Min 8 characters) *
                  </label>
                  <input
                    type="text"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="e.g., Duplicate / test account cleanup"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42] focus:border-red-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteModalUser(null)}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    permanentDeleteMutation.isPending ||
                    confirmDeleteEmail.trim().toLowerCase() !==
                      deleteModalUser.email.trim().toLowerCase() ||
                    deleteReason.trim().length < 8
                  }
                  onClick={() =>
                    permanentDeleteMutation.mutate({
                      userId: deleteModalUser.user_id,
                      confirm_email: confirmDeleteEmail.trim(),
                      reason: deleteReason.trim(),
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {permanentDeleteMutation.isPending && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Delete Permanently</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}