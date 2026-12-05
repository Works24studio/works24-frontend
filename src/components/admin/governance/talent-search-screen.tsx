"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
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
} from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import type { CandidateDossierTabKey } from "@/components/admin/users/candidate-dossier-modal";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

interface TalentSearchScreenProps {
  onOpenCandidateProfile?: (
    profileId: string,
    tab?: CandidateDossierTabKey
  ) => void;
  onToast?: (t: SideToastState) => void;
}

function formatDisplayNameFromEmail(email: string): string {
  const local = email.split("@")[0] || "Candidate";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function TalentSearchScreen({
  onOpenCandidateProfile,
  onToast,
}: TalentSearchScreenProps) {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState<string>("CANDIDATE");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "SUSPENDED"
  >("ALL");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkReason, setBulkReason] = useState("");
  const [showBulkSuspendBox, setShowBulkSuspendBox] = useState(false);

  const usersQuery = useQuery({
    queryKey: ["admin-talent-search-users", roleFilter, statusFilter, search],
    queryFn: () =>
      adminGovernanceApi.listUsersForResdex({
        role: roleFilter || undefined,
        account_status: statusFilter === "ALL" ? undefined : statusFilter,
        q: search || undefined,
        limit: 40,
      }),
  });

  const users = usersQuery.data?.items ?? [];

  const dossierQueries = useQueries({
    queries: users.map((u) => ({
      queryKey: ["admin-user-dossier", u.user_id],
      queryFn: () => adminGovernanceApi.getUserDossier(u.user_id),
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
      queryClient.invalidateQueries({ queryKey: ["admin-talent-search-users"] });
      queryClient.invalidateQueries({ queryKey: ["admin-user-dossier"] });
      onToast?.({
        type: "success",
        title: "Bulk Action Completed",
        message: `${res.count} account(s) set to ${res.account_status.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      onToast?.({
        type: "error",
        title: "Bulk Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  useEffect(() => {
    if (selectedIds.length === 0) {
      setShowBulkSuspendBox(false);
    }
  }, [selectedIds.length]);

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

  const exportSelectedToFormattedExcel = () => {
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
        const bg = idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
        const statusColor =
          u.account_status === "ACTIVE" ? "#15803D" : "#B91C1C";

        return `
          <tr style="background:${bg};">
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${idx + 1}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;font-weight:bold;color:#041E42;white-space:nowrap;">${escapeHtml(fullName)}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${escapeHtml(u.email)}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${escapeHtml(u.phone || "—")}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${escapeHtml(cand?.current_city || "India")}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${escapeHtml(cand?.experience_mode || u.roles.join(", ") || "—")}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${cand ? `${cand.completeness_score}%` : "—"}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${escapeHtml(cand?.cv_quality_score ?? "—")}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;white-space:nowrap;">${cand?.total_applications ?? 0}</td>
            <td style="padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;font-weight:bold;color:${statusColor};white-space:nowrap;">${escapeHtml(u.account_status)}</td>
          </tr>
        `;
      })
      .join("");

    const doc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:x="urn:schemas-microsoft-com:office:excel"
            xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta charset="utf-8" />
          <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Talent_Search</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
        </head>
        <body>
          <table style="border-collapse:collapse;width:100%;">
            <tr>
              <td colspan="10" style="background:#041E42;color:#C69749;font-family:Calibri,Arial,sans-serif;font-size:14pt;font-weight:bold;padding:12px 14px;border:1px solid #041E42;white-space:nowrap;">
                WORKS24 — TALENT SEARCH EXPORT
              </td>
            </tr>
            <tr>
              <td colspan="10" style="background:#0A2E5C;color:#FFFFFF;font-family:Calibri,Arial,sans-serif;font-size:9.5pt;padding:6px 14px;border:1px solid #0A2E5C;white-space:nowrap;">
                Exported: ${escapeHtml(new Date().toLocaleString("en-IN"))} &nbsp;|&nbsp; Records: ${targetUsers.length}
              </td>
            </tr>
            <tr style="background:#C69749;color:#041E42;font-weight:bold;">
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">#</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Candidate Name</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Email</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Phone</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">City</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Track / Role</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Profile %</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">CV Score</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Applications</th>
              <th style="padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;text-align:left;white-space:nowrap;">Status</th>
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
    a.download = `works24-talent-search-${new Date().toISOString().slice(0, 10)}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    onToast?.({
      type: "success",
      title: "Excel Report Downloaded",
      message: `Exported ${targetUsers.length} formatted talent records.`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Filter & Export Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 sm:min-w-[220px] sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate email or phone..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setSelectedIds([]);
              setRoleFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="CANDIDATE">Candidates (Talent Pool)</option>
            <option value="EMPLOYER_ADMIN">Employer Admins</option>
            <option value="RECRUITER">Recruiters</option>
            <option value="">All Platform Users</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "SUSPENDED")
            }
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="SUSPENDED">Suspended Accounts</option>
          </select>
        </div>

        <button
          type="button"
          disabled={users.length === 0}
          onClick={exportSelectedToFormattedExcel}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-semibold text-[#9A6F26] transition-all duration-150 hover:bg-[#C69749] hover:text-[#041E42] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
          <span>
            {selectedIds.length > 0
              ? `Export Selected (${selectedIds.length})`
              : "Download Excel (.xls)"}
          </span>
        </button>
      </div>

      {/* Bulk Action Toolbar */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          selectedIds.length > 0
            ? "max-h-48 opacity-100"
            : "pointer-events-none max-h-0 opacity-0"
        }`}
      >
        <div className="space-y-3 rounded-2xl border border-[#C69749] bg-[#041E42] p-4 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="whitespace-nowrap rounded-xl bg-[#C69749] px-3 py-1 text-xs font-semibold text-[#041E42]">
                {selectedIds.length} Selected
              </span>
              <span className="text-xs font-medium text-slate-200">
                Bulk Account Actions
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
                    reason: "Bulk activated via Admin Talent Search",
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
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
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-red-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-red-700"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Bulk Suspend</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="cursor-pointer whitespace-nowrap rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700"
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
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Confirm Bulk Suspend</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {usersQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#041E42]">
            No talent records match this search.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Tabular View (No Wrap Text Errors) */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
            <table className="w-full min-w-[1040px] table-fixed border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-11 py-3.5 pr-2 pl-4">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all rows"
                      className="h-4 w-4 cursor-pointer accent-[#041E42]"
                    />
                  </th>
                  <th className="w-[26%] px-3 py-3.5">Candidate Name &amp; Email</th>
                  <th className="w-[17%] px-3 py-3.5">City &amp; Track</th>
                  <th className="w-[18%] px-3 py-3.5">Profile &amp; CV Score</th>
                  <th className="w-[12%] px-3 py-3.5">Applications</th>
                  <th className="w-[11%] px-3 py-3.5">Status</th>
                  <th className="w-[12%] py-3.5 pr-5 pl-3 text-right">
                    Profile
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
                        isChecked ? "bg-[#FBF7F0]" : "hover:bg-[#FBF7F0]/45"
                      }`}
                    >
                      <td className="py-3.5 pr-2 pl-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRow(u.user_id)}
                          aria-label={`Select ${displayName}`}
                          className="h-4 w-4 cursor-pointer accent-[#041E42]"
                        />
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {displayName}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {u.email}
                        </p>
                        {u.phone && (
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">
                            {u.phone}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="truncate font-medium text-[#041E42]">
                          {cand?.current_city || "India"}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {cand?.experience_mode || u.roles[0] || "USER"}
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        {cand ? (
                          <div className="space-y-0.5">
                            <p className="whitespace-nowrap font-semibold text-[#041E42]">
                              Profile: {cand.completeness_score}%
                            </p>
                            <p className="whitespace-nowrap text-[11px] text-slate-600">
                              CV Score: {cand.cv_quality_score ?? "—"}
                            </p>
                          </div>
                        ) : (
                          <span className="truncate text-[11px] text-slate-400">
                            {u.roles.join(", ")}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap font-semibold text-[#041E42]">
                        {cand ? `${cand.total_applications} Applied` : "—"}
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.account_status === "ACTIVE"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {u.account_status}
                        </span>
                      </td>

                      <td className="py-3.5 pr-5 pl-3 text-right">
                        {cand?.profile_id && onOpenCandidateProfile ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCandidateProfile(cand.profile_id, "overview")
                            }
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#0A2E5C]"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>View Profile</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-slate-400">
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>{u.roles[0] || "Account"}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Adaptive Cards */}
          <div className="space-y-3 lg:hidden">
            {users.map((u) => {
              const dossier = dossierMap.get(u.user_id);
              const cand = dossier?.candidate_context;
              const displayName =
                cand?.full_name || formatDisplayNameFromEmail(u.email);
              const isChecked = selectedIds.includes(u.user_id);

              return (
                <article
                  key={u.user_id}
                  className={`rounded-2xl border p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition ${
                    isChecked
                      ? "border-[#C69749] bg-[#FBF7F0]"
                      : "border-slate-200/90 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex min-w-0 cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleRow(u.user_id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#041E42]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {u.email}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
                          <span className="inline-flex items-center gap-0.5">
                            <MapPin className="h-3 w-3 text-[#B28336]" />
                            {cand?.current_city || "India"}
                          </span>
                          {cand && (
                            <span className="inline-flex items-center gap-0.5">
                              <Briefcase className="h-3 w-3 text-[#B28336]" />
                              {cand.completeness_score}% ·{" "}
                              {cand.total_applications} Apps
                            </span>
                          )}
                        </div>
                      </div>
                    </label>

                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                        u.account_status === "ACTIVE"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                    >
                      {u.account_status}
                    </span>
                  </div>

                  {cand?.profile_id && onOpenCandidateProfile && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCandidateProfile(cand.profile_id, "overview")
                      }
                      className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2 text-xs font-medium text-white"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Open Candidate Profile</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}