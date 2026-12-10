"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  Loader2,
  Search,
  ShieldCheck,
  Table2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import {
  adminReportsApi,
  type AdminDatePreset,
  type AdminExportFormat,
  type AdminReportCategoryKey,
  type AdminReportPreviewResponse,
} from "@/lib/api/admin-reports";
import { extractApiErrorMessage } from "@/lib/api/client";

const DATE_OPTIONS: Array<{ value: AdminDatePreset; label: string }> = [
  { value: "ALL", label: "All Time" },
  { value: "TODAY", label: "Today" },
  { value: "YESTERDAY", label: "Yesterday" },
  { value: "LAST_7_DAYS", label: "7 Days" },
  { value: "LAST_30_DAYS", label: "30 Days" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
  { value: "CUSTOM", label: "Custom" },
];

export default function AdminReportsHubPage() {
  const queryClient = useQueryClient();
  const [viewTab, setViewTab] = useState<"catalog" | "history">("catalog");
  const [selectedCategory, setSelectedCategory] = useState<
    AdminReportCategoryKey | "ALL"
  >("BUSINESS_GROWTH");
  const [searchReport, setSearchReport] = useState("");

  // Shared Report Filters
  const [datePreset, setDatePreset] = useState<AdminDatePreset>("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [location, setLocation] = useState("");
  const [industry, setIndustry] = useState("");
  const [accountType, setAccountType] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [maskPii, setMaskPii] = useState(false);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [previewData, setPreviewData] =
    useState<AdminReportPreviewResponse | null>(null);
  const [previewReportKey, setPreviewReportKey] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const catalogQuery = useQuery({
    queryKey: ["admin-reports-catalog"],
    queryFn: adminReportsApi.getCatalog,
  });

  const historyQuery = useQuery({
    queryKey: ["admin-reports-export-history"],
    queryFn: () => adminReportsApi.getExportHistory(50),
    enabled: viewTab === "history",
  });

  const categories = catalogQuery.data?.categories ?? [];
  const allReports = catalogQuery.data?.reports ?? [];

  const filteredReports = useMemo(() => {
    const q = searchReport.trim().toLowerCase();
    return allReports.filter((r) => {
      const catOk =
        q.length > 0 ||
        selectedCategory === "ALL" ||
        r.category === selectedCategory;
      const textOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [allReports, selectedCategory, searchReport]);

  const buildParams = (
    reportKey: string,
    format: AdminExportFormat = "xlsx",
    maskOverride?: boolean
  ) => ({
    report_key: reportKey,
    format,
    date_preset: datePreset,
    date_from: datePreset === "CUSTOM" && dateFrom ? dateFrom : null,
    date_to: datePreset === "CUSTOM" && dateTo ? dateTo : null,
    location: location.trim() || null,
    industry: industry.trim() || null,
    account_type: accountType !== "ALL" ? accountType : null,
    status: statusFilter !== "ALL" ? statusFilter : null,
    plan: planFilter !== "ALL" ? planFilter : null,
    mask_pii: maskOverride !== undefined ? maskOverride : maskPii,
  });

  const handlePreview = async (reportKey: string, maskOverride?: boolean) => {
    setBusyKey(`${reportKey}:preview`);
    try {
      const res = await adminReportsApi.previewReport(
        buildParams(reportKey, "xlsx", maskOverride)
      );
      setPreviewReportKey(reportKey);
      setPreviewData(res);
    } catch (err) {
      setToast({
        type: "error",
        title: "Preview Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownload = async (
    reportKey: string,
    format: AdminExportFormat
  ) => {
    setBusyKey(`${reportKey}:${format}`);
    try {
      const effectiveMask =
        previewData && previewReportKey === reportKey
          ? previewData.pii_masked
          : maskPii;
      await adminReportsApi.downloadReport(
        buildParams(reportKey, format, effectiveMask)
      );
      queryClient.invalidateQueries({
        queryKey: ["admin-reports-export-history"],
      });
      setToast({
        type: "success",
        title: "Report Downloaded",
        message: `Exported ${
          format === "xlsx" ? "Formatted Excel (.xlsx)" : format.toUpperCase()
        } report.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        title: "Export Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Header */}
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:flex-row lg:items-center lg:justify-between lg:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Super Admin Reports Hub</span>
            </span>
            <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Reports &amp; Analytics
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Generate, preview, and download colour-formatted Excel (.xlsx),
              PDF, and CSV reports across all platform modules.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* PII Privacy Masking Toggle */}
            <button
              type="button"
              onClick={() => setMaskPii((m) => !m)}
              className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                maskPii
                  ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
            >
              {maskPii ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Privacy Masking: ON</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Full Data: ON (Unmasked)</span>
                </>
              )}
            </button>

            {/* Catalog vs Export History Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
              <button
                type="button"
                onClick={() => setViewTab("catalog")}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewTab === "catalog"
                    ? "bg-[#041E42] text-white"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                All Reports ({allReports.length})
              </button>
              <button
                type="button"
                onClick={() => setViewTab("history")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  viewTab === "history"
                    ? "bg-[#041E42] text-white"
                    : "text-slate-600 hover:text-[#041E42]"
                }`}
              >
                <History className="h-3.5 w-3.5" />
                <span>Export History</span>
              </button>
            </div>
          </div>
        </section>

        {viewTab === "catalog" ? (
          <>
            {/* Category Tabs */}
            <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xs">
              {categories.map((cat) => {
                const active = selectedCategory === cat.key && !searchReport;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => {
                      setSearchReport("");
                      setSelectedCategory(cat.key);
                    }}
                    className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[#041E42] text-white"
                        : "text-slate-600 hover:bg-[#F6F7F9] hover:text-[#041E42]"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Shared Advanced Filter Bar */}
            <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#041E42]">
                  <Filter className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>Date Range &amp; Advanced Filters</span>
                </span>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchReport}
                    onChange={(e) => setSearchReport(e.target.value)}
                    placeholder="Find a report by name..."
                    className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-1.5 pr-3 pl-8.5 text-xs text-[#041E42] focus:border-[#C69749] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500">
                    Date Range
                  </label>
                  <select
                    value={datePreset}
                    onChange={(e) =>
                      setDatePreset(e.target.value as AdminDatePreset)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42]"
                  >
                    {DATE_OPTIONS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500">
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Delhi, Mumbai"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500">
                    Industry / Dept
                  </label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g. IT, Healthcare"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs text-[#041E42]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500">
                    Account Type
                  </label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42]"
                  >
                    <option value="ALL">All Types</option>
                    <option value="DIRECT_EMPLOYER">Direct Employer</option>
                    <option value="RECRUITMENT_AGENCY">
                      Consultancy / Agency
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42]"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="PENDING_REVIEW">Pending Review</option>
                    <option value="VERIFIED">Verified</option>
                    <option value="PENDING">Pending</option>
                    <option value="HIRED">Hired</option>
                    <option value="RESOLVED">Resolved</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500">
                    Plan
                  </label>
                  <select
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42]"
                  >
                    <option value="ALL">All Plans</option>
                    <option value="Free">Free</option>
                    <option value="Starter">Starter</option>
                    <option value="Growth">Growth</option>
                    <option value="Pro">Pro</option>
                  </select>
                </div>
              </div>

              {datePreset === "CUSTOM" && (
                <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
                  <Calendar className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>From:</span>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                  />
                  <span>To:</span>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                  />
                </div>
              )}
            </div>

            {/* Reports Grid */}
            {catalogQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredReports.map((rep) => {
                  const previewBusy = busyKey === `${rep.key}:preview`;
                  const xlsxBusy = busyKey === `${rep.key}:xlsx`;
                  const pdfBusy = busyKey === `${rep.key}:pdf`;
                  const csvBusy = busyKey === `${rep.key}:csv`;

                  return (
                    <article
                      key={rep.key}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all hover:-translate-y-0.5 hover:border-[#C69749]"
                    >
                      <div>
                        <h2 className="text-base font-semibold text-[#041E42]">
                          {rep.title}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {rep.description}
                        </p>
                      </div>

                      <div className="mt-5 space-y-2 border-t border-slate-100 pt-3.5">
                        <button
                          type="button"
                          disabled={Boolean(busyKey)}
                          onClick={() => handlePreview(rep.key)}
                          className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-semibold text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-white disabled:opacity-60"
                        >
                          {previewBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B28336]" />
                          ) : (
                            <Eye className="h-3.5 w-3.5 text-[#B28336]" />
                          )}
                          <span>Preview Full Report</span>
                        </button>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={Boolean(busyKey)}
                            onClick={() => handleDownload(rep.key, "xlsx")}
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
                            onClick={() => handleDownload(rep.key, "pdf")}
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
                            onClick={() => handleDownload(rep.key, "csv")}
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
          </>
        ) : (
          /* Export History Tab */
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F7F9] text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="py-3.5 pr-3 pl-5">Report Name</th>
                  <th className="px-3 py-3.5">Format</th>
                  <th className="px-3 py-3.5">Downloaded By</th>
                  <th className="py-3.5 pr-5 pl-3 text-right">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(historyQuery.data?.items ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-10 text-center text-xs text-slate-500"
                    >
                      No reports have been exported yet.
                    </td>
                  </tr>
                ) : (
                  (historyQuery.data?.items ?? []).map((h) => (
                    <tr key={h.id} className="hover:bg-[#FBF7F0]/40">
                      <td className="py-3.5 pr-3 pl-5 font-semibold text-[#041E42]">
                        {h.report_title}
                      </td>
                      <td className="px-3 py-3.5">
                        <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#9A6F26]">
                          {h.format}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-slate-700">
                        {h.exported_by}
                      </td>
                      <td className="py-3.5 pr-5 pl-3 text-right text-slate-500 tabular-nums">
                        {new Date(h.exported_at).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full-Width Report Preview Modal */}
      {previewData &&
        previewReportKey &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setPreviewData(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#041E42]/60 p-3 backdrop-blur-xs sm:p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-[95vw] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl xl:max-w-[1400px]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-[#FBF7F0] px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                    Works24 Full Report Preview
                  </p>
                  <h2 className="truncate text-lg font-bold text-[#041E42]">
                    {previewData.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {previewData.subtitle}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => {
                      const nextMask = !previewData.pii_masked;
                      setMaskPii(nextMask);
                      handlePreview(previewReportKey, nextMask);
                    }}
                    className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                      previewData.pii_masked
                        ? "border-[#C69749] bg-white text-[#9A6F26] hover:bg-[#041E42] hover:text-white"
                        : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    }`}
                  >
                    {previewData.pii_masked ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Show Full Unmasked Data</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Full Data Shown (Mask PII)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewData(null)}
                    aria-label="Close preview"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-[#041E42]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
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

              <div className="min-h-0 flex-1 overflow-auto p-5 sm:p-6">
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr className="border-b-2 border-[#C69749] bg-[#041E42] text-white">
                        <th className="w-12 px-3 py-3 text-center font-semibold">
                          #
                        </th>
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
                          <td className="px-3 py-2.5 text-center font-medium text-slate-400 tabular-nums">
                            {rIdx + 1}
                          </td>
                          {row.map((cell, cIdx) => {
                            const isLongText = cell.length > 34;
                            return (
                              <td
                                key={cIdx}
                                className={`px-3.5 py-2.5 text-slate-700 ${
                                  isLongText
                                    ? "max-w-xs min-w-[200px] break-words whitespace-normal"
                                    : "whitespace-nowrap"
                                }`}
                              >
                                {cell}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#F6F7F9] px-6 py-3.5">
                <span className="text-xs text-slate-500">
                  Showing {previewData.rows.length} of {previewData.total_rows}{" "}
                  rows · {previewData.headers.length} columns
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(previewReportKey, "xlsx")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Download Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(previewReportKey, "pdf")}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 text-xs font-semibold text-[#9A6F26] hover:bg-[#FBF7F0]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busyKey)}
                    onClick={() => handleDownload(previewReportKey, "csv")}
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
    </AdminShell>
  );
}