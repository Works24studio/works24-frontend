"use client";

import React, { useMemo, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  FolderGit2,
  GraduationCap,
  IndianRupee,
  Info,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { adminApplicationsApi } from "@/lib/api/admin-applications";
import {
  CandidateDossierModal,
  type CandidateDossierTabKey,
} from "@/components/admin/users/candidate-dossier-modal";
import {
  ApplicationDetailModal,
  getFitScoreBarColor,
  getStageProgressMeta,
  STAGE_GUIDE_ITEMS,
} from "@/components/admin/users/application-detail-modal";
import type { SideToastState } from "@/components/shared/side-toast";
import type {
  AdminCandidateDetailResponse,
  AdminCandidateListItem,
} from "@/types/admin-users-governance";
import type { AdminApplicationListItem } from "@/types/admin-applications";

type SubScreen = "database" | "ats_jobs" | "analytics" | "excel";

interface CandidatesDirectoryTabProps {
  onOpenDossier?: (profileId: string, tab?: CandidateDossierTabKey) => void;
  onNotify?: (toast: SideToastState) => void;
  onToast?: (toast: SideToastState) => void;
}

const MONTH_NAMES = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatMonthYear(month?: number | null, year?: number | null): string {
  if (!year) return "—";
  const m = month && month >= 1 && month <= 12 ? `${MONTH_NAMES[month]} ` : "";
  return `${m}${year}`;
}

function formatLpa(amount?: number | null): string | null {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return null;
  }
  const lpa = amount >= 10000 ? amount / 100000 : amount;
  return `${Number.isInteger(lpa) ? lpa : lpa.toFixed(1)} LPA`;
}

function formatCtcRange(min?: number | null, max?: number | null): string {
  const minStr = formatLpa(min);
  const maxStr = formatLpa(max);
  if (minStr && maxStr) return `${minStr} – ${maxStr}`;
  if (minStr) return `From ${minStr}`;
  if (maxStr) return `Up to ${maxStr}`;
  return "Not disclosed";
}

function formatAvailability(detail?: AdminCandidateDetailResponse): string {
  if (!detail) return "—";
  if (
    detail.notice_period_days === 0 ||
    detail.availability_type === "IMMEDIATE"
  ) {
    return "Immediate";
  }
  if (detail.notice_period_days != null) {
    return `${detail.notice_period_days} Days Notice`;
  }
  if (detail.available_from_date) {
    return `From ${detail.available_from_date}`;
  }
  return detail.availability_type
    ? detail.availability_type.replaceAll("_", " ")
    : "Not specified";
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildStyledExcelTable(
  title: string,
  subtitle: string,
  headers: string[],
  rows: Array<Array<string | number>>
): string {
  const colSpan = Math.max(1, headers.length);
  const headerHtml = headers
    .map(
      (h) =>
        `<th style="background:#C69749;color:#041E42;padding:9px 10px;border:1px solid #041E42;font-family:Calibri,Arial,sans-serif;font-size:10.5pt;font-weight:bold;text-align:left;white-space:nowrap;">${escapeHtml(
          h
        )}</th>`
    )
    .join("");

  const bodyHtml =
    rows.length === 0
      ? `<tr><td colspan="${colSpan}" style="padding:10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10pt;color:#64748B;">No records available</td></tr>`
      : rows
          .map((row, rIdx) => {
            const bg = rIdx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
            const cells = row
              .map((cell, cIdx) => {
                const isBold = cIdx === 1;
                return `<td style="background:${bg};padding:8px 10px;border:1px solid #CBD5E1;font-family:Calibri,Arial,sans-serif;font-size:10pt;color:#0F172A;${
                  isBold ? "font-weight:bold;color:#041E42;" : ""
                }vertical-align:top;">${escapeHtml(cell)}</td>`;
              })
              .join("");
            return `<tr>${cells}</tr>`;
          })
          .join("");

  return `
    <table style="border-collapse:collapse;width:100%;">
      <tr>
        <td colspan="${colSpan}" style="background:#041E42;color:#C69749;font-family:Calibri,Arial,sans-serif;font-size:14pt;font-weight:bold;padding:12px 14px;border:1px solid #041E42;">
          ${escapeHtml(title)}
        </td>
      </tr>
      <tr>
        <td colspan="${colSpan}" style="background:#0A2E5C;color:#FFFFFF;font-family:Calibri,Arial,sans-serif;font-size:9.5pt;padding:6px 14px;border:1px solid #0A2E5C;">
          ${escapeHtml(subtitle)}
        </td>
      </tr>
      <tr>${headerHtml}</tr>
      ${bodyHtml}
    </table>
  `;
}

export function CandidatesDirectoryTab({
  onOpenDossier,
  onNotify,
  onToast,
}: CandidatesDirectoryTabProps) {
  const notify = onNotify ?? onToast ?? (() => {});
  const queryClient = useQueryClient();

  const [subScreen, setSubScreen] = useState<SubScreen>("database");
  const [searchTerm, setSearchTerm] = useState("");
  const [profileStatus, setProfileStatus] = useState<"" | "ACTIVE" | "DRAFT">(
    ""
  );
  const [experienceMode, setExperienceMode] = useState<
    "" | "FRESHER" | "EXPERIENCED"
  >("");
  const [accountStatus, setAccountStatus] = useState<
    "" | "ACTIVE" | "SUSPENDED"
  >("");
  const [cityFilter, setCityFilter] = useState("");
  const [hasCvFilter, setHasCvFilter] = useState<"" | "yes" | "no">("");
  const [atsStageFilter, setAtsStageFilter] = useState<string>("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [stageGuideOpen, setStageGuideOpen] = useState(false);

  const [localProfileId, setLocalProfileId] = useState<string | null>(null);
  const [localDossierTab, setLocalDossierTab] =
    useState<CandidateDossierTabKey>("overview");
  const [selectedApplicationId, setSelectedApplicationId] = useState<
    string | null
  >(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  // 1. Candidates Query
  const candidatesQuery = useQuery({
    queryKey: [
      "admin-candidates-list",
      profileStatus,
      experienceMode,
      accountStatus,
      cityFilter,
      hasCvFilter,
      searchTerm,
    ],
    queryFn: () =>
      adminUsersGovernanceApi.listCandidates({
        profile_status: profileStatus || undefined,
        experience_mode: experienceMode || undefined,
        account_status: accountStatus || undefined,
        city: cityFilter || undefined,
        has_cv:
          hasCvFilter === "yes"
            ? true
            : hasCvFilter === "no"
              ? false
              : undefined,
        q: searchTerm || undefined,
        limit: 100,
        offset: 0,
      }),
  });

  // 2. Real-Time Application Governance Stream & Telemetry
  const applicationsQuery = useQuery({
    queryKey: ["admin-applications", "", "", undefined, ""],
    queryFn: () =>
      adminApplicationsApi.listApplications({
        limit: 100,
        offset: 0,
      }),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const appTelemetryQuery = useQuery({
    queryKey: ["admin-applications-telemetry"],
    queryFn: adminApplicationsApi.getTelemetry,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const rawItems = candidatesQuery.data?.items ?? [];
  const allApplications = applicationsQuery.data?.items ?? [];

  // Map candidate_profile_id -> all applications + furthest stage progression
  const candidateAtsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        applications: AdminApplicationListItem[];
        furthestApp: AdminApplicationListItem;
        avgFitScore: number;
      }
    >();

    allApplications.forEach((app) => {
      const existing = map.get(app.candidate_profile_id);
      if (!existing) {
        map.set(app.candidate_profile_id, {
          applications: [app],
          furthestApp: app,
          avgFitScore: app.ai_match_score,
        });
      } else {
        existing.applications.push(app);
        existing.avgFitScore += app.ai_match_score;
        const currentPct = getStageProgressMeta(
          existing.furthestApp.status
        ).percent;
        const nextPct = getStageProgressMeta(app.status).percent;
        if (nextPct > currentPct) {
          existing.furthestApp = app;
        }
      }
    });

    map.forEach((entry) => {
      entry.avgFitScore = Math.round(
        entry.avgFitScore / Math.max(1, entry.applications.length)
      );
    });

    return map;
  }, [allApplications]);

  // Apply ATS Stage Filter on Candidates List
  const items = useMemo(() => {
    if (!atsStageFilter) return rawItems;
    if (atsStageFilter === "NO_APPLICATIONS") {
      return rawItems.filter((c) => !candidateAtsMap.has(c.profile_id));
    }
    return rawItems.filter((c) => {
      const entry = candidateAtsMap.get(c.profile_id);
      if (!entry) return false;
      return entry.applications.some((a) => a.status === atsStageFilter);
    });
  }, [rawItems, atsStageFilter, candidateAtsMap]);

  // Hydrate full candidate profile details (CTC, experiences, educations, skills, certifications, projects, preferences)
  const detailQueries = useQueries({
    queries: items.slice(0, 40).map((cand) => ({
      queryKey: ["admin-candidate-detail", cand.profile_id],
      queryFn: () => adminUsersGovernanceApi.getCandidateDetail(cand.profile_id),
      staleTime: 60_000,
    })),
  });

  const detailMap = useMemo(() => {
    const map = new Map<string, AdminCandidateDetailResponse>();
    items.slice(0, 40).forEach((cand, idx) => {
      const data = detailQueries[idx]?.data;
      if (data) map.set(cand.profile_id, data);
    });
    return map;
  }, [items, detailQueries]);

  const totalCount = candidatesQuery.data?.total ?? items.length;
  const activeProfiles = items.filter(
    (c) => c.profile_status === "ACTIVE"
  ).length;
  const withCvCount = items.filter((c) => c.has_cv).length;
  const highCompleteCount = items.filter(
    (c) => c.completeness_score >= 75
  ).length;
  const fresherCount = items.filter(
    (c) => c.experience_mode === "FRESHER"
  ).length;
  const experiencedCount = items.filter(
    (c) => c.experience_mode === "EXPERIENCED"
  ).length;
  const suspendedCount = items.filter(
    (c) => c.account_status === "SUSPENDED"
  ).length;

  const cityCounts = items.reduce<Record<string, number>>((acc, c) => {
    const key = (c.current_city || "Not Specified").trim();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const topCities = Object.entries(cityCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const toggleExpandRow = (profileId: string) => {
    setExpandedIds((prev) => ({ ...prev, [profileId]: !prev[profileId] }));
  };

  const triggerCandidateModal = (
    profileId: string,
    tab: CandidateDossierTabKey = "overview"
  ) => {
    if (onOpenDossier) {
      onOpenDossier(profileId, tab);
      return;
    }
    setLocalDossierTab(tab);
    setLocalProfileId(profileId);
  };

  // Multi-Worksheet Corporate Formatted Excel Export (.xls) with Complete Profile + ATS Governance Data
  const handleExportExcel = async () => {
    if (items.length === 0) {
      notify({
        type: "error",
        title: "Nothing to Export",
        message: "No candidate records match your current filters.",
      });
      return;
    }

    setExportingExcel(true);
    try {
      const fullDetails = await Promise.all(
        items.map((cand) =>
          queryClient.fetchQuery({
            queryKey: ["admin-candidate-detail", cand.profile_id],
            queryFn: () =>
              adminUsersGovernanceApi.getCandidateDetail(cand.profile_id),
            staleTime: 60_000,
          })
        )
      );

      const masterHeaders = [
        "S.No",
        "Full Name",
        "Email",
        "Phone",
        "Contact Verified",
        "Current City",
        "Date of Birth",
        "Headline",
        "Experience Track",
        "Employment Status",
        "Total Experience",
        "Latest Job Title",
        "Latest Employer",
        "Expected CTC Min",
        "Expected CTC Max",
        "Availability / Notice",
        "Preferred Work Mode",
        "Preferred Job Roles",
        "Preferred Locations",
        "Top Skills",
        "Highest Education",
        "Work History Summary",
        "Certifications",
        "Projects",
        "Completeness (%)",
        "ATS Applications Count",
        "Furthest ATS Stage",
        "ATS Stage Progress (%)",
        "Avg ATS Role Fit (%)",
        "Applied Jobs Pipeline",
        "Resume Uploaded",
        "CV Quality (/10)",
        "CV Match (%)",
        "LinkedIn URL",
        "Portfolio / GitHub",
        "Profile Status",
        "Account Status",
        "Last Updated",
        "Joined On",
      ];

      const masterRows = fullDetails.map((d, idx) => {
        const listFallback: AdminCandidateListItem | undefined = items[idx];
        const atsEntry = candidateAtsMap.get(d.profile_id);
        const furthestStage = atsEntry
          ? getStageProgressMeta(atsEntry.furthestApp.status)
          : null;

        const latestExp = d.experiences?.[0];
        const latestRole = d.latest_job_title || latestExp?.job_title || "—";
        const latestCompany =
          d.latest_employer || latestExp?.company_name || "—";

        const skillsList =
          d.skills?.map((s) => s.canonical_name || s.raw_name).join(", ") ||
          "—";

        const eduSummary =
          d.educations
            ?.map(
              (ed) =>
                `${ed.qualification}${
                  ed.field_of_study ? ` (${ed.field_of_study})` : ""
                } - ${ed.institution}${
                  ed.graduation_year ? ` [${ed.graduation_year}]` : ""
                }`
            )
            .join(" | ") || "—";

        const expSummary =
          d.experiences
            ?.map(
              (ex) =>
                `${ex.job_title} @ ${ex.company_name} (${formatMonthYear(
                  ex.start_month,
                  ex.start_year
                )} - ${
                  ex.is_current
                    ? "Present"
                    : formatMonthYear(ex.end_month, ex.end_year)
                })`
            )
            .join(" | ") || "—";

        const certSummary =
          d.certifications
            ?.map(
              (c) =>
                `${c.certification_name}${
                  c.issuing_organisation ? ` (${c.issuing_organisation})` : ""
                }`
            )
            .join(" | ") || "—";

        const projSummary =
          d.projects?.map((p) => p.project_name).join(" | ") || "—";

        const appliedJobsSummary =
          atsEntry?.applications
            .map(
              (a) =>
                `${a.job_title} @ ${a.company_name} [${a.status} - ${a.ai_match_score}% Fit]`
            )
            .join(" | ") || "No applications";

        return [
          idx + 1,
          d.full_name,
          d.email,
          d.phone || "—",
          d.is_verified ? "Verified" : "Unverified",
          d.current_city || "Not Specified",
          d.date_of_birth || "Private / Not Set",
          d.headline || "—",
          d.experience_mode === "FRESHER" ? "Fresher" : "Experienced",
          d.current_employment_status
            ? d.current_employment_status.replaceAll("_", " ")
            : "—",
          d.total_experience_label,
          latestRole,
          latestCompany,
          formatLpa(d.expected_annual_ctc_min) || "—",
          formatLpa(d.expected_annual_ctc_max) || "—",
          formatAvailability(d),
          d.work_mode ? d.work_mode.replaceAll("_", " ") : "Any",
          d.preferred_job_roles?.join(", ") || "—",
          d.preferred_work_locations?.join(", ") || "—",
          skillsList,
          eduSummary,
          expSummary,
          certSummary,
          projSummary,
          `${d.completeness_score}%`,
          atsEntry ? atsEntry.applications.length : 0,
          furthestStage ? furthestStage.label : "No Applications",
          furthestStage ? `${furthestStage.percent}%` : "0%",
          atsEntry ? `${atsEntry.avgFitScore}%` : "—",
          appliedJobsSummary,
          d.cv_analysis?.has_cv || listFallback?.has_cv ? "Yes" : "No",
          d.cv_quality_score ?? "—",
          d.cv_match_score != null ? `${d.cv_match_score}%` : "—",
          d.linkedin_url || "—",
          d.portfolio_github_url || "—",
          d.profile_status,
          d.account_status,
          new Date(d.profile_updated_at).toLocaleDateString("en-IN"),
          new Date(d.created_at).toLocaleDateString("en-IN"),
        ];
      });

      const atsHeaders = [
        "#",
        "Candidate Name",
        "Candidate Email",
        "Job Title",
        "Hiring Company",
        "Confidential Client",
        "ATS Stage",
        "Stage Progress (%)",
        "Fit Score (%)",
        "Applied Date",
        "Last Updated",
      ];
      const atsRows: Array<Array<string | number>> = [];
      fullDetails.forEach((d) => {
        const entry = candidateAtsMap.get(d.profile_id);
        (entry?.applications ?? []).forEach((app) => {
          const st = getStageProgressMeta(app.status);
          atsRows.push([
            atsRows.length + 1,
            d.full_name,
            d.email,
            app.job_title,
            app.company_name,
            app.client_company_name || "—",
            st.label,
            `${st.percent}%`,
            `${app.ai_match_score}%`,
            new Date(app.applied_at).toLocaleDateString("en-IN"),
            new Date(app.updated_at).toLocaleDateString("en-IN"),
          ]);
        });
      });

      const summaryHeaders = ["Metric", "Value"];
      const summaryRows: Array<Array<string | number>> = [
        ["Report Generated On", new Date().toLocaleString("en-IN")],
        ["Total Matching Candidates", totalCount],
        ["Profiles Exported", fullDetails.length],
        ["Active Profiles", activeProfiles],
        ["Draft Profiles", items.length - activeProfiles],
        ["Resumes Uploaded", withCvCount],
        ["High Completeness (75%+)", highCompleteCount],
        ["Freshers", fresherCount],
        ["Experienced Professionals", experiencedCount],
        ["Suspended Accounts", suspendedCount],
        ["Total ATS Applications Tracked", atsRows.length],
      ];

      const subtitle = `Generated on ${new Date().toLocaleString(
        "en-IN"
      )} • ${fullDetails.length} Complete Candidate Profiles & ATS Governance Records`;

      const sheet1 = buildStyledExcelTable(
        "WORKS24 — COMPLETE CANDIDATE DATABASE & ATS GOVERNANCE EXPORT",
        subtitle,
        masterHeaders,
        masterRows
      );
      const sheet2 = buildStyledExcelTable(
        "WORKS24 — CANDIDATE ATS APPLICATIONS & STAGE PROGRESSION LOG",
        subtitle,
        atsHeaders,
        atsRows
      );
      const sheet3 = buildStyledExcelTable(
        "WORKS24 — CANDIDATE GOVERNANCE KPI SUMMARY",
        subtitle,
        summaryHeaders,
        summaryRows
      );

      const workbookHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:x="urn:schemas-microsoft-com:office:excel"
              xmlns="http://www.w3.org/TR/REC-html40">
          <head>
            <meta charset="utf-8" />
            <!--[if gte mso 9]><xml>
              <x:ExcelWorkbook>
                <x:ExcelWorksheets>
                  <x:ExcelWorksheet><x:Name>Candidates_Database</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
                  <x:ExcelWorksheet><x:Name>ATS_Applications</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
                  <x:ExcelWorksheet><x:Name>Summary_KPIs</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet>
                </x:ExcelWorksheets>
              </x:ExcelWorkbook>
            </xml><![endif]-->
          </head>
          <body>
            ${sheet1}
            <br /><br />
            ${sheet2}
            <br /><br />
            ${sheet3}
          </body>
        </html>
      `;

      const blob = new Blob(["\ufeff", workbookHtml], {
        type: "application/vnd.ms-excel;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Works24_Candidates_ATS_Report_${new Date()
        .toISOString()
        .slice(0, 10)}.xls`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      notify({
        type: "success",
        title: "Formatted Excel Downloaded",
        message: `Exported ${fullDetails.length} candidate profiles with ATS progression & KPI summary.`,
      });
    } catch {
      notify({
        type: "error",
        title: "Excel Export Failed",
        message: "Could not prepare the formatted Excel file. Please try again.",
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const appTel = appTelemetryQuery.data;

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip (Wired to Candidates + Live ATS Telemetry) */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Candidates</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
            {totalCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {fresherCount} freshers · {experiencedCount} experienced
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Active &amp; Job-Ready
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums sm:text-3xl">
            {activeProfiles}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {withCvCount} resumes uploaded · {highCompleteCount} at 75%+
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            ATS Applications Entered
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#041E42] tabular-nums sm:text-3xl">
            {appTel?.total_applications ?? allApplications.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {appTel?.shortlisted_count ?? 0} shortlisted ·{" "}
            {appTel?.interview_scheduled_count ?? 0} interviews
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Offers, Hires &amp; Governance
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26] tabular-nums sm:text-3xl">
            {(appTel?.offered_count ?? 0) + (appTel?.hired_count ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {appTel?.hired_count ?? 0} hired · {suspendedCount} suspended
          </p>
        </div>
      </section>

      {/* Sub-Screen Switcher & Formatted Excel Download */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
          {(
            [
              {
                key: "database",
                label: "Candidates Database",
                icon: Users,
              },
              {
                key: "ats_jobs",
                label: "Jobs & ATS Pipeline",
                icon: Briefcase,
              },
              {
                key: "analytics",
                label: "Visual Insights",
                icon: BarChart3,
              },
              {
                key: "excel",
                label: "Excel Export",
                icon: FileSpreadsheet,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subScreen === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubScreen(tab.key)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 transition-colors ${
                    active ? "text-[#C69749]" : "text-slate-500"
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={exportingExcel || candidatesQuery.isLoading}
          onClick={handleExportExcel}
          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-semibold text-[#9A6F26] transition-all duration-150 hover:bg-[#C69749] hover:text-[#041E42] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
        >
          {exportingExcel ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span>
            {exportingExcel
              ? "Preparing Full Excel..."
              : "Download Full Excel (.xls)"}
          </span>
        </button>
      </div>

      {/* Filters Bar (Includes ATS Stage Filter) */}
      <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, email, phone, headline, or skill..."
              className="w-full rounded-xl border border-slate-300 bg-[#F6F7F9] py-2 pr-3.5 pl-10 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={profileStatus}
            onChange={(e) =>
              setProfileStatus(e.target.value as "" | "ACTIVE" | "DRAFT")
            }
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="">All Profile Statuses</option>
            <option value="ACTIVE">Active Profiles</option>
            <option value="DRAFT">Draft Profiles</option>
          </select>

          <select
            value={experienceMode}
            onChange={(e) =>
              setExperienceMode(
                e.target.value as "" | "FRESHER" | "EXPERIENCED"
              )
            }
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="">All Experience Levels</option>
            <option value="FRESHER">Freshers</option>
            <option value="EXPERIENCED">Experienced</option>
          </select>

          <select
            value={atsStageFilter}
            onChange={(e) => setAtsStageFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 py-2 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="">All ATS Stages</option>
            <option value="APPLIED">Applied</option>
            <option value="VIEWED">Viewed</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
            <option value="OFFERED">Offered</option>
            <option value="HIRED">Hired</option>
            <option value="REJECTED">Rejected</option>
            <option value="NO_APPLICATIONS">No Applications Yet</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-[#B28336]" />
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="Filter by city (e.g., Bengaluru, Noida)..."
            className="rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none"
          />
          <select
            value={hasCvFilter}
            onChange={(e) =>
              setHasCvFilter(e.target.value as "" | "yes" | "no")
            }
            className="rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none"
          >
            <option value="">All Resume States</option>
            <option value="yes">Has Resume Uploaded</option>
            <option value="no">Missing Resume</option>
          </select>
          <select
            value={accountStatus}
            onChange={(e) =>
              setAccountStatus(e.target.value as "" | "ACTIVE" | "SUSPENDED")
            }
            className="rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-medium text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none"
          >
            <option value="">All Account States</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="SUSPENDED">Suspended Accounts</option>
          </select>
        </div>
      </div>

      <div
        key={subScreen}
        className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        {/* Sub-Screen 1: Full-Data Candidates Database Table + ATS Progression Bar + Expandable Details */}
        {subScreen === "database" && (
          <>
            {candidatesQuery.isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                  />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <Users className="mx-auto h-10 w-10 text-[#B28336]" />
                <p className="mt-3 text-base font-semibold text-[#041E42]">
                  No candidates match these filters
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing a filter or searching by name, email, or skill.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Full-Data Table */}
                <div className="hidden overflow-visible rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_0_0_rgba(4,30,66,0.05)] lg:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1220px] table-fixed border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#F6F7F9]/95 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                          <th className="w-[20%] py-3.5 pr-3 pl-5">
                            Candidate &amp; Contact
                          </th>
                          <th className="w-[19%] px-3 py-3.5">
                            Current Role &amp; Education
                          </th>
                          <th className="w-[14%] px-3 py-3.5">
                            CTC, Notice &amp; Mode
                          </th>
                          <th className="w-[19%] px-3 py-3.5">
                            <div
                              onMouseEnter={() => setStageGuideOpen(true)}
                              onMouseLeave={() => setStageGuideOpen(false)}
                              className="relative inline-flex items-center gap-1.5"
                            >
                              <span>ATS Progression</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setStageGuideOpen((prev) => !prev)
                                }
                                aria-label="ATS stage progression color guide"
                                className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-500 hover:border-[#C69749] hover:text-[#041E42]"
                              >
                                <Info className="h-2.5 w-2.5 text-[#B28336]" />
                              </button>

                              {stageGuideOpen && (
                                <div
                                  role="tooltip"
                                  className="animate-[fadeSlideUp_150ms_cubic-bezier(0.22,1,0.36,1)_both] absolute top-6 left-0 z-30 w-64 rounded-xl border border-slate-200 bg-white p-3 text-left font-normal tracking-normal normal-case shadow-xl"
                                >
                                  <p className="text-[11px] font-semibold text-[#041E42]">
                                    ATS Stage Progression Guide
                                  </p>
                                  <div className="mt-2 space-y-1">
                                    {STAGE_GUIDE_ITEMS.map((st) => {
                                      const meta = getStageProgressMeta(st.key);
                                      return (
                                        <div
                                          key={st.key}
                                          className="flex items-center justify-between text-[11px]"
                                        >
                                          <span className="inline-flex items-center gap-1.5 text-slate-700">
                                            <span
                                              className={`h-2 w-2 rounded-full ${meta.dotColor}`}
                                            />
                                            <span>{st.label}</span>
                                          </span>
                                          <span className="font-medium text-slate-500 tabular-nums">
                                            {st.percent}%
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </th>
                          <th className="w-[14%] px-3 py-3.5">
                            Profile &amp; Resume
                          </th>
                          <th className="w-[14%] py-3.5 pr-5 pl-3 text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {items.map((cand) => {
                          const d = detailMap.get(cand.profile_id);
                          const atsEntry = candidateAtsMap.get(cand.profile_id);
                          const furthestStage = atsEntry
                            ? getStageProgressMeta(atsEntry.furthestApp.status)
                            : null;
                          const isExpanded = Boolean(
                            expandedIds[cand.profile_id]
                          );
                          const latestExp = d?.experiences?.[0];
                          const latestEdu = d?.educations?.[0];
                          const roleTitle =
                            d?.latest_job_title || latestExp?.job_title;
                          const employerName =
                            d?.latest_employer || latestExp?.company_name;
                          const ctcText = d
                            ? formatCtcRange(
                                d.expected_annual_ctc_min,
                                d.expected_annual_ctc_max
                              )
                            : "Loading...";

                          return (
                            <React.Fragment key={cand.profile_id}>
                              <tr
                                onClick={() => toggleExpandRow(cand.profile_id)}
                                className={`cursor-pointer transition-colors duration-150 ${
                                  isExpanded
                                    ? "bg-[#FBF7F0]/75"
                                    : "hover:bg-[#FBF7F0]/45"
                                }`}
                              >
                                {/* 1. Candidate & Contact */}
                                <td className="py-3.5 pr-3 pl-5 align-middle">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate text-sm font-semibold text-[#041E42]">
                                      {cand.full_name}
                                    </p>
                                    {cand.is_verified && (
                                      <ShieldCheck
                                        aria-label="Verified contact"
                                        className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                                      />
                                    )}
                                  </div>
                                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                    {cand.email}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                    {cand.phone && <span>{cand.phone}</span>}
                                    {cand.current_city && (
                                      <span className="inline-flex items-center gap-0.5">
                                        <MapPin className="h-3 w-3 text-[#B28336]" />
                                        <span>{cand.current_city}</span>
                                      </span>
                                    )}
                                  </div>
                                </td>

                                {/* 2. Current Role & Education */}
                                <td className="px-3 py-3.5 align-middle">
                                  <p className="font-semibold text-[#041E42]">
                                    {cand.total_experience_label}{" "}
                                    <span className="font-normal text-slate-500">
                                      (
                                      {cand.experience_mode === "FRESHER"
                                        ? "Fresher"
                                        : "Experienced"}
                                      )
                                    </span>
                                  </p>
                                  {roleTitle || employerName ? (
                                    <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-700">
                                      {roleTitle || "Role"}
                                      {employerName ? ` @ ${employerName}` : ""}
                                    </p>
                                  ) : (
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                      {d?.current_employment_status
                                        ? d.current_employment_status.replaceAll(
                                            "_",
                                            " "
                                          )
                                        : "No employer listed"}
                                    </p>
                                  )}
                                  {latestEdu && (
                                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                      {latestEdu.qualification} ·{" "}
                                      {latestEdu.institution}
                                    </p>
                                  )}
                                </td>

                                {/* 3. CTC, Notice & Work Mode */}
                                <td className="px-3 py-3.5 align-middle">
                                  <p className="inline-flex items-center gap-1 font-semibold text-[#041E42]">
                                    <IndianRupee className="h-3 w-3 shrink-0 text-[#B28336]" />
                                    <span>{ctcText}</span>
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-600">
                                    Notice: {formatAvailability(d)}
                                  </p>
                                  {d?.work_mode && (
                                    <span className="mt-1 inline-block rounded-md border border-slate-200 bg-[#F6F7F9] px-2 py-0.5 text-[10px] font-medium text-slate-700">
                                      {d.work_mode.replaceAll("_", " ")}
                                    </span>
                                  )}
                                </td>

                                {/* 4. Wired ATS Application Progression Bar */}
                                <td className="px-3 py-3.5 align-middle">
                                  {atsEntry && furthestStage ? (
                                    <div
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedApplicationId(
                                          atsEntry.furthestApp.application_id
                                        );
                                      }}
                                      title="Click to inspect furthest ATS application"
                                      className="group rounded-xl border border-slate-200/80 bg-[#F6F7F9]/75 p-2 transition-colors hover:border-[#C69749] hover:bg-white"
                                    >
                                      <div className="flex items-center justify-between gap-1.5">
                                        <span
                                          className={`truncate rounded-full border px-2 py-0.5 text-[10px] font-semibold ${furthestStage.badgeClass}`}
                                        >
                                          {furthestStage.label}
                                        </span>
                                        <span className="shrink-0 text-[10px] font-semibold text-[#041E42] tabular-nums">
                                          {atsEntry.applications.length}{" "}
                                          {atsEntry.applications.length === 1
                                            ? "job"
                                            : "jobs"}
                                        </span>
                                      </div>

                                      <div
                                        className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${furthestStage.trackColor}`}
                                      >
                                        <div
                                          style={{
                                            width: `${furthestStage.percent}%`,
                                          }}
                                          className={`h-full rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${furthestStage.barColor}`}
                                        />
                                      </div>

                                      <p className="mt-1 truncate text-[10px] text-slate-500">
                                        {atsEntry.furthestApp.job_title} ·{" "}
                                        {atsEntry.avgFitScore}% avg fit
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="rounded-xl border border-dashed border-slate-200 px-2.5 py-2 text-[11px] text-slate-400">
                                      No applications yet
                                    </div>
                                  )}
                                </td>

                                {/* 5. Profile Completeness & Resume */}
                                <td className="px-3 py-3.5 align-middle">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                        cand.profile_status === "ACTIVE"
                                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                          : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                                      }`}
                                    >
                                      {cand.profile_status}
                                    </span>
                                    {cand.account_status === "SUSPENDED" && (
                                      <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                        SUSPENDED
                                      </span>
                                    )}
                                  </div>

                                  <p className="mt-1.5 text-[11px] text-slate-600">
                                    Profile:{" "}
                                    <strong className="text-[#041E42]">
                                      {cand.completeness_score}%
                                    </strong>{" "}
                                    · CV:{" "}
                                    <strong className="text-[#041E42]">
                                      {cand.has_cv
                                        ? cand.cv_quality_score != null
                                          ? `${cand.cv_quality_score}/10`
                                          : "Yes"
                                        : "No"}
                                    </strong>
                                  </p>
                                </td>

                                {/* 6. Aligned Actions */}
                                <td
                                  onClick={(e) => e.stopPropagation()}
                                  className="py-3.5 pr-5 pl-3 text-right align-middle"
                                >
                                  <div className="inline-flex flex-col items-end gap-1.5">
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          triggerCandidateModal(
                                            cand.profile_id,
                                            "overview"
                                          )
                                        }
                                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#041E42] px-2.5 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98]"
                                      >
                                        <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                                        <span>Full Profile</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          toggleExpandRow(cand.profile_id)
                                        }
                                        aria-label="Toggle inline profile and ATS breakdown"
                                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-[#F6F7F9] text-[#041E42] transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0]"
                                      >
                                        {isExpanded ? (
                                          <ChevronUp className="h-3.5 w-3.5" />
                                        ) : (
                                          <ChevronDown className="h-3.5 w-3.5" />
                                        )}
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (atsEntry?.furthestApp) {
                                          setSelectedApplicationId(
                                            atsEntry.furthestApp.application_id
                                          );
                                        } else {
                                          triggerCandidateModal(
                                            cand.profile_id,
                                            "ats_governance"
                                          );
                                        }
                                      }}
                                      className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#C69749] bg-white px-2.5 py-1 text-[11px] font-medium text-[#9A6F26] transition-all duration-150 hover:bg-[#FBF7F0] active:scale-[0.98]"
                                    >
                                      <Briefcase className="h-3 w-3" />
                                      <span>
                                        {atsEntry
                                          ? `Audit ATS (${atsEntry.applications.length})`
                                          : "Governance"}
                                      </span>
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {/* Expandable Complete Candidate Profile + Live ATS Applications Strip */}
                              {isExpanded && (
                                <tr className="bg-[#F6F7F9]/70">
                                  <td colSpan={6} className="px-6 py-4">
                                    {!d ? (
                                      <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                                        <Loader2 className="h-4 w-4 animate-spin text-[#B28336]" />
                                        <span>
                                          Loading complete candidate record...
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] space-y-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                                        {/* Bio & External Links */}
                                        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-start">
                                          <div className="space-y-1">
                                            <p className="text-xs font-semibold text-[#041E42]">
                                              {d.headline ||
                                                "Candidate Profile Summary"}
                                              {d.date_of_birth
                                                ? ` · DOB: ${d.date_of_birth}`
                                                : ""}
                                            </p>
                                            {d.about_me && (
                                              <p className="max-w-3xl text-xs leading-relaxed text-slate-600">
                                                {d.about_me}
                                              </p>
                                            )}
                                          </div>
                                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                                            {d.linkedin_url && (
                                              <a
                                                href={d.linkedin_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 text-[11px] font-medium text-[#041E42] hover:border-[#C69749]"
                                              >
                                                <span>LinkedIn</span>
                                                <ExternalLink className="h-3 w-3 text-[#B28336]" />
                                              </a>
                                            )}
                                            {d.portfolio_github_url && (
                                              <a
                                                href={d.portfolio_github_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 text-[11px] font-medium text-[#041E42] hover:border-[#C69749]"
                                              >
                                                <span>Portfolio / GitHub</span>
                                                <ExternalLink className="h-3 w-3 text-[#B28336]" />
                                              </a>
                                            )}
                                            {d.cv_signed_view_url && (
                                              <a
                                                href={d.cv_signed_view_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 rounded-lg bg-[#041E42] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0A2E5C]"
                                              >
                                                <FileText className="h-3 w-3 text-[#C69749]" />
                                                <span>Open Resume</span>
                                              </a>
                                            )}
                                          </div>
                                        </div>

                                        {/* Wired ATS Applications Strip Inside Expanded Drawer */}
                                        <div className="rounded-xl border border-slate-200/90 bg-[#F6F7F9]/70 p-3">
                                          <div className="flex items-center justify-between">
                                            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
                                              <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                                              <span>
                                                ATS Applications &amp; Stage
                                                Governance (
                                                {atsEntry?.applications.length ??
                                                  0}
                                                )
                                              </span>
                                            </p>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                triggerCandidateModal(
                                                  cand.profile_id,
                                                  "ats_governance"
                                                )
                                              }
                                              className="cursor-pointer text-[11px] font-semibold text-[#9A6F26] hover:text-[#041E42]"
                                            >
                                              Account &amp; Profile Controls →
                                            </button>
                                          </div>

                                          {!atsEntry ||
                                          atsEntry.applications.length === 0 ? (
                                            <p className="mt-2 text-xs text-slate-500">
                                              Candidate has not applied to any
                                              jobs yet.
                                            </p>
                                          ) : (
                                            <div className="mt-2.5 grid grid-cols-1 gap-2 md:grid-cols-2">
                                              {atsEntry.applications.map(
                                                (app) => {
                                                  const st =
                                                    getStageProgressMeta(
                                                      app.status
                                                    );
                                                  return (
                                                    <div
                                                      key={app.application_id}
                                                      onClick={() =>
                                                        setSelectedApplicationId(
                                                          app.application_id
                                                        )
                                                      }
                                                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 transition-all hover:border-[#C69749]"
                                                    >
                                                      <div className="flex items-center justify-between gap-2">
                                                        <p className="truncate text-xs font-semibold text-[#041E42]">
                                                          {app.job_title}
                                                        </p>
                                                        <span
                                                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                                                        >
                                                          {st.label} (
                                                          {st.percent}%)
                                                        </span>
                                                      </div>
                                                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                                        {app.company_name} ·{" "}
                                                        {app.ai_match_score}%
                                                        Fit
                                                      </p>
                                                      <div
                                                        className={`mt-1.5 h-1.5 w-full overflow-hidden rounded-full ${st.trackColor}`}
                                                      >
                                                        <div
                                                          style={{
                                                            width: `${st.percent}%`,
                                                          }}
                                                          className={`h-full rounded-full ${st.barColor}`}
                                                        />
                                                      </div>
                                                    </div>
                                                  );
                                                }
                                              )}
                                            </div>
                                          )}
                                        </div>

                                        {/* 3-Column Career, Education & Preferences Breakdown */}
                                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                                          {/* Work Experience */}
                                          <div className="space-y-2 rounded-xl border border-slate-100 bg-[#F6F7F9]/60 p-3">
                                            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                              <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                                              <span>
                                                Work Experience (
                                                {d.experiences.length})
                                              </span>
                                            </p>
                                            {d.experiences.length === 0 ? (
                                              <p className="text-xs text-slate-400">
                                                No work experience listed.
                                              </p>
                                            ) : (
                                              <div className="space-y-2">
                                                {d.experiences.map((ex) => (
                                                  <div
                                                    key={ex.id}
                                                    className="rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs"
                                                  >
                                                    <p className="font-semibold text-[#041E42]">
                                                      {ex.job_title}
                                                    </p>
                                                    <p className="text-slate-700">
                                                      {ex.company_name} ·{" "}
                                                      <span className="text-slate-500">
                                                        {(
                                                          ex.employment_type ||
                                                          "FULL_TIME"
                                                        ).replaceAll("_", " ")}
                                                      </span>
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                                      {formatMonthYear(
                                                        ex.start_month,
                                                        ex.start_year
                                                      )}{" "}
                                                      –{" "}
                                                      {ex.is_current
                                                        ? "Present"
                                                        : formatMonthYear(
                                                            ex.end_month,
                                                            ex.end_year
                                                          )}
                                                      {ex.salary_amount != null
                                                        ? ` · ₹${ex.salary_amount.toLocaleString(
                                                            "en-IN"
                                                          )}`
                                                        : ""}
                                                    </p>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>

                                          {/* Education, Certifications & Projects */}
                                          <div className="space-y-2.5 rounded-xl border border-slate-100 bg-[#F6F7F9]/60 p-3">
                                            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                              <GraduationCap className="h-3.5 w-3.5 text-[#B28336]" />
                                              <span>
                                                Education ({d.educations.length}
                                                )
                                              </span>
                                            </p>
                                            {d.educations.length === 0 ? (
                                              <p className="text-xs text-slate-400">
                                                No education added.
                                              </p>
                                            ) : (
                                              <div className="space-y-1.5">
                                                {d.educations.map((ed) => (
                                                  <div
                                                    key={ed.id}
                                                    className="rounded-lg border border-slate-200/80 bg-white p-2 text-xs"
                                                  >
                                                    <p className="font-semibold text-[#041E42]">
                                                      {ed.qualification}
                                                      {ed.field_of_study
                                                        ? ` (${ed.field_of_study})`
                                                        : ""}
                                                    </p>
                                                    <p className="text-[11px] text-slate-600">
                                                      {ed.institution}
                                                      {ed.graduation_year
                                                        ? ` · ${ed.graduation_year}`
                                                        : ""}
                                                    </p>
                                                  </div>
                                                ))}
                                              </div>
                                            )}

                                            {d.certifications.length > 0 && (
                                              <div className="pt-1">
                                                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#041E42]">
                                                  <Award className="h-3.5 w-3.5 text-[#B28336]" />
                                                  <span>
                                                    Certifications (
                                                    {d.certifications.length})
                                                  </span>
                                                </p>
                                                <p className="mt-1 text-[11px] text-slate-600">
                                                  {d.certifications
                                                    .map(
                                                      (c) =>
                                                        c.certification_name
                                                    )
                                                    .join(" · ")}
                                                </p>
                                              </div>
                                            )}

                                            {d.projects.length > 0 && (
                                              <div className="pt-1">
                                                <p className="flex items-center gap-1 text-[11px] font-semibold text-[#041E42]">
                                                  <FolderGit2 className="h-3.5 w-3.5 text-[#B28336]" />
                                                  <span>
                                                    Projects (
                                                    {d.projects.length})
                                                  </span>
                                                </p>
                                                <p className="mt-1 text-[11px] text-slate-600">
                                                  {d.projects
                                                    .map((p) => p.project_name)
                                                    .join(" · ")}
                                                </p>
                                              </div>
                                            )}
                                          </div>

                                          {/* Preferences & Skills */}
                                          <div className="space-y-2.5 rounded-xl border border-slate-100 bg-[#F6F7F9]/60 p-3">
                                            <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                              Preferences &amp; All Skills
                                            </p>
                                            <div className="space-y-1 text-xs text-slate-600">
                                              <p>
                                                <strong className="text-[#041E42]">
                                                  Preferred Roles:
                                                </strong>{" "}
                                                {d.preferred_job_roles.join(
                                                  ", "
                                                ) || "Any"}
                                              </p>
                                              <p>
                                                <strong className="text-[#041E42]">
                                                  Preferred Cities:
                                                </strong>{" "}
                                                {d.preferred_work_locations.join(
                                                  ", "
                                                ) || "Any"}
                                              </p>
                                            </div>

                                            <div className="flex flex-wrap gap-1 pt-1">
                                              {d.skills.map((sk) => (
                                                <span
                                                  key={sk.id}
                                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                                    sk.is_pinned
                                                      ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                                                      : "border-slate-200 bg-white text-slate-700"
                                                  }`}
                                                >
                                                  {sk.canonical_name ||
                                                    sk.raw_name}
                                                </span>
                                              ))}
                                            </div>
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
                </div>

                {/* Mobile & Tablet Adaptive Cards with ATS Progression Bar */}
                <div className="space-y-3 lg:hidden">
                  {items.map((cand) => {
                    const d = detailMap.get(cand.profile_id);
                    const atsEntry = candidateAtsMap.get(cand.profile_id);
                    const furthestStage = atsEntry
                      ? getStageProgressMeta(atsEntry.furthestApp.status)
                      : null;
                    const isExpanded = Boolean(expandedIds[cand.profile_id]);
                    const ctcText = d
                      ? formatCtcRange(
                          d.expected_annual_ctc_min,
                          d.expected_annual_ctc_max
                        )
                      : "—";

                    return (
                      <article
                        key={cand.profile_id}
                        className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:border-[#C69749]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-sm font-semibold text-[#041E42]">
                                {cand.full_name}
                              </h3>
                              {cand.is_verified && (
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              )}
                            </div>
                            <p className="truncate text-xs text-slate-500">
                              {cand.email}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              cand.profile_status === "ACTIVE"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                            }`}
                          >
                            {cand.profile_status}
                          </span>
                        </div>

                        {/* Wired ATS Progression Bar on Mobile Card */}
                        {atsEntry && furthestStage && (
                          <div
                            onClick={() =>
                              setSelectedApplicationId(
                                atsEntry.furthestApp.application_id
                              )
                            }
                            className="mt-2.5 cursor-pointer rounded-xl border border-slate-200 bg-[#F6F7F9]/80 p-2.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${furthestStage.badgeClass}`}
                              >
                                {furthestStage.label} ({furthestStage.percent}%)
                              </span>
                              <span className="font-semibold text-[#041E42]">
                                {atsEntry.applications.length}{" "}
                                {atsEntry.applications.length === 1
                                  ? "job"
                                  : "jobs"}
                              </span>
                            </div>
                            <div
                              className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${furthestStage.trackColor}`}
                            >
                              <div
                                style={{ width: `${furthestStage.percent}%` }}
                                className={`h-full rounded-full ${furthestStage.barColor}`}
                              />
                            </div>
                          </div>
                        )}

                        <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-[#F6F7F9]/80 p-2.5 text-xs">
                          <div>
                            <p className="text-[10px] font-medium text-slate-500">
                              Experience &amp; City
                            </p>
                            <p className="font-semibold text-[#041E42]">
                              {cand.total_experience_label}
                              {cand.current_city
                                ? ` · ${cand.current_city}`
                                : ""}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-medium text-slate-500">
                              Expected CTC
                            </p>
                            <p className="font-semibold text-[#041E42]">
                              {ctcText}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              triggerCandidateModal(cand.profile_id, "overview")
                            }
                            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#041E42] py-2 text-xs font-medium text-white transition-transform active:scale-[0.98]"
                          >
                            <Eye className="h-3.5 w-3.5 text-[#C69749]" />
                            <span>Profile</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (atsEntry?.furthestApp) {
                                setSelectedApplicationId(
                                  atsEntry.furthestApp.application_id
                                );
                              } else {
                                triggerCandidateModal(
                                  cand.profile_id,
                                  "ats_governance"
                                );
                              }
                            }}
                            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#C69749] bg-[#FBF7F0] py-2 text-xs font-medium text-[#9A6F26] transition-transform active:scale-[0.98]"
                          >
                            <Briefcase className="h-3.5 w-3.5" />
                            <span>
                              {atsEntry
                                ? `ATS (${atsEntry.applications.length})`
                                : "Governance"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleExpandRow(cand.profile_id)}
                            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 bg-[#F6F7F9] py-2 text-xs font-medium text-[#041E42]"
                          >
                            <span>{isExpanded ? "Less" : "More"}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {/* Sub-Screen 2: Jobs & ATS Pipeline (Wired Directly to Live Applications + Override Modal) */}
        {subScreen === "ats_jobs" && (
          <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                Candidate Job Applications &amp; ATS Governance
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Inspect live job applications per candidate, track stage
                progression bars, and audit or override any application stage.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {items.map((cand) => {
                const atsEntry = candidateAtsMap.get(cand.profile_id);
                const furthestStage = atsEntry
                  ? getStageProgressMeta(atsEntry.furthestApp.status)
                  : null;

                return (
                  <div
                    key={cand.profile_id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-[#F6F7F9]/60 p-4 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {cand.full_name}
                        </p>
                        <span className="shrink-0 rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                          {atsEntry?.applications.length ?? 0} applied
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {cand.email} · {cand.total_experience_label}
                      </p>

                      {atsEntry && furthestStage ? (
                        <div className="mt-3 space-y-2">
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-medium text-slate-600">
                                Furthest Stage:
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${furthestStage.badgeClass}`}
                              >
                                {furthestStage.label} ({furthestStage.percent}%)
                              </span>
                            </div>
                            <div
                              className={`mt-1.5 h-2 w-full overflow-hidden rounded-full ${furthestStage.trackColor}`}
                            >
                              <div
                                style={{ width: `${furthestStage.percent}%` }}
                                className={`h-full rounded-full transition-all duration-300 ${furthestStage.barColor}`}
                              />
                            </div>
                          </div>

                          <div className="divide-y divide-slate-200/70 rounded-xl border border-slate-200/80 bg-white px-2.5">
                            {atsEntry.applications.slice(0, 3).map((app) => {
                              const st = getStageProgressMeta(app.status);
                              return (
                                <div
                                  key={app.application_id}
                                  onClick={() =>
                                    setSelectedApplicationId(app.application_id)
                                  }
                                  className="flex cursor-pointer items-center justify-between gap-2 py-2 text-xs hover:text-[#9A6F26]"
                                >
                                  <span className="truncate font-medium text-[#041E42]">
                                    {app.job_title}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}
                                  >
                                    {st.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-white p-3 text-xs text-slate-400">
                          No job applications submitted yet.
                        </p>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          triggerCandidateModal(cand.profile_id, "overview")
                        }
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#041E42] hover:border-[#C69749]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#B28336]" />
                        <span>Profile</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (atsEntry?.furthestApp) {
                            setSelectedApplicationId(
                              atsEntry.furthestApp.application_id
                            );
                          } else {
                            triggerCandidateModal(
                              cand.profile_id,
                              "ats_governance"
                            );
                          }
                        }}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#041E42] px-3 py-2 text-xs font-medium text-white hover:bg-[#0A2E5C]"
                      >
                        <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                        <span>
                          {atsEntry ? "Audit Application" : "Governance"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-Screen 3: Visual Insights (Talent + ATS Funnel Distribution) */}
        {subScreen === "analytics" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <h2 className="text-base font-semibold text-[#041E42]">
                Talent Mix &amp; Profile Readiness
              </h2>
              {[
                {
                  label: "Active Profiles",
                  value: activeProfiles,
                  total: Math.max(1, items.length),
                  barClass: "bg-emerald-600",
                },
                {
                  label: "Resumes Uploaded",
                  value: withCvCount,
                  total: Math.max(1, items.length),
                  barClass: "bg-[#041E42]",
                },
                {
                  label: "High Completeness (75%+)",
                  value: highCompleteCount,
                  total: Math.max(1, items.length),
                  barClass: "bg-[#C69749]",
                },
                {
                  label: "Experienced Professionals",
                  value: experiencedCount,
                  total: Math.max(1, items.length),
                  barClass: "bg-sky-700",
                },
                {
                  label: "Freshers",
                  value: fresherCount,
                  total: Math.max(1, items.length),
                  barClass: "bg-slate-600",
                },
              ].map((row) => {
                const pct = Math.round((row.value / row.total) * 100);
                return (
                  <div key={row.label} className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-medium text-[#041E42]">
                      <span>{row.label}</span>
                      <span>
                        {row.value} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${row.barClass}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
              <h2 className="text-base font-semibold text-[#041E42]">
                Top Candidate Locations
              </h2>
              {topCities.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No city data available yet.
                </p>
              ) : (
                topCities.map(([cityName, count]) => {
                  const pct = Math.round(
                    (count / Math.max(1, items.length)) * 100
                  );
                  return (
                    <div key={cityName} className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-medium text-[#041E42]">
                        <span>{cityName}</span>
                        <span>
                          {count} candidates ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#041E42] transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Sub-Screen 4: Styled Excel Export Centre */}
        {subScreen === "excel" && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                  Formatted Candidate &amp; ATS Governance Excel Report (.xls)
                </h2>
                <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Generates a styled corporate workbook containing{" "}
                  <strong>{items.length} filtered candidates</strong> with all
                  profile sections (<strong>Expected CTC</strong>,{" "}
                  <strong>Work Experience</strong>, <strong>Education</strong>
                  , <strong>Skills</strong>, <strong>Notice Period</strong>)
                  plus <strong>ATS Application Stage Progression</strong> and{" "}
                  <strong>Summary KPIs</strong>.
                </p>
              </div>
              <button
                type="button"
                disabled={exportingExcel || items.length === 0}
                onClick={handleExportExcel}
                className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-medium text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98] disabled:opacity-50 sm:text-sm"
              >
                {exportingExcel ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#C69749]" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[#C69749]" />
                )}
                <span>
                  {exportingExcel
                    ? "Building Workbook..."
                    : `Export ${items.length} Full Profiles`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Candidate Full Profile & Governance Modal */}
      {!onOpenDossier && (
        <CandidateDossierModal
          profileId={localProfileId}
          initialTab={localDossierTab}
          onClose={() => setLocalProfileId(null)}
          onNotify={notify}
        />
      )}

      {/* Application Governance Audit & Stage Override Modal */}
      <ApplicationDetailModal
        applicationId={selectedApplicationId}
        onClose={() => setSelectedApplicationId(null)}
        onOpenCandidateDossier={(pid) =>
          triggerCandidateModal(pid, "overview")
        }
        onNotify={notify}
      />
    </div>
  );
}