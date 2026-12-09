"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import {
  reportsApi,
  type PlatformReportType,
  type ReportOptionItem,
} from "@/lib/api/reports";
import { extractApiErrorMessage } from "@/lib/api/client";

export function ReportGeneratorWorkspace({
  audience,
}: {
  audience: "EMPLOYER" | "CANDIDATE";
}) {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const optionsQuery = useQuery({
    queryKey: ["platform-report-options"],
    queryFn: reportsApi.getOptions,
  });

  const reports: ReportOptionItem[] =
    audience === "EMPLOYER"
      ? optionsQuery.data?.employer_reports ?? [
          {
            report_type: "EMPLOYER_JOBS_SUMMARY",
            title: "Job Postings & Performance Report",
            description:
              "Summary of all published, draft, paused, and closed job listings with views and applicant totals.",
          },
          {
            report_type: "EMPLOYER_APPLICANTS_PIPELINE",
            title: "Applicant Funnel & ATS Pipeline Report",
            description:
              "Candidate pipeline stages, AI fit scores, expected compensation, and application dates.",
          },
        ]
      : optionsQuery.data?.candidate_reports ?? [
          {
            report_type: "CANDIDATE_APPLICATIONS_HISTORY",
            title: "My Applications Tracker Report",
            description:
              "Complete log of your submitted job applications, match scores, and current hiring stages.",
          },
          {
            report_type: "CANDIDATE_PROFILE_READINESS",
            title: "Profile & Career Readiness Summary",
            description:
              "Snapshot of your profile completeness, Works24 Pulse score, and CV sync alignment.",
          },
        ];

  const handleDownload = async (
    reportType: PlatformReportType,
    format: "pdf" | "csv"
  ) => {
    const key = `${reportType}:${format}`;
    setDownloadingKey(key);
    try {
      await reportsApi.downloadReport({ report_type: reportType, format });
      setToast({
        type: "success",
        title: "Report Generated",
        message: `Your ${format.toUpperCase()} report has been downloaded.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        title: "Report Failed",
        message: extractApiErrorMessage(err),
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <div className="animate-auth-enter space-y-5">
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Works24 Report Center</span>
            </span>
            <h1 className="mt-2 text-xl font-bold text-[#041E42] sm:text-2xl">
              Generate &amp; Download Reports
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Export branded Works24 PDF summaries or spreadsheet CSV reports in one click.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {reports.map((item) => {
          const pdfBusy = downloadingKey === `${item.report_type}:pdf`;
          const csvBusy = downloadingKey === `${item.report_type}:csv`;
          return (
            <article
              key={item.report_type}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#C69749] sm:p-6"
            >
              <div>
                <h2 className="text-base font-bold text-[#041E42] sm:text-lg">
                  {item.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {item.description}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={Boolean(downloadingKey)}
                  onClick={() => handleDownload(item.report_type, "pdf")}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white shadow-[0_2px_0_0_#021126] transition-all hover:bg-[#0A2E5C] disabled:opacity-60 sm:text-sm"
                >
                  {pdfBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
                  ) : (
                    <FileText className="h-4 w-4 text-[#C69749]" />
                  )}
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(downloadingKey)}
                  onClick={() => handleDownload(item.report_type, "csv")}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:opacity-60 sm:text-sm"
                >
                  {csvBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4 text-[#B28336]" />
                  )}
                  <span>Export CSV</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}