"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Ban,
  Briefcase,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Search,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

interface ResdexDirectoryScreenProps {
  onToast?: (t: SideToastState) => void;
}

function formatDisplayNameFromEmail(email: string): string {
  const local = email.split("@")[0] || "Candidate";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function ResdexDirectoryScreen({ onToast }: ResdexDirectoryScreenProps) {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState<string>("CANDIDATE");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "SUSPENDED"
  >("ALL");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkReason, setBulkReason] = useState("");
  const [showBulkSuspendBox, setShowBulkSuspendBox] = useState(false);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    if (!selectedUserId) {
      setModalVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setModalVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDossierModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId]);

  const closeDossierModal = () => {
    setModalVisible(false);
    setTimeout(() => setSelectedUserId(null), 220);
  };

  const usersQuery = useQuery({
    queryKey: ["admin-resdex-users", roleFilter, statusFilter, search],
    queryFn: () =>
      adminGovernanceApi.listUsersForResdex({
        role: roleFilter || undefined,
        account_status: statusFilter === "ALL" ? undefined : statusFilter,
        q: search || undefined,
        limit: 30,
      }),
  });

  const users = usersQuery.data?.items ?? [];

  const dossierQueries = useQueries({
    queries: users.map((u) => ({
      queryKey: ["admin-user-360", u.user_id],
      queryFn: () => adminGovernanceApi.getUser360Dossier(u.user_id),
      staleTime: 60_000,
    })),
  });

  const dossierMap = useMemo(() => {
    const map = new Map<string, (typeof dossierQueries)[number]["data"]>();
    users.forEach((u, idx) => {
      if (dossierQueries[idx]?.data) {
        map.set(u.user_id, dossierQueries[idx].data);
      }
    });
    return map;
  }, [users, dossierQueries]);

  const selectedDossier = selectedUserId
    ? dossierMap.get(selectedUserId)
    : undefined;

  const bulkStatusMutation = useMutation({
    mutationFn: async ({
      userIds,
      account_status,
      reason,
    }: {
      userIds: string[];
      account_status: "ACTIVE" | "SUSPENDED";
      reason: string;
    }) => {
      await Promise.all(
        userIds.map((uid) =>
          adminGovernanceApi.updateUserAccountStatus(uid, {
            account_status,
            reason,
          })
        )
      );
      return { count: userIds.length, account_status };
    },
    onSuccess: (res) => {
      setSelectedIds([]);
      setBulkReason("");
      setShowBulkSuspendBox(false);
      queryClient.invalidateQueries({ queryKey: ["admin-resdex-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-360"] });
      onToast?.({
        type: "success",
        title: "Bulk Action Completed",
        message: `${res.count} candidate/user account(s) updated to ${res.account_status}.`,
      });
    },
    onError: (err) =>
      onToast?.({
        type: "error",
        title: "Bulk Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const allSelected =
    users.length > 0 && users.every((u) => selectedIds.includes(u.user_id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(users.map((u) => u.user_id));
    }
  };

  const toggleRow = (uid: string) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const exportSelectedToExcel = () => {
    const targetUsers =
      selectedIds.length > 0
        ? users.filter((u) => selectedIds.includes(u.user_id))
        : users;

    const rowsHtml = targetUsers
      .map((u, idx) => {
        const d = dossierMap.get(u.user_id);
        const cand = d?.candidate_context;
        const fullName =
          cand?.full_name || formatDisplayNameFromEmail(u.email);
        return `
          <tr>
            <td style="padding:8px;border:1px solid #CBD5E1;">${idx + 1}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;font-weight:bold;color:#041E42;">${fullName}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${u.email}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${u.phone || "-"}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${cand?.current_city || "-"}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${cand?.experience_mode || "-"}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${cand ? `${cand.completeness_score}%` : "-"}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${cand?.cv_quality_score ?? "-"}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${cand?.total_applications ?? 0}</td>
            <td style="padding:8px;border:1px solid #CBD5E1;">${u.account_status}</td>
          </tr>
        `;
      })
      .join("");

    const doc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="utf-8" /></head>
        <body>
          <table style="border-collapse:collapse;width:100%;">
            <tr><td colspan="10" style="background:#041E42;color:#C69749;font-size:14pt;font-weight:bold;padding:10px;">WORKS24 RESDEX TALENT DATABASE EXPORT</td></tr>
            <tr style="background:#C69749;color:#041E42;font-weight:bold;">
              <th style="padding:8px;border:1px solid #041E42;">#</th>
              <th style="padding:8px;border:1px solid #041E42;">Candidate Name</th>
              <th style="padding:8px;border:1px solid #041E42;">Email</th>
              <th style="padding:8px;border:1px solid #041E42;">Phone</th>
              <th style="padding:8px;border:1px solid #041E42;">City</th>
              <th style="padding:8px;border:1px solid #041E42;">Experience Mode</th>
              <th style="padding:8px;border:1px solid #041E42;">Profile %</th>
              <th style="padding:8px;border:1px solid #041E42;">CV Score</th>
              <th style="padding:8px;border:1px solid #041E42;">Applications</th>
              <th style="padding:8px;border:1px solid #041E42;">Status</th>
            </tr>
            ${rowsHtml}
          </table>
        </body>
      </html>
    `;
    const blob = new Blob(["\ufeff", doc], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `works24-resdex-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/95 p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate email or phone..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#041E42] sm:text-sm"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setSelectedIds([]);
              setRoleFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="CANDIDATE">Candidates (Resdex Pool)</option>
            <option value="EMPLOYER_ADMIN">Employer Admins</option>
            <option value="RECRUITER">Recruiters</option>
            <option value="">All Platform Users</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "SUSPENDED")
            }
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="SUSPENDED">Suspended Accounts</option>
          </select>
        </div>

        <button
          type="button"
          disabled={users.length === 0}
          onClick={exportSelectedToExcel}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>
            Export {selectedIds.length > 0 ? `Selected (${selectedIds.length})` : "Resdex Excel"}
          </span>
        </button>
      </div>

      {/* Smooth Bulk Editing Toolbar */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)] ${
          selectedIds.length > 0
            ? "max-h-48 opacity-100"
            : "pointer-events-none max-h-0 opacity-0"
        }`}
      >
        <div className="space-y-3 rounded-2xl border border-[#C69749] bg-[#041E42] p-4 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="rounded-xl bg-[#C69749] px-3 py-1 text-xs font-extrabold text-[#041E42]">
                {selectedIds.length} Selected
              </span>
              <span className="text-xs font-bold text-slate-200">
                Bulk Candidate &amp; Account Governance
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkStatusMutation.isPending}
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedIds,
                    account_status: "ACTIVE",
                    reason: "Bulk activated via Admin Resdex Command Centre",
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {bulkStatusMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>Bulk Activate</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBulkSuspendBox((s) => !s)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-red-700"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Bulk Suspend</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="cursor-pointer rounded-xl bg-slate-800 px-3 py-2 text-xs font-extrabold text-white hover:bg-slate-700"
              >
                Clear
              </button>
            </div>
          </div>

          {showBulkSuspendBox && (
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <input
                type="text"
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                placeholder="Enter suspension reason (min 8 characters)..."
                className="flex-1 rounded-xl border border-white/20 bg-white px-3.5 py-2 text-xs text-[#041E42]"
              />
              <button
                type="button"
                disabled={
                  bulkStatusMutation.isPending || bulkReason.trim().length < 8
                }
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedIds,
                    account_status: "SUSPENDED",
                    reason: bulkReason.trim(),
                  })
                }
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Confirm Bulk Suspend</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {usersQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl border border-white/80 bg-white p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-white/80 bg-white p-10 text-center">
          <p className="text-sm font-extrabold text-[#041E42]">
            No Resdex records match this search.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Full Tabular View */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                  <th className="w-11 px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all rows"
                      className="h-4 w-4 cursor-pointer accent-[#C69749]"
                    />
                  </th>
                  <th className="px-4 py-3.5 font-extrabold">
                    Candidate / User Name
                  </th>
                  <th className="px-4 py-3.5 font-extrabold">Location &amp; Mode</th>
                  <th className="px-4 py-3.5 font-extrabold">Profile &amp; CV Score</th>
                  <th className="px-4 py-3.5 font-extrabold">Applications</th>
                  <th className="px-4 py-3.5 font-extrabold">Account Status</th>
                  <th className="px-5 py-3.5 text-right font-extrabold">
                    Dossier
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const dossier = dossierMap.get(u.user_id);
                  const cand = dossier?.candidate_context;
                  const displayName =
                    cand?.full_name || formatDisplayNameFromEmail(u.email);
                  const isChecked = selectedIds.includes(u.user_id);

                  return (
                    <tr
                      key={u.user_id}
                      className={`align-middle transition-colors duration-150 ${
                        isChecked ? "bg-[#FBF7F0]" : "hover:bg-[#F6F7F9]"
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRow(u.user_id)}
                          aria-label={`Select ${displayName}`}
                          className="h-4 w-4 cursor-pointer accent-[#041E42]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-extrabold text-[#041E42]">
                          {displayName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {u.email} {u.phone ? `• ${u.phone}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-800">
                          {cand?.current_city || "India"}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                          {cand?.experience_mode || u.roles[0] || "USER"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        {cand ? (
                          <div className="space-y-1">
                            <span className="inline-block rounded-lg bg-[#041E42]/8 px-2 py-0.5 text-[11px] font-extrabold text-[#041E42]">
                              Profile: {cand.completeness_score}%
                            </span>
                            <p className="text-[11px] font-bold text-slate-600">
                              CV Score: {cand.cv_quality_score ?? "N/A"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {u.roles.join(", ")}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-[#041E42]">
                        {cand ? `${cand.total_applications} Applied` : "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            u.account_status === "ACTIVE"
                              ? "bg-emerald-600 text-white"
                              : "bg-red-600 text-white"
                          }`}
                        >
                          {u.account_status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(u.user_id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0A2E5C]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>360° View</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile App Cards */}
          <div className="space-y-3 lg:hidden">
            {users.map((u) => {
              const dossier = dossierMap.get(u.user_id);
              const cand = dossier?.candidate_context;
              const displayName =
                cand?.full_name || formatDisplayNameFromEmail(u.email);
              const isChecked = selectedIds.includes(u.user_id);

              return (
                <div
                  key={u.user_id}
                  className={`rounded-2xl border p-4 shadow-2xs transition ${
                    isChecked
                      ? "border-[#C69749] bg-[#FBF7F0]"
                      : "border-white/80 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleRow(u.user_id)}
                        className="mt-1 h-4 w-4 accent-[#041E42]"
                      />
                      <div>
                        <p className="text-sm font-extrabold text-[#041E42]">
                          {displayName}
                        </p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                        <p className="mt-1 text-[11px] font-bold text-slate-600">
                          {cand?.current_city || "India"} •{" "}
                          {cand
                            ? `${cand.completeness_score}% Profile • ${cand.total_applications} Apps`
                            : u.roles[0]}
                        </p>
                      </div>
                    </label>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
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
                    onClick={() => setSelectedUserId(u.user_id)}
                    className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2 text-xs font-extrabold text-white"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Open 360° Candidate Dossier</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Non-Clipping Smooth In/Out 360° Dossier Modal */}
      {selectedUserId && (
        <div
          onClick={closeDossierModal}
          className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#041E42]/65 pt-14 backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-6 ${
            modalVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[calc(100dvh-4rem)] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white shadow-2xl transition-all duration-250 ease-[cubic-bezier(0.25,0.8,0.25,1)] sm:max-h-[86dvh] sm:rounded-3xl ${
              modalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-6 scale-95 opacity-0"
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#041E42]">
                    {selectedDossier?.candidate_context?.full_name ||
                      selectedDossier?.user.email ||
                      "Candidate Dossier"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Full 360° Resdex Profile &amp; Governance
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDossierModal}
                className="cursor-pointer rounded-xl bg-slate-900 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {!selectedDossier ? (
                <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
              ) : (
                <>
                  <div className="rounded-2xl bg-[#F6F7F9] p-4">
                    <p className="text-sm font-extrabold text-[#041E42]">
                      {selectedDossier.candidate_context?.full_name ||
                        formatDisplayNameFromEmail(selectedDossier.user.email)}
                    </p>
                    <p className="text-xs text-slate-600">
                      {selectedDossier.user.email}
                      {selectedDossier.user.phone
                        ? ` • ${selectedDossier.user.phone}`
                        : ""}
                    </p>
                    <p className="mt-1 text-[11px] font-bold text-slate-500">
                      Account: {selectedDossier.user.account_status} • Joined{" "}
                      {new Date(
                        selectedDossier.user.created_at
                      ).toLocaleDateString("en-IN")}
                    </p>
                  </div>

                  {selectedDossier.candidate_context && (
                    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 p-4 sm:grid-cols-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          City &amp; Track
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                          <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                          {selectedDossier.candidate_context.current_city ||
                            "India"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedDossier.candidate_context.experience_mode}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          Completeness
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                          <Award className="h-3.5 w-3.5 text-[#C69749]" />
                          {selectedDossier.candidate_context.completeness_score}
                          %
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          CV Quality
                        </p>
                        <p className="mt-1 text-xs font-extrabold text-[#041E42]">
                          {selectedDossier.candidate_context.cv_quality_score ??
                            "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          Applications
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                          <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                          {selectedDossier.candidate_context.total_applications}
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedDossier.company_workspaces.length > 0 && (
                    <div>
                      <p className="text-xs font-extrabold uppercase text-slate-500">
                        Linked Organisations
                      </p>
                      <div className="mt-2 space-y-2">
                        {selectedDossier.company_workspaces.map((cw) => (
                          <div
                            key={cw.company_id}
                            className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                          >
                            <span className="font-extrabold text-[#041E42]">
                              {cw.company_name}
                            </span>
                            <span className="rounded-full bg-[#C69749] px-2.5 py-0.5 text-[10px] font-extrabold text-[#041E42]">
                              {cw.verification_status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}