"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import {
  exportCompaniesToPdfReport,
  exportCompaniesToStyledExcel,
} from "@/lib/utils/admin-export";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type { VerificationStatusFilter } from "@/types/admin-governance";

interface OrgDirectoryScreenProps {
  onToast: (t: SideToastState) => void;
  onJumpToCompanyJobs: (companyId: string) => void;
}

export function OrgDirectoryScreen({
  onToast,
  onJumpToCompanyJobs,
}: OrgDirectoryScreenProps) {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] =
    useState<VerificationStatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY"
  >("ALL");
  const [search, setSearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(
    null
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (!selectedCompanyId) {
      setModalVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setModalVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeInspectModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompanyId]);

  const closeInspectModal = () => {
    setModalVisible(false);
    setTimeout(() => {
      setSelectedCompanyId(null);
      setRejectReason("");
    }, 220);
  };

  const listQuery = useQuery({
    queryKey: ["admin-employers", statusFilter, typeFilter, search],
    queryFn: () =>
      adminGovernanceApi.listEmployers({
        verification_status:
          statusFilter === "ALL" ? undefined : statusFilter,
        account_type: typeFilter === "ALL" ? undefined : typeFilter,
        q: search || undefined,
        limit: 100,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ["admin-employer-detail", selectedCompanyId],
    queryFn: () => adminGovernanceApi.getEmployerDetail(selectedCompanyId!),
    enabled: Boolean(selectedCompanyId),
  });

  const verifyCompanyMutation = useMutation({
    mutationFn: (payload: {
      companyId: string;
      status: "VERIFIED" | "REJECTED" | "PENDING";
      rejection_reason?: string | null;
    }) =>
      adminGovernanceApi.verifyEmployer(payload.companyId, {
        status: payload.status,
        rejection_reason: payload.rejection_reason,
      }),
    onSuccess: (updated) => {
      setRejectReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-employers"] });
      queryClient.invalidateQueries({ queryKey: ["admin-pending-orgs-badge"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-employer-detail", updated.id],
      });
      onToast({
        type: "success",
        title: "Verification Updated",
        message: `${updated.name} marked as ${updated.verification_status}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Verification Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const verifyClientMutation = useMutation({
    mutationFn: ({
      clientId,
      isVerified,
    }: {
      clientId: string;
      isVerified: boolean;
    }) => adminGovernanceApi.verifyAgencyClient(clientId, isVerified),
    onSuccess: (client) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-employer-detail", selectedCompanyId],
      });
      onToast({
        type: "success",
        title: "Agency Client Updated",
        message: `${client.client_name} is now ${client.is_verified ? "Verified" : "Unverified"}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Client Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const companies = listQuery.data?.items ?? [];

  return (
    <div className="space-y-5">
      {/* Filter & Export Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/80 bg-white/95 p-4 shadow-2xs backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search organisation or work email..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as VerificationStatusFilter)
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Verification</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(
                e.target.value as
                  | "ALL"
                  | "DIRECT_EMPLOYER"
                  | "RECRUITMENT_AGENCY"
              )
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#041E42]"
          >
            <option value="ALL">All Account Types</option>
            <option value="DIRECT_EMPLOYER">Direct Employers</option>
            <option value="RECRUITMENT_AGENCY">Recruitment Agencies</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            disabled={companies.length === 0}
            onClick={() => exportCompaniesToStyledExcel(companies)}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Excel (.xls)</span>
          </button>

          <button
            type="button"
            disabled={companies.length === 0}
            onClick={() => exportCompaniesToPdfReport(companies)}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5 text-[#C69749]" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {listQuery.isLoading ? (
        <div className="space-y-3 rounded-2xl border border-white/80 bg-white p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <div className="rounded-2xl border border-white/80 bg-white p-10 text-center">
          <p className="text-sm font-extrabold text-[#041E42]">
            No organisations match the active filters.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop High-Density CRM Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#041E42] text-white">
                  <th className="w-[24%] px-5 py-3.5 font-extrabold">
                    Organisation
                  </th>
                  <th className="w-[16%] px-4 py-3.5 font-extrabold">
                    Type &amp; Profile
                  </th>
                  <th className="w-[18%] px-4 py-3.5 font-extrabold">
                    Representative
                  </th>
                  <th className="w-[16%] px-4 py-3.5 font-extrabold">
                    Location &amp; Industry
                  </th>
                  <th className="w-[12%] px-4 py-3.5 font-extrabold">
                    Verification
                  </th>
                  <th className="w-[14%] px-5 py-3.5 text-right font-extrabold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr
                    key={c.id}
                    className="align-middle transition-colors duration-150 hover:bg-[#F6F7F9]"
                  >
                    <td className="px-5 py-3.5 align-middle">
                      <p className="font-extrabold text-[#041E42]">{c.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {c.work_email || "No work email"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <span className="inline-block rounded-lg bg-[#041E42]/8 px-2.5 py-1 text-[11px] font-extrabold text-[#041E42]">
                        {c.account_type === "RECRUITMENT_AGENCY"
                          ? "Agency"
                          : "Direct Employer"}
                      </span>
                      <p className="mt-1 text-[11px] font-bold text-slate-500">
                        Profile: {c.profile_status}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <p className="font-bold text-slate-800">
                        {c.representative_name || "—"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {c.work_email_verified ? "Email Verified" : "Unverified"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <p className="font-bold text-slate-700">{c.city || "—"}</p>
                      <p className="mt-0.5 max-w-44 truncate text-[11px] text-slate-500">
                        {(c.industries || []).join(", ") || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-middle">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold ${
                          c.verification_status === "VERIFIED"
                            ? "bg-emerald-600 text-white"
                            : c.verification_status === "REJECTED"
                              ? "bg-red-600 text-white"
                              : "bg-[#C69749] text-[#041E42]"
                        }`}
                      >
                        {c.verification_status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right align-middle">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onJumpToCompanyJobs(c.id)}
                          className="cursor-pointer rounded-xl bg-slate-800 px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-slate-900"
                        >
                          Jobs
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedCompanyId(c.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3 py-1.5 text-[11px] font-extrabold text-white transition hover:bg-[#0A2E5C]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Inspect</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile App Cards */}
          <div className="space-y-3 lg:hidden">
            {companies.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/80 bg-white p-4 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#041E42]">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {c.account_type.replaceAll("_", " ")} • {c.city || "India"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      c.verification_status === "VERIFIED"
                        ? "bg-emerald-600 text-white"
                        : c.verification_status === "REJECTED"
                          ? "bg-red-600 text-white"
                          : "bg-[#C69749] text-[#041E42]"
                    }`}
                  >
                    {c.verification_status}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCompanyId(c.id)}
                    className="flex-1 cursor-pointer rounded-xl bg-[#041E42] py-2 text-xs font-extrabold text-white"
                  >
                    Inspect &amp; Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToCompanyJobs(c.id)}
                    className="cursor-pointer rounded-xl bg-[#C69749] px-4 py-2 text-xs font-extrabold text-[#041E42]"
                  >
                    Jobs
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Smooth Non-Clipping Inspection Modal */}
      {selectedCompanyId && (
        <div
          onClick={closeInspectModal}
          className={`fixed inset-0 z-[60] flex items-end justify-center bg-[#041E42]/65 pt-14 backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-6 ${
            modalVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[calc(100dvh-4rem)] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white shadow-2xl transition-all duration-250 ease-[cubic-bezier(0.25,0.8,0.25,1)] sm:max-h-[86dvh] sm:rounded-3xl ${
              modalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-6 scale-95 opacity-0"
            }`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#041E42]">
                    {detailQuery.data?.name || "Loading Organisation..."}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Unmasked Governance Dossier
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeInspectModal}
                className="cursor-pointer rounded-xl bg-slate-900 p-2 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {detailQuery.isLoading || !detailQuery.data ? (
                <div className="space-y-3">
                  <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                  <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 rounded-2xl bg-[#F6F7F9] p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Representative
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-[#041E42]">
                        {detailQuery.data.representative_name || "—"} (
                        {detailQuery.data.representative_job_title || "Staff"})
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Work Email &amp; Phone
                      </p>
                      <p className="mt-1 text-xs font-extrabold text-[#041E42]">
                        {detailQuery.data.work_email || "—"}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {detailQuery.data.mobile_number || "No mobile"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        City &amp; Size
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                        <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                        {detailQuery.data.city || "—"} •{" "}
                        {detailQuery.data.company_size ||
                          detailQuery.data.recruiter_team_size ||
                          "—"}
                      </p>
                    </div>
                  </div>

                  {detailQuery.data.account_type === "RECRUITMENT_AGENCY" && (
                    <div className="space-y-2.5">
                      <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#041E42]">
                        <Users className="h-4 w-4 text-[#C69749]" />
                        <span>
                          Registered Client Companies (
                          {detailQuery.data.agency_clients.length})
                        </span>
                      </p>
                      {detailQuery.data.agency_clients.length === 0 ? (
                        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                          No client companies registered yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
                          {detailQuery.data.agency_clients.map((cl) => (
                            <div
                              key={cl.id}
                              className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                            >
                              <div>
                                <p className="font-extrabold text-[#041E42]">
                                  {cl.client_name}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {cl.industry || "General"} •{" "}
                                  {cl.city || "India"}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={verifyClientMutation.isPending}
                                onClick={() =>
                                  verifyClientMutation.mutate({
                                    clientId: cl.id,
                                    isVerified: !cl.is_verified,
                                  })
                                }
                                className={`cursor-pointer rounded-xl px-3 py-1.5 text-[11px] font-extrabold text-white ${
                                  cl.is_verified
                                    ? "bg-emerald-600 hover:bg-emerald-700"
                                    : "bg-[#041E42] hover:bg-[#0A2E5C]"
                                }`}
                              >
                                {cl.is_verified
                                  ? "Client Verified"
                                  : "Verify Client"}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {detailQuery.data && (
              <div className="shrink-0 space-y-3 border-t border-slate-200/80 bg-[#F8FAFC] px-5 py-4 sm:px-6">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#041E42]">
                  <ShieldCheck className="h-4 w-4 text-[#C69749]" />
                  <span>Organisation Verification Decision</span>
                </p>

                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Rejection reason (required if rejecting)..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42]"
                />

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    disabled={verifyCompanyMutation.isPending}
                    onClick={() =>
                      verifyCompanyMutation.mutate({
                        companyId: detailQuery.data!.id,
                        status: "VERIFIED",
                      })
                    }
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {verifyCompanyMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>Approve &amp; Verify Organisation</span>
                  </button>

                  <button
                    type="button"
                    disabled={
                      verifyCompanyMutation.isPending ||
                      rejectReason.trim().length < 3
                    }
                    onClick={() =>
                      verifyCompanyMutation.mutate({
                        companyId: detailQuery.data!.id,
                        status: "REJECTED",
                        rejection_reason: rejectReason.trim(),
                      })
                    }
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject Organisation</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}