"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Search,
  ShieldAlert,
} from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

interface CandidatesDirectoryTabProps {
  onOpenDossier: (
    profileId: string,
    tab?: "overview" | "career" | "resume" | "governance"
  ) => void;
  onToast: (t: SideToastState) => void;
}

export function CandidatesDirectoryTab({
  onOpenDossier,
  onToast,
}: CandidatesDirectoryTabProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [profileStatus, setProfileStatus] = useState<"ALL" | "ACTIVE" | "DRAFT">(
    "ALL"
  );
  const [experienceMode, setExperienceMode] = useState<
    "ALL" | "FRESHER" | "EXPERIENCED"
  >("ALL");
  const [hasCvFilter, setHasCvFilter] = useState<"ALL" | "YES" | "NO">("ALL");

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [bulkReason, setBulkReason] = useState("");
  const [showBulkSuspend, setShowBulkSuspend] = useState(false);

  const candidatesQuery = useQuery({
    queryKey: [
      "admin-candidates",
      search,
      profileStatus,
      experienceMode,
      hasCvFilter,
    ],
    queryFn: () =>
      adminUsersGovernanceApi.listCandidates({
        q: search || undefined,
        profile_status: profileStatus === "ALL" ? undefined : profileStatus,
        experience_mode: experienceMode === "ALL" ? undefined : experienceMode,
        has_cv:
          hasCvFilter === "ALL" ? undefined : hasCvFilter === "YES",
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
      setSelectedUserIds([]);
      setBulkReason("");
      setShowBulkSuspend(false);
      queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
      onToast({
        type: "success",
        title: "Bulk Update Applied",
        message: `${res.count} candidate account(s) set to ${res.status}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Bulk Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const items = candidatesQuery.data?.items ?? [];
  const allSelected =
    items.length > 0 && items.every((c) => selectedUserIds.includes(c.user_id));

  const toggleAll = () => {
    setSelectedUserIds(allSelected ? [] : items.map((c) => c.user_id));
  };

  const toggleOne = (uid: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const exportCandidatesExcel = () => {
    const target =
      selectedUserIds.length > 0
        ? items.filter((c) => selectedUserIds.includes(c.user_id))
        : items;

    const rows = target
      .map(
        (c, i) => `
        <tr>
          <td style="padding:7px;border:1px solid #CBD5E1;">${i + 1}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;font-weight:bold;color:#041E42;">${c.full_name}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.email}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.phone || "-"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.current_city || "-"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.experience_mode} (${c.total_experience_label})</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.completeness_score}%</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.has_cv ? "Yes" : "No"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.cv_quality_score ?? "-"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.cv_match_score != null ? `${c.cv_match_score}%` : "-"}</td>
          <td style="padding:7px;border:1px solid #CBD5E1;">${c.account_status}</td>
        </tr>
      `
      )
      .join("");

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="utf-8" /></head>
        <body>
          <table style="border-collapse:collapse;width:100%;">
            <tr><td colspan="11" style="background:#041E42;color:#C69749;font-size:14pt;font-weight:bold;padding:10px;">WORKS24 CANDIDATES & RESUME DIRECTORY</td></tr>
            <tr style="background:#C69749;color:#041E42;font-weight:bold;">
              <th style="padding:8px;border:1px solid #041E42;">#</th>
              <th style="padding:8px;border:1px solid #041E42;">Candidate Name</th>
              <th style="padding:8px;border:1px solid #041E42;">Email</th>
              <th style="padding:8px;border:1px solid #041E42;">Phone</th>
              <th style="padding:8px;border:1px solid #041E42;">City</th>
              <th style="padding:8px;border:1px solid #041E42;">Experience</th>
              <th style="padding:8px;border:1px solid #041E42;">Profile %</th>
              <th style="padding:8px;border:1px solid #041E42;">Resume</th>
              <th style="padding:8px;border:1px solid #041E42;">CV Quality</th>
              <th style="padding:8px;border:1px solid #041E42;">Match %</th>
              <th style="padding:8px;border:1px solid #041E42;">Account</th>
            </tr>
            ${rows}
          </table>
        </body>
      </html>
    `;
    const blob = new Blob(["\ufeff", html], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `works24-candidates-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      {/* Filter & Export Bar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-white/80 bg-white/95 p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between lg:p-4">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, headline, or skill..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-[#041E42] sm:text-sm"
            />
          </div>

          <select
            value={profileStatus}
            onChange={(e) =>
              setProfileStatus(e.target.value as "ALL" | "ACTIVE" | "DRAFT")
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="ALL">All Profiles</option>
            <option value="ACTIVE">Active Profiles</option>
            <option value="DRAFT">Draft Profiles</option>
          </select>

          <select
            value={experienceMode}
            onChange={(e) =>
              setExperienceMode(
                e.target.value as "ALL" | "FRESHER" | "EXPERIENCED"
              )
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="ALL">Fresher &amp; Experienced</option>
            <option value="FRESHER">Freshers</option>
            <option value="EXPERIENCED">Experienced</option>
          </select>

          <select
            value={hasCvFilter}
            onChange={(e) =>
              setHasCvFilter(e.target.value as "ALL" | "YES" | "NO")
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="ALL">Resume: All</option>
            <option value="YES">Has Resume</option>
            <option value="NO">No Resume</option>
          </select>
        </div>

        <button
          type="button"
          disabled={items.length === 0}
          onClick={exportCandidatesExcel}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>
            Export{" "}
            {selectedUserIds.length > 0
              ? `Selected (${selectedUserIds.length})`
              : "Excel"}
          </span>
        </button>
      </div>

      {/* Smooth Bulk Action Toolbar */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          selectedUserIds.length > 0
            ? "max-h-48 opacity-100"
            : "pointer-events-none max-h-0 opacity-0"
        }`}
      >
        <div className="space-y-3 rounded-2xl border border-[#C69749] bg-[#041E42] p-4 text-white shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-[#C69749] px-3 py-1 text-xs font-extrabold text-[#041E42]">
                {selectedUserIds.length} Selected
              </span>
              <span className="text-xs font-bold text-slate-200">
                Bulk Candidate Governance
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkStatusMutation.isPending}
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedUserIds,
                    account_status: "ACTIVE",
                    reason: "Bulk activated via Admin Candidates Directory",
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white"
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
                onClick={() => setShowBulkSuspend((s) => !s)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Bulk Suspend</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedUserIds([])}
                className="cursor-pointer rounded-xl bg-slate-800 px-3 py-2 text-xs font-extrabold text-white"
              >
                Clear
              </button>
            </div>
          </div>

          {showBulkSuspend && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                placeholder="Reason for suspension (min 8 characters)..."
                className="flex-1 rounded-xl bg-white px-3.5 py-2 text-xs text-[#041E42]"
              />
              <button
                type="button"
                disabled={
                  bulkStatusMutation.isPending || bulkReason.trim().length < 8
                }
                onClick={() =>
                  bulkStatusMutation.mutate({
                    userIds: selectedUserIds,
                    account_status: "SUSPENDED",
                    reason: bulkReason.trim(),
                  })
                }
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Confirm Suspend</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Directory List */}
      {candidatesQuery.isLoading ? (
        <div className="space-y-2.5 rounded-2xl bg-white p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm font-extrabold text-[#041E42]">
          No candidates match the active filters.
        </div>
      ) : (
        <>
          {/* Desktop Tabular View */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                  <th className="w-11 px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      aria-label="Select all candidates"
                      className="h-4 w-4 cursor-pointer accent-[#C69749]"
                    />
                  </th>
                  <th className="px-4 py-3.5 font-extrabold">Candidate</th>
                  <th className="px-4 py-3.5 font-extrabold">
                    Experience &amp; City
                  </th>
                  <th className="px-4 py-3.5 font-extrabold">
                    Profile &amp; CV Scores
                  </th>
                  <th className="px-4 py-3.5 font-extrabold">Status</th>
                  <th className="px-5 py-3.5 text-right font-extrabold">
                    Resume &amp; 360°
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((c) => {
                  const checked = selectedUserIds.includes(c.user_id);
                  return (
                    <tr
                      key={c.profile_id}
                      className={`align-middle transition-colors ${
                        checked ? "bg-[#FBF7F0]" : "hover:bg-[#F6F7F9]"
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOne(c.user_id)}
                          className="h-4 w-4 cursor-pointer accent-[#041E42]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-extrabold text-[#041E42]">
                          {c.full_name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {c.email} {c.phone ? `• ${c.phone}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-800">
                          {c.experience_mode} • {c.total_experience_label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {c.current_city || "India"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-lg bg-[#041E42]/8 px-2 py-0.5 text-[11px] font-extrabold text-[#041E42]">
                            Profile: {c.completeness_score}%
                          </span>
                          {c.has_cv ? (
                            <span className="rounded-lg bg-emerald-600/10 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
                              CV: {c.cv_quality_score ?? "—"} / Match:{" "}
                              {c.cv_match_score ?? "—"}%
                            </span>
                          ) : (
                            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                              No CV
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            c.account_status === "ACTIVE"
                              ? "bg-emerald-600 text-white"
                              : "bg-red-600 text-white"
                          }`}
                        >
                          {c.account_status}
                        </span>
                        <p className="mt-1 text-[10px] font-bold text-slate-500">
                          Profile: {c.profile_status}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenDossier(c.profile_id, "resume")
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#C69749] px-3 py-1.5 text-[11px] font-extrabold text-[#041E42]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Resume</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onOpenDossier(c.profile_id, "overview")
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 text-[11px] font-extrabold text-white"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>360°</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Adaptive Cards */}
          <div className="space-y-3 lg:hidden">
            {items.map((c) => {
              const checked = selectedUserIds.includes(c.user_id);
              return (
                <div
                  key={c.profile_id}
                  className={`rounded-2xl border p-4 shadow-2xs transition ${
                    checked
                      ? "border-[#C69749] bg-[#FBF7F0]"
                      : "border-white/80 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex min-w-0 cursor-pointer items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(c.user_id)}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#041E42]"
                      />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-extrabold text-[#041E42]">
                          {c.full_name}
                        </h3>
                        <p className="truncate text-xs text-slate-500">
                          {c.email}
                        </p>
                        <p className="mt-1 text-[11px] font-bold text-slate-600">
                          {c.current_city || "India"} •{" "}
                          {c.total_experience_label} • {c.completeness_score}%
                          Profile
                        </p>
                      </div>
                    </label>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        c.account_status === "ACTIVE"
                          ? "bg-emerald-600 text-white"
                          : "bg-red-600 text-white"
                      }`}
                    >
                      {c.account_status}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDossier(c.profile_id, "resume")}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] py-2 text-xs font-extrabold text-[#041E42]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Resume &amp; CV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenDossier(c.profile_id, "overview")}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2 text-xs font-extrabold text-white"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Full 360°</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}