"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { GovernanceSubnavBar } from "@/components/admin/governance/governance-subnav-bar";
import { OrgDirectoryScreen } from "@/components/admin/governance/org-directory-screen";
import { CompanyJobsScreen } from "@/components/admin/governance/company-jobs-screen";
import { JobModerationScreen } from "@/components/admin/governance/job-moderation-screen";
import { TalentSearchScreen } from "@/components/admin/governance/talent-search-screen";
import { GovernanceAnalyticsScreen } from "@/components/admin/governance/governance-analytics-screen";
import {
  CandidateDossierModal,
  type CandidateDossierTabKey,
} from "@/components/admin/users/candidate-dossier-modal";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import type {
  AdminJobStatusFilter,
  GovernanceSubScreenKey,
} from "@/types/admin-governance";

function resolveOrgTypeFilter(
  rawType: string | null
): "ALL" | "DIRECT_EMPLOYER" | "RECRUITMENT_AGENCY" {
  if (rawType === "DIRECT_EMPLOYER" || rawType === "RECRUITMENT_AGENCY") {
    return rawType;
  }
  return "ALL";
}

function resolveJobQueueFilter(rawStatus: string | null): AdminJobStatusFilter {
  const validStatuses: AdminJobStatusFilter[] = [
    "ALL",
    "PENDING_REVIEW",
    "PUBLISHED",
    "DRAFT",
    "REJECTED",
    "PAUSED",
    "CLOSED",
    "SUSPENDED",
  ];
  if (rawStatus && validStatuses.includes(rawStatus as AdminJobStatusFilter)) {
    return rawStatus as AdminJobStatusFilter;
  }
  return "PENDING_REVIEW";
}

function GovernanceCommandCentreInner({
  defaultScreen = "organizations",
}: {
  defaultScreen?: GovernanceSubScreenKey;
}) {
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type");
  const statusParam = searchParams.get("status");

  const [activeTab, setActiveTab] =
    useState<GovernanceSubScreenKey>(defaultScreen);
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [companyJobsFilterId, setCompanyJobsFilterId] = useState<string | null>(
    null
  );
  const [moderationInspectJobId, setModerationInspectJobId] = useState<
    string | null
  >(null);
  const [candidateModalId, setCandidateModalId] = useState<string | null>(null);
  const [candidateModalTab, setCandidateModalTab] =
    useState<CandidateDossierTabKey>("overview");

  useEffect(() => {
    setActiveTab(defaultScreen);
  }, [defaultScreen]);

  const pendingOrgsQuery = useQuery({
    queryKey: ["admin-pending-orgs-badge"],
    queryFn: () =>
      adminGovernanceApi.listEmployers({
        verification_status: "PENDING",
        limit: 1,
      }),
    refetchInterval: 45_000,
  });

  const jobTelemetryQuery = useQuery({
    queryKey: ["admin-jobs-telemetry"],
    queryFn: adminGovernanceApi.getJobTelemetry,
    refetchInterval: 45_000,
  });

  const openCandidateProfile = (
    profileId: string,
    tab: CandidateDossierTabKey = "overview"
  ) => {
    setCandidateModalId(profileId);
    setCandidateModalTab(tab);
  };

  const initialOrgType = resolveOrgTypeFilter(typeParam);
  const initialJobQueue = resolveJobQueueFilter(statusParam);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        {/* Solid Executive Header */}
        <section className="flex flex-col gap-2 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
              Employer, Job &amp; Talent Governance
            </span>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
              Organisations, Vacancies &amp; ATS Oversight
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Verify employers and agencies, inspect posted vacancies, track
              candidate ATS pipelines, moderate listings, and search talent.
            </p>
          </div>
        </section>

        {/* Solid Horizontal Sub-Navigation */}
        <GovernanceSubnavBar
          activeTab={activeTab}
          onSelect={(tab) => setActiveTab(tab)}
          tabs={[
            {
              key: "organizations",
              label: "Employer Directory & Verifications",
              shortLabel: "Employers",
              badge: pendingOrgsQuery.data?.total ?? 0,
            },
            {
              key: "company-jobs",
              label: "Jobs & ATS Pipeline",
              shortLabel: "Company Jobs",
            },
            {
              key: "job-moderation",
              label: "Job Moderation",
              shortLabel: "Moderation",
              badge: jobTelemetryQuery.data?.pending_review_count ?? 0,
            },
            {
              key: "resdex",
              label: "Talent Search",
              shortLabel: "Talent Search",
            },
            {
              key: "analytics",
              label: "Analytics & Insights",
              shortLabel: "Analytics",
            },
          ]}
        />

        {/* Smooth Screen Transition Stage */}
        <div
          key={activeTab}
          className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
        >
          {activeTab === "organizations" && (
            <OrgDirectoryScreen
              initialTypeFilter={initialOrgType}
              onToast={setToast}
              onJumpToCompanyJobs={(companyId) => {
                setCompanyJobsFilterId(companyId);
                setActiveTab("company-jobs");
              }}
            />
          )}

          {activeTab === "company-jobs" && (
            <CompanyJobsScreen
              selectedCompanyId={companyJobsFilterId}
              onSelectCompany={(companyId) => setCompanyJobsFilterId(companyId)}
              onClearCompanyFilter={() => setCompanyJobsFilterId(null)}
              onInspectJobForModeration={(jobId) => {
                setModerationInspectJobId(jobId);
                setActiveTab("job-moderation");
              }}
              onOpenCandidateProfile={(profileId) =>
                openCandidateProfile(profileId, "overview")
              }
              onToast={setToast}
            />
          )}

          {activeTab === "job-moderation" && (
            <JobModerationScreen
              initialQueueFilter={initialJobQueue}
              initialInspectJobId={moderationInspectJobId}
              onToast={setToast}
            />
          )}

          {activeTab === "resdex" && (
            <TalentSearchScreen
              onOpenCandidateProfile={openCandidateProfile}
              onToast={setToast}
            />
          )}

          {activeTab === "analytics" && <GovernanceAnalyticsScreen />}
        </div>
      </div>

      {/* Portal-Mounted Candidate Profile & Governance Modal */}
      <CandidateDossierModal
        profileId={candidateModalId}
        initialTab={candidateModalTab}
        onClose={() => setCandidateModalId(null)}
        onNotify={setToast}
      />
    </AdminShell>
  );
}

export function GovernanceCommandCentre({
  defaultScreen = "organizations",
}: {
  defaultScreen?: GovernanceSubScreenKey;
}) {
  return (
    <Suspense
      fallback={
        <AdminShell>
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        </AdminShell>
      }
    >
      <GovernanceCommandCentreInner defaultScreen={defaultScreen} />
    </Suspense>
  );
}