"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  LayoutGrid,
  List,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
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
  initialTypeFilter?: "ALL" | "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY";
  onToast: (t: SideToastState) => void;
  onJumpToCompanyJobs: (companyId: string) => void;
}

function getVerificationBadge(status: string): string {
  switch (status) {
    case "VERIFIED":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "REJECTED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]";
  }
}

export function OrgDirectoryScreen({
  initialTypeFilter = "ALL",
  onToast,
  onJumpToCompanyJobs,
}: OrgDirectoryScreenProps) {
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [statusFilter, setStatusFilter] =
    useState<VerificationStatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY"
  >(initialTypeFilter);

  useEffect(() => {
    setTypeFilter(initialTypeFilter);
  }, [initialTypeFilter]);
  const [profileFilter, setProfileFilter] = useState<"ALL" | "ACTIVE" | "DRAFT">(
    "ALL"
  );
  const [layoutMode, setLayoutMode] = useState<"table" | "cards">("table");
  const [search, setSearch] = useState("");
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(
    null
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedCompanyId) {
      setModalVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setModalVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeInspectModal();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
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
    queryKey: [
      "admin-employers",
      statusFilter,
      typeFilter,
      profileFilter,
      search,
    ],
    queryFn: () =>
      adminGovernanceApi.listEmployers({
        verification_status:
          statusFilter === "ALL" ? undefined : statusFilter,
        account_type: typeFilter === "ALL" ? undefined : typeFilter,
        profile_status: profileFilter === "ALL" ? undefined : profileFilter,
        q: search || undefined,
        limit: 100,
      }),
  });

  const activeDetailId = selectedCompanyId || expandedRowId;
  const detailQuery = useQuery({
    queryKey: ["admin-employer-detail", activeDetailId],
    queryFn: () => adminGovernanceApi.getEmployerDetail(activeDetailId!),
    enabled: Boolean(activeDetailId),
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
        message: `${updated.name} marked as ${updated.verification_status.toLowerCase()}.`,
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
        queryKey: ["admin-employer-detail", activeDetailId],
      });
      onToast({
        type: "success",
        title: "Agency Client Updated",
        message: `${client.client_name} is now ${
          client.is_verified ? "verified" : "unverified"
        }.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Client Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const memberStatusMutation = useMutation({
    mutationFn: ({
      userId,
      account_status,
    }: {
      userId: string;
      account_status: "ACTIVE" | "SUSPENDED";
    }) =>
      adminGovernanceApi.updateUserAccountStatus(userId, {
        account_status,
        reason: `Updated from Employer Governance (${account_status})`,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({
        queryKey: ["admin-employer-detail", activeDetailId],
      });
      onToast({
        type: "success",
        title: "Member Account Updated",
        message: `${res.email} is now ${res.account_status.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Member Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const companies = listQuery.data?.items ?? [];
  const totalCount = listQuery.data?.total ?? companies.length;
  const verifiedCount = companies.filter(
    (c) => c.verification_status === "VERIFIED"
  ).length;
  const pendingCount = companies.filter(
    (c) => c.verification_status === "PENDING"
  ).length;
  const rejectedCount = companies.filter(
    (c) => c.verification_status === "REJECTED"
  ).length;
  const directCount = companies.filter(
    (c) => c.account_type === "DIRECT_EMPLOYER"
  ).length;
  const agencyCount = companies.filter(
    (c) => c.account_type === "RECRUITMENT_AGENCY"
  ).length;

  const detail = detailQuery.data;

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Total Organisations
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
            {totalCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {directCount} direct · {agencyCount} agencies
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Verified &amp; Approved
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums sm:text-3xl">
            {verifiedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Authorized to publish jobs
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Pending Verification
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] tabular-nums sm:text-3xl">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Awaiting review</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">Rejected</p>
          <p className="mt-1.5 text-2xl font-semibold text-red-700 tabular-nums sm:text-3xl">
            {rejectedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Requires resubmission</p>
        </div>
      </section>

      {/* Aligned Filter, View Switcher & Export Bar */}
<div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs xl:flex-row xl:items-center xl:justify-between">
  {/* Left: Search + 3 Filters on a clean aligned row */}
  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:flex xl:flex-1 xl:flex-wrap xl:items-center">
    <div className="relative sm:col-span-2 lg:col-span-1 xl:w-64">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search organisation or work email..."
        className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
      />
    </div>

    <select
      value={statusFilter}
      onChange={(e) =>
        setStatusFilter(e.target.value as VerificationStatusFilter)
      }
      className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
    >
      <option value="ALL">All Verification States</option>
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
      className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
    >
      <option value="ALL">All Account Types</option>
      <option value="DIRECT_EMPLOYER">Direct Employers</option>
      <option value="RECRUITMENT_AGENCY">Recruitment Agencies</option>
    </select>

    <select
      value={profileFilter}
      onChange={(e) =>
        setProfileFilter(e.target.value as "ALL" | "ACTIVE" | "DRAFT")
      }
      className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
    >
      <option value="ALL">All Profile States</option>
      <option value="ACTIVE">Active Profile</option>
      <option value="DRAFT">Draft Profile</option>
    </select>
  </div>

  {/* Right: View Switcher + Export Buttons aligned on one horizontal line */}
  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end xl:shrink-0">
    <div className="hidden h-10 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] p-1 lg:inline-flex">
      <button
        type="button"
        onClick={() => setLayoutMode("table")}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-all duration-150 ${
          layoutMode === "table"
            ? "bg-[#041E42] text-white shadow-2xs"
            : "text-slate-600 hover:text-[#041E42]"
        }`}
      >
        <List className="h-3.5 w-3.5" />
        <span>Tabular</span>
      </button>
      <button
        type="button"
        onClick={() => setLayoutMode("cards")}
        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-all duration-150 ${
          layoutMode === "cards"
            ? "bg-[#041E42] text-white shadow-2xs"
            : "text-slate-600 hover:text-[#041E42]"
        }`}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        <span>Cards</span>
      </button>
    </div>

    <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:flex-initial sm:items-center">
      <button
        type="button"
        disabled={companies.length === 0}
        onClick={() => exportCompaniesToStyledExcel(companies)}
        className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 text-xs font-semibold whitespace-nowrap text-[#9A6F26] transition-all duration-150 hover:bg-[#C69749] hover:text-[#041E42] active:scale-[0.98] disabled:opacity-50"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
        <span>Excel (.xls)</span>
      </button>

      <button
        type="button"
        disabled={companies.length === 0}
        onClick={() => exportCompaniesToPdfReport(companies)}
        className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98] disabled:opacity-50"
      >
        <FileText className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
        <span>Export PDF</span>
      </button>
    </div>
  </div>
</div>

      {/* Directory Content */}
      {listQuery.isLoading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-[#B28336]" />
          <p className="mt-3 text-base font-semibold text-[#041E42]">
            No organisations match the active filters
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try resetting your verification status or search filters.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Tabular Directory */}
          {layoutMode === "table" && (
            <div className="hidden overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
              <table className="w-full min-w-[1060px] table-fixed border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="w-[23%] py-3.5 pr-3 pl-5">Organisation</th>
                    <th className="w-[16%] px-3 py-3.5">Type &amp; Profile</th>
                    <th className="w-[20%] px-3 py-3.5">Representative</th>
                    <th className="w-[16%] px-3 py-3.5">
                      Location &amp; Industries
                    </th>
                    <th className="w-[11%] px-3 py-3.5">Verification</th>
                    <th className="w-[14%] py-3.5 pr-5 pl-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {companies.map((c) => {
                    const isExpanded = expandedRowId === c.id;
                    return (
                      <React.Fragment key={c.id}>
                        <tr
                          onClick={() =>
                            setExpandedRowId((prev) =>
                              prev === c.id ? null : c.id
                            )
                          }
                          className={`cursor-pointer align-middle transition-colors duration-150 ${
                            isExpanded
                              ? "bg-[#FBF7F0]/75"
                              : "hover:bg-[#FBF7F0]/45"
                          }`}
                        >
                          <td className="py-3.5 pr-3 pl-5">
                            <p className="truncate text-sm font-semibold text-[#041E42]">
                              {c.name}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {c.work_email || "No work email"}
                            </p>
                          </td>

                          <td className="px-3 py-3.5">
                            <span className="inline-block rounded-md border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[11px] font-medium text-[#041E42]">
                              {c.account_type === "RECRUITMENT_AGENCY"
                                ? "Recruitment Agency"
                                : "Direct Employer"}
                            </span>
                            <p className="mt-1 text-[11px] text-slate-500">
                              Profile:{" "}
                              <strong className="text-[#041E42]">
                                {c.profile_status}
                              </strong>{" "}
                              {c.is_authorized ? "· Authorized" : ""}
                            </p>
                          </td>

                          <td className="px-3 py-3.5">
                            <p className="truncate font-medium text-[#041E42]">
                              {c.representative_name || "—"}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {c.work_email_verified
                                ? "Work email verified"
                                : "Email unverified"}
                            </p>
                          </td>

                          <td className="px-3 py-3.5">
                            <p className="font-medium text-[#041E42]">
                              {c.city || "India"}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500">
                              {(c.industries || []).join(", ") || "—"}
                            </p>
                          </td>

                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getVerificationBadge(
                                c.verification_status
                              )}`}
                            >
                              {c.verification_status}
                            </span>
                          </td>

                          <td
                            onClick={(e) => e.stopPropagation()}
                            className="py-3.5 pr-5 pl-3 text-right"
                          >
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onJumpToCompanyJobs(c.id)}
                                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]"
                              >
                                Jobs
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedCompanyId(c.id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#041E42] px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                                <span>Verify</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRowId((prev) =>
                                    prev === c.id ? null : c.id
                                  )
                                }
                                aria-label="Expand organisation details"
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-[#F6F7F9] text-[#041E42] hover:border-[#C69749]"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Inline Expandable Employer Profile Strip */}
                        {isExpanded && (
                          <tr className="bg-[#F6F7F9]/75">
                            <td colSpan={6} className="px-6 py-4">
                              {detailQuery.isLoading ||
                              !detail ||
                              detail.id !== c.id ? (
                                <div className="flex items-center gap-2 py-3 text-xs text-slate-500">
                                  <Loader2 className="h-4 w-4 animate-spin text-[#B28336]" />
                                  <span>
                                    Loading organisation members, contacts &amp;
                                    clients...
                                  </span>
                                </div>
                              ) : (
                                <div className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 lg:grid-cols-3">
                                  <div className="space-y-1.5 text-xs">
                                    <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                      Representative &amp; Contacts
                                    </p>
                                    <p className="font-semibold text-[#041E42]">
                                      {detail.representative_name || "—"}{" "}
                                      {detail.representative_job_title
                                        ? `(${detail.representative_job_title})`
                                        : ""}
                                    </p>
                                    <p className="text-slate-600">
                                      Email: {detail.work_email || "—"}
                                    </p>
                                    <p className="text-slate-600">
                                      Mobile: {detail.mobile_number || "—"}
                                      {detail.alternate_contact_number
                                        ? ` · Alt: ${detail.alternate_contact_number}`
                                        : ""}
                                    </p>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                      {detail.website && (
                                        <a
                                          href={detail.website}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A6F26] hover:text-[#041E42]"
                                        >
                                          <Globe className="h-3 w-3" />
                                          <span>Website</span>
                                        </a>
                                      )}
                                      {detail.linkedin_url && (
                                        <a
                                          href={detail.linkedin_url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A6F26] hover:text-[#041E42]"
                                        >
                                          <ExternalLink className="h-3 w-3" />
                                          <span>LinkedIn</span>
                                        </a>
                                      )}
                                    </div>
                                  </div>

                                  <div className="space-y-1.5 text-xs">
                                    <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                      Hiring Scope &amp; Profile
                                    </p>
                                    <p className="text-slate-600">
                                      <strong className="text-[#041E42]">
                                        Size:
                                      </strong>{" "}
                                      {detail.company_size ||
                                        detail.recruiter_team_size ||
                                        "Not specified"}
                                      {detail.planned_hires != null
                                        ? ` · Planned Hires: ${detail.planned_hires}`
                                        : ""}
                                    </p>
                                    <p className="text-slate-600">
                                      <strong className="text-[#041E42]">
                                        Locations:
                                      </strong>{" "}
                                      {detail.hiring_locations.join(", ") ||
                                        detail.city ||
                                        "India"}
                                    </p>
                                    <p className="text-slate-600">
                                      <strong className="text-[#041E42]">
                                        Usual Roles:
                                      </strong>{" "}
                                      {detail.usual_roles.join(", ") || "—"}
                                    </p>
                                    {detail.recruitment_services.length > 0 && (
                                      <p className="text-slate-600">
                                        <strong className="text-[#041E42]">
                                          Services:
                                        </strong>{" "}
                                        {detail.recruitment_services.join(", ")}
                                      </p>
                                    )}
                                  </div>

                                  <div className="space-y-1.5 text-xs">
                                    <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                      Workspace Members ({detail.members.length}
                                      ) &amp; Clients (
                                      {detail.agency_clients.length})
                                    </p>
                                    <div className="space-y-1">
                                      {detail.members.map((m) => (
                                        <p
                                          key={m.membership_id}
                                          className="truncate text-slate-700"
                                        >
                                          <strong className="text-[#041E42]">
                                            {m.email}
                                          </strong>{" "}
                                          ({m.roles.join(", ") || "Member"})
                                        </p>
                                      ))}
                                    </div>
                                    <div className="pt-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSelectedCompanyId(c.id)
                                        }
                                        className="cursor-pointer rounded-lg bg-[#041E42] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#0A2E5C]"
                                      >
                                        Open Full Verification Modal
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Adaptive Card Grid (Shown on Mobile/Tablet & when Card mode selected on Desktop) */}
          <div
            className={`grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 ${
              layoutMode === "table" ? "lg:hidden" : ""
            }`}
          >
            {companies.map((c) => (
              <article
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:border-[#C69749] sm:p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                        {c.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {c.account_type === "RECRUITMENT_AGENCY"
                          ? "Recruitment Agency"
                          : "Direct Employer"}{" "}
                        · {c.city || "India"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getVerificationBadge(
                        c.verification_status
                      )}`}
                    >
                      {c.verification_status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 rounded-xl bg-[#F6F7F9]/80 p-3 text-xs text-slate-600">
                    <p className="truncate">
                      <strong className="text-[#041E42]">Rep:</strong>{" "}
                      {c.representative_name || "—"}
                    </p>
                    <p className="truncate">
                      <strong className="text-[#041E42]">Email:</strong>{" "}
                      {c.work_email || "—"}
                    </p>
                    <p className="truncate">
                      <strong className="text-[#041E42]">Industries:</strong>{" "}
                      {(c.industries || []).join(", ") || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCompanyId(c.id)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Inspect &amp; Verify</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToCompanyJobs(c.id)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
                  >
                    <Briefcase className="h-3.5 w-3.5" />
                    <span>View Jobs</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Portal-Mounted Unmasked Organisation Verification & Governance Modal */}
      {mounted &&
        selectedCompanyId &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="org-verify-modal-title"
            onClick={closeInspectModal}
            className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
              modalVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex max-h-[85dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[88dvh] sm:rounded-3xl ${
                modalVisible
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-8 scale-[0.98] opacity-0"
              }`}
            >
              {/* Mobile Sheet Pill */}
              <div className="flex shrink-0 justify-center bg-[#F6F7F9]/90 pt-2.5 pb-1 sm:hidden">
                <div className="h-1.5 w-10 rounded-full bg-slate-300" />
              </div>

              {/* Modal Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        id="org-verify-modal-title"
                        className="truncate text-base font-semibold text-[#041E42] sm:text-lg"
                      >
                        {detail?.name || "Loading Organisation..."}
                      </h3>
                      {detail && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getVerificationBadge(
                            detail.verification_status
                          )}`}
                        >
                          {detail.verification_status}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Unmasked Organisation Profile, Team &amp; Client
                      Verification
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeInspectModal}
                  aria-label="Close organisation modal"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all hover:bg-slate-100 hover:text-[#041E42] active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] sm:p-6">
                {detailQuery.isLoading || !detail ? (
                  <div className="space-y-3">
                    <div className="h-24 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                    <div className="h-28 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                    <div className="h-24 animate-pulse rounded-2xl bg-[#F6F7F9]" />
                  </div>
                ) : (
                  <>
                    {/* Representative & Contact Grid */}
                    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/80 p-4 sm:grid-cols-3">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">
                          Representative
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#041E42]">
                          {detail.representative_name || "—"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {detail.representative_job_title || "Hiring Contact"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-medium text-slate-500">
                          Unmasked Work Contacts
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#041E42]">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                          <span className="truncate">
                            {detail.work_email || "—"}
                          </span>
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600">
                          <Phone className="h-3 w-3 shrink-0 text-[#B28336]" />
                          <span>
                            {detail.mobile_number || "No mobile"}
                            {detail.alternate_contact_number
                              ? ` · ${detail.alternate_contact_number}`
                              : ""}
                          </span>
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-medium text-slate-500">
                          Headquarters &amp; Scale
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#041E42]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                          <span>{detail.city || "India"}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {detail.account_type === "RECRUITMENT_AGENCY"
                            ? `Recruiter Team: ${detail.recruiter_team_size || "—"}`
                            : `Company Size: ${detail.company_size || "—"}`}
                        </p>
                      </div>
                    </div>

                    {/* About, Hiring Locations, Industries & Links */}
                    <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-xs">
                      {detail.about && (
                        <div>
                          <p className="font-semibold text-[#041E42]">
                            About Organisation
                          </p>
                          <p className="mt-1 leading-relaxed text-slate-600">
                            {detail.about}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <p className="font-semibold text-[#041E42]">
                            Industries &amp; Services
                          </p>
                          <p className="mt-1 text-slate-600">
                            {[
                              ...(detail.industries || []),
                              ...(detail.recruitment_services || []),
                            ].join(" · ") || "Not specified"}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#041E42]">
                            Hiring Locations &amp; Usual Roles
                          </p>
                          <p className="mt-1 text-slate-600">
                            {[
                              ...(detail.hiring_locations || []),
                              ...(detail.usual_roles || []),
                            ].join(" · ") || "Not specified"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <div className="flex flex-wrap items-center gap-3">
                          {detail.website && (
                            <a
                              href={detail.website}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#9A6F26] hover:text-[#041E42]"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              <span>Website</span>
                            </a>
                          )}
                          {detail.linkedin_url && (
                            <a
                              href={detail.linkedin_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#9A6F26] hover:text-[#041E42]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>LinkedIn</span>
                            </a>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const targetId = detail.id;
                            closeInspectModal();
                            onJumpToCompanyJobs(targetId);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C69749] bg-[#FBF7F0] px-3 py-1.5 text-xs font-medium text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
                        >
                          <Briefcase className="h-3.5 w-3.5" />
                          <span>Inspect Posted Jobs</span>
                        </button>
                      </div>
                    </div>

                    {/* Registered Agency Clients (Recruitment Agencies) */}
                    {detail.account_type === "RECRUITMENT_AGENCY" && (
                      <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-4">
                        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                          <Users className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>
                            Registered Agency Clients (
                            {detail.agency_clients.length})
                          </span>
                        </p>

                        {detail.agency_clients.length === 0 ? (
                          <p className="rounded-xl bg-[#F6F7F9] p-3 text-xs text-slate-500">
                            No client companies registered yet.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                            {detail.agency_clients.map((cl) => (
                              <div
                                key={cl.id}
                                className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                              >
                                <div>
                                  <p className="font-semibold text-[#041E42]">
                                    {cl.client_name}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {cl.industry || "General"} ·{" "}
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
                                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors ${
                                    cl.is_verified
                                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                      : "bg-[#041E42] text-white hover:bg-[#0A2E5C]"
                                  }`}
                                >
                                  {cl.is_verified
                                    ? "Verified Client"
                                    : "Verify Client"}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Workspace Members & Account Controls */}
                    <div className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        <UserCheck className="h-3.5 w-3.5 text-[#B28336]" />
                        <span>Workspace Team Members ({detail.members.length})</span>
                      </p>
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                        {detail.members.map((m) => (
                          <div
                            key={m.membership_id}
                            className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#041E42]">
                                {m.email}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {m.roles.join(", ") || "Member"}
                                {m.job_title ? ` · ${m.job_title}` : ""} ·{" "}
                                {m.account_status}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={memberStatusMutation.isPending}
                              onClick={() =>
                                memberStatusMutation.mutate({
                                  userId: m.user_id,
                                  account_status:
                                    m.account_status === "ACTIVE"
                                      ? "SUSPENDED"
                                      : "ACTIVE",
                                })
                              }
                              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                m.account_status === "ACTIVE"
                                  ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              }`}
                            >
                              {m.account_status === "ACTIVE"
                                ? "Suspend User"
                                : "Reactivate User"}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {detail.rejection_reason && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                        <p className="font-semibold">Previous Rejection Note</p>
                        <p className="mt-0.5">{detail.rejection_reason}</p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Verification Decision Footer */}
              {detail && (
                <div className="shrink-0 space-y-3 border-t border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-6 sm:py-4">
                  {detail.profile_status !== "ACTIVE" && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-2 text-xs text-[#9A6F26]">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <span>
                        This organisation&apos;s hiring profile is still in{" "}
                        <strong>DRAFT</strong> status. They must complete and
                        submit it before verification can be approved.
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Rejection reason (required if rejecting)..."
                      className="min-h-10 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                    />

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={
                          verifyCompanyMutation.isPending ||
                          detail.profile_status !== "ACTIVE"
                        }
                        onClick={() =>
                          verifyCompanyMutation.mutate({
                            companyId: detail.id,
                            status: "VERIFIED",
                          })
                        }
                        className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50 sm:flex-initial"
                      >
                        {verifyCompanyMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        <span>Approve &amp; Verify</span>
                      </button>

                      <button
                        type="button"
                        disabled={
                          verifyCompanyMutation.isPending ||
                          rejectReason.trim().length < 3
                        }
                        onClick={() =>
                          verifyCompanyMutation.mutate({
                            companyId: detail.id,
                            status: "REJECTED",
                            rejection_reason: rejectReason.trim(),
                          })
                        }
                        className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-medium text-white transition-all hover:bg-red-700 active:scale-[0.98] disabled:opacity-50 sm:flex-initial"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}