"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, FileCheck2, UserCheck, Users } from "lucide-react";
import type { SideToastState } from "@/components/shared/side-toast";
import { CandidatesDirectoryTab } from "@/components/admin/users/candidates-directory.tab";
import { AtsApplicationTrackerTab } from "@/components/admin/users/ats-application-tracker-tab";
import { CvIntelligenceTab } from "@/components/admin/users/cv-intelligence-tab";
import { AllUsersDirectoryTab } from "@/components/admin/users/all-users-directory-tab";
import {
  CandidateDossierModal,
  type CandidateDossierTabKey,
} from "@/components/admin/users/candidate-dossier-modal";

type UsersSubScreenKey =
  | "candidates"
  | "ats-tracker"
  | "cv-intelligence"
  | "all-users";

interface UsersCommandCentreProps {
  onNotify: (toast: SideToastState) => void;
}

function resolveTabFromQuery(tabParam: string | null): UsersSubScreenKey {
  if (tabParam === "applications" || tabParam === "ats-tracker") {
    return "ats-tracker";
  }
  if (tabParam === "resumes" || tabParam === "cv-intelligence") {
    return "cv-intelligence";
  }
  if (tabParam === "all-users") {
    return "all-users";
  }
  return "candidates";
}

function UsersCommandCentreInner({ onNotify }: UsersCommandCentreProps) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const stageParam = searchParams.get("stage") ?? "";

  const [activeTab, setActiveTab] = useState<UsersSubScreenKey>(() =>
    resolveTabFromQuery(tabParam)
  );
  const [dossierProfileId, setDossierProfileId] = useState<string | null>(
    null
  );
  const [dossierTab, setDossierTab] =
    useState<CandidateDossierTabKey>("overview");

  useEffect(() => {
    setActiveTab(resolveTabFromQuery(tabParam));
  }, [tabParam]);

  const openDossier = (
    profileId: string,
    tab: CandidateDossierTabKey = "overview"
  ) => {
    setDossierProfileId(profileId);
    setDossierTab(tab);
  };

  return (
    <div className="space-y-5">
      {/* Sub-Screen Switcher */}
      <div className="sticky top-18 z-20 rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-sm backdrop-blur-md">
        <div className="flex gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible">
          {[
            {
              key: "candidates" as const,
              label: "Candidates & Resumes",
              shortLabel: "Candidates",
              icon: UserCheck,
            },
            {
              key: "ats-tracker" as const,
              label: "Applications & Interviews",
              shortLabel: "Applications",
              icon: Briefcase,
            },
            {
              key: "cv-intelligence" as const,
              label: "Resume Database",
              shortLabel: "Resumes",
              icon: FileCheck2,
            },
            {
              key: "all-users" as const,
              label: "All Platform Accounts",
              shortLabel: "All Users",
              icon: Users,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                    : "text-slate-700 hover:bg-[#F6F7F9] hover:text-[#041E42]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    active ? "text-[#C69749]" : "text-slate-500"
                  }`}
                />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-Screen */}
      <div
        key={activeTab}
        className="animate-[fadeSlideUp_240ms_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        {activeTab === "candidates" && (
          <CandidatesDirectoryTab
            onOpenDossier={openDossier}
            onNotify={onNotify}
          />
        )}

        {activeTab === "ats-tracker" && (
          <AtsApplicationTrackerTab
            initialStatusFilter={stageParam}
            onOpenCandidateDossier={(pid) => openDossier(pid, "ats_governance")}
            onNotify={onNotify}
          />
        )}

        {activeTab === "cv-intelligence" && (
          <CvIntelligenceTab
            onOpenCandidateResume={(pid) => openDossier(pid, "cv_ai")}
            onToast={onNotify}
          />
        )}

        {activeTab === "all-users" && <AllUsersDirectoryTab onToast={onNotify} />}
      </div>

      {/* Candidate Full Profile Pop-Up */}
      <CandidateDossierModal
        profileId={dossierProfileId}
        initialTab={dossierTab}
        onClose={() => setDossierProfileId(null)}
        onNotify={onNotify}
      />
    </div>
  );
}

export function UsersCommandCentre(props: UsersCommandCentreProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-14 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <UsersCommandCentreInner {...props} />
    </Suspense>
  );
}