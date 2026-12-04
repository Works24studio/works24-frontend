"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { GlassSubnavBar } from "@/components/admin/governance/glass-subnav-bar";
import { OrgDirectoryScreen } from "@/components/admin/governance/org-directory-screen";
import { CompanyJobsScreen } from "@/components/admin/governance/company-jobs-screen";
import { JobModerationScreen } from "@/components/admin/governance/job-moderation-screen";
import { ResdexDirectoryScreen } from "@/components/admin/governance/resdex-directory-screen";
import { GovernanceAnalyticsScreen } from "@/components/admin/governance/governance-analytics-screen";
import { adminGovernanceApi } from "@/lib/api/admin-governance";
import type { GovernanceSubScreenKey } from "@/types/admin-governance";

export function GovernanceCommandCentre({
  defaultScreen = "organizations",
}: {
  defaultScreen?: GovernanceSubScreenKey;
}) {
  const [activeTab, setActiveTab] =
    useState<GovernanceSubScreenKey>(defaultScreen);
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [companyJobsFilterId, setCompanyJobsFilterId] = useState<string | null>(
    null
  );
  const [moderationInspectJobId, setModerationInspectJobId] = useState<
    string | null
  >(null);

  const pendingOrgsQuery = useQuery({
    queryKey: ["admin-pending-orgs-badge"],
    queryFn: () =>
      adminGovernanceApi.listEmployers({
        verification_status: "PENDING",
        limit: 1,
      }),
  });

  const jobTelemetryQuery = useQuery({
    queryKey: ["admin-jobs-telemetry"],
    queryFn: adminGovernanceApi.getJobTelemetry,
  });

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        <GlassSubnavBar
          activeTab={activeTab}
          onSelect={(tab) => setActiveTab(tab)}
          tabs={[
            {
              key: "organizations",
              label: "1. Organisations & Clients",
              shortLabel: "Orgs",
              badge: pendingOrgsQuery.data?.total ?? 0,
            },
            {
              key: "company-jobs",
              label: "2. Jobs by Companies",
              shortLabel: "Company Jobs",
            },
            {
              key: "job-moderation",
              label: "3. Job Moderation Queue",
              shortLabel: "Moderation",
              badge: jobTelemetryQuery.data?.pending_review_count ?? 0,
            },
            {
              key: "resdex",
              label: "4. Resdex Database",
              shortLabel: "Resdex",
            },
            {
              key: "analytics",
              label: "5. Graphical Analysis",
              shortLabel: "Analytics",
            },
          ]}
        />

        <div
          key={activeTab}
          className="animate-[fadeIn_260ms_ease-out] transition-all duration-300"
        >
          {activeTab === "organizations" && (
            <OrgDirectoryScreen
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
              onClearCompanyFilter={() => setCompanyJobsFilterId(null)}
              onInspectJobForModeration={(jobId) => {
                setModerationInspectJobId(jobId);
                setActiveTab("job-moderation");
              }}
            />
          )}

          {activeTab === "job-moderation" && (
            <JobModerationScreen
              initialInspectJobId={moderationInspectJobId}
              onToast={setToast}
            />
          )}

          {activeTab === "resdex" && (
            <ResdexDirectoryScreen onToast={setToast} />
          )}

          {activeTab === "analytics" && <GovernanceAnalyticsScreen />}
        </div>
      </div>
    </AdminShell>
  );
}