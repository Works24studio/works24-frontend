"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Lock,
  ShieldCheck,
  Table2,
  X,
} from "lucide-react";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import {
  reportsApi,
  type PlatformReportType,
  type ReportDatePreset,
  type ReportExportFormat,
  type ReportOptionItem,
  type ReportPreviewResponse,
} from "@/lib/api/reports";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { employerApi } from "@/lib/api/employer";
import { extractApiErrorMessage } from "@/lib/api/client";
import { useAuthStore } from "@/store/auth-store";

const DATE_PRESETS: Array<{ value: ReportDatePreset; label: string }> = [
  { value: "ALL", label: "All Time" },
  { value: "TODAY", label: "Today" },
  { value: "LAST_7_DAYS", label: "Last 7 Days" },
  { value: "LAST_30_DAYS", label: "Last 30 Days" },
  { value: "THIS_MONTH", label: "This Month" },
  { value: "CUSTOM", label: "Custom Range" },
];

export function ReportGeneratorWorkspace({
  audience,
}: {
  audience: "EMPLOYER" | "CANDIDATE";
}) {
  const activeCompanyId = useAuthStore((s) => s.activeCompanyId);
  const [priorityTab, setPriorityTab] = useState<"ALL" | "Essential" | "Advanced">("ALL");

  // Shared Filter State
  const [datePreset, setDatePreset] = useState<ReportDatePreset>("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [jobId, setJobId] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [jobStatus, setJobStatus] = useState("ALL");
  const [recruiterId, setRecruiterId] = useState("");

  // Action & Preview State
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<ReportPreviewResponse | null>(null);
  const [previewReportType, setPreviewReportType] = useState<PlatformReportType | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const optionsQuery = useQuery({
    queryKey: ["platform-report-options"],
    queryFn: reportsApi.getOptions,
  });

  const jobsQuery = useQuery({
    queryKey: ["employer-jobs-for-reports", activeCompanyId],
    queryFn: () => employerJobsApi.listJobs("ALL", 100, 0),
    enabled: audience === "EMPLOYER",
  });

  const teamQuery = useQuery({
    queryKey: ["employer-team-for-reports", activeCompanyId],
    queryFn: employerApi.listTeam,
    enabled: audience === "EMPLOYER",
  });

  const allReports: ReportOptionItem[] =
    audience === "EMPLOYER"
      ? optionsQuery.data?.employer_reports ?? []
      : optionsQuery.data?.candidate_reports ?? [];

  const visibleReports =
    audience === "EMPLOYER" && priorityTab !== "ALL"
      ? allReports.filter((r) => (r.priority || "Essential") === priorityTab)
      : allReports;

  const buildFilterPayload = (
    reportType: PlatformReportType,
    format: ReportExportFormat = "xlsx"
  ) => ({
    report_type: reportType,
    format,
    job_id: jobId || null,
    department: department.trim() || null,
    location: location.trim() || null,
    job_status: jobStatus !== "ALL" ? jobStatus : null,
    recruiter_id: recruiterId || null,
    date_preset: datePreset,
    date_from: datePreset === "CUSTOM" && dateFrom ? dateFrom : null,
    date_to: datePreset === "CUSTOM" && dateTo ? dateTo : null,
  });

  const handlePreview = async (reportType: PlatformReportType) => {
    setBusyKey(`${reportType}:preview`);
    try {
      const data = await reportsApi.previewReport(buildFilterPayload(reportType, "xlsx"));
      setPreviewReportType(reportType);
      setPreviewData(data);
    } catch (err) {
      setToast({
        type: "error",
        title: "Preview Unavailable",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownload = async (
    reportType: PlatformReportType,
    format: ReportExportFormat
  ) => {
    setBusyKey(`${reportType}:${format}`);
    try {
      await reportsApi.downloadReport(buildFilterPayload(reportType, format));
      const label = format === "xlsx" ? "Formatted Excel (.xlsx)" : format.toUpperCase();
      setToast({
        type: "success",
        title: "Report Downloaded",
        message: `Your branded ${label} report has been downloaded.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        title: "Report Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="animate-auth-enter space-y-5">
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Reports &amp; Analytics</span>
          </span>
          <h1 className="mt-2 text-xl font-bold text-[#041E42] sm:text-2xl">
            {audience === "EMPLOYER" ? "Recruitment Reports" : "Reports & Analytics"}
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Preview live data and export colour-formatted Works24 Excel (.xlsx), PDF, or CSV reports.
          </p>
        </div>

        {audience === "EMPLOYER" && (
          <div className="inline-flex self-start rounded-xl border border-slate-200 bg-[#F6F7F9] p-1 sm:self-auto">
            {(["ALL", "Essential", "Advanced"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPriorityTab(tab)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  priorityTab === tab
                    ? "bg-[#041E42] text-white"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                {tab === "ALL" ? `All (${allReports.length})` : tab}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Employer Multi-Filter Bar */}
      {audience === "EMPLOYER" && (
        <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#041E42]">
            <Filter className="h-3.5 w-3.5 text-[#B28336]" />
            <span>Report Filters</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-[11px] font-medium text-slate-500">
                Date Range
              </label>
              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value as ReportDatePreset)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
              >
                {DATE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500">
                Job Title / Mandate
              </label>
              <select
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
              >
                <option value="">All Jobs</option>
                {(jobsQuery.data?.items ?? []).map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.job_title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500">
                Job Status
              </label>
              <select
                value={jobStatus}
                onChange={(e) => setJobStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published / Live</option>
                <option value="DRAFT">Draft</option>
                <option value="PAUSED">Paused</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500">
                Recruiter / Team
              </label>
              <select
                value={recruiterId}
                onChange={(e) => setRecruiterId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
              >
                <option value="">Entire Team</option>
                {(teamQuery.data ?? []).map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. IT"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2.5 py-2 text-xs text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Noida"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-2.5 py-2 text-xs text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {datePreset === "CUSTOM" && (
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-[#B28336]" />
                <span>From:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#041E42]"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>To:</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#041E42]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Report Cards Grid */}
      {optionsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleReports.map((item) => {
            const previewBusy = busyKey === `${item.report_type}:preview`;
            const xlsxBusy = busyKey === `${item.report_type}:xlsx`;
            const pdfBusy = busyKey === `${item.report_type}:pdf`;
            const csvBusy = busyKey === `${item.report_type}:csv`;
            const isAdvanced = item.priority === "Advanced";

            return (
              <article
                key={item.report_type}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#C69749]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        isAdvanced
                          ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {item.priority || "Essential"}
                    </span>
                    {item.restricted && (
                      <span
                        title="Authorised Employer Admins only"
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[10px] font-medium text-slate-600"
                      >
                        <Lock className="h-2.5 w-2.5 text-[#B28336]" />
                        <span>Admin Access</span>
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-base font-bold text-[#041E42]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handlePreview(item.report_type)}
                    className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-white disabled:opacity-60"
                  >
                    {previewBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B28336]" />
                    ) : (
                      <Eye className="h-3.5 w-3.5 text-[#B28336]" />
                    )}
                    <span>Preview Report</span>
                  </button>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => handleDownload(item.report_type, "xlsx")}
                      className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#041E42] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C] disabled:opacity-60"
                    >
                      {xlsxBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C69749]" />
                      ) : (
                        <FileSpreadsheet className="h-3.5 w-3.5 text-[#C69749]" />
                      )}
                      <span>Excel</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => handleDownload(item.report_type, "pdf")}
                      className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] disabled:opacity-60"
                    >
                      {pdfBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <FileText className="h-3.5 w-3.5" />
                      )}
                      <span>PDF</span>
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => handleDownload(item.report_type, "csv")}
                      className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                    >
                      {csvBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Table2 className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      <span>CSV</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Report Preview Modal */}
      {previewData &&
        previewReportType &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setPreviewData(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/60 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FBF7F0] px-6 py-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                    Works24 Report Preview
                  </p>
                  <h2 className="truncate text-lg font-bold text-[#041E42]">
                    {previewData.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {previewData.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewData(null)}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-[#041E42]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {previewData.summary_metrics.length > 0 && (
                <div className="grid grid-cols-2 gap-3 border-b border-slate-100 bg-white px-6 py-3 sm:grid-cols-4">
                  {previewData.summary_metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-slate-200 bg-[#F6F7F9] px-3.5 py-2"
                    >
                      <p className="text-[11px] font-medium text-slate-500">
                        {m.label}
                      </p>
                      <p className="text-base font-bold text-[#041E42] tabular-nums">
                        {m.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="min-h-0 flex-1 overflow-auto p-6">
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b-2 border-[#C69749] bg-[#041E42] text-white">
                        {previewData.headers.map((h) => (
                          <th
                            key={h}
                            className="px-3.5 py-3 font-semibold whitespace-nowrap"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewData.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className={
                            rIdx % 2 === 1 ? "bg-[#F8FAFC]" : "bg-white"
                          }
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-3.5 py-2.5 whitespace-nowrap text-slate-700"
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#F6F7F9] px-6 py-3.5">
                <span className="text-xs text-slate-500">
                  Showing {previewData.rows.length} of {previewData.total_rows}{" "}
                  rows
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(previewReportType, "xlsx")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Download Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(previewReportType, "pdf")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 text-xs font-semibold text-[#9A6F26] hover:bg-[#FBF7F0]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(previewReportType, "csv")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}