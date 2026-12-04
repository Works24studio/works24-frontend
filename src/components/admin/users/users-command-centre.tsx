"use client";

import { useState } from "react";
import { FileCheck2, UserCheck, Users } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { CandidatesDirectoryTab } from "@/components/admin/users/candidates-directory.tab";
import { CvIntelligenceTab } from "@/components/admin/users/cv-intelligence-tab";
import { AllUsersDirectoryTab } from "@/components/admin/users/all-users-directory-tab";
import { CandidateDossierModal } from "@/components/admin/users/candidate-dossier-modal";
import type { UsersSubScreenKey } from "@/types/admin-users-governance";

export function UsersCommandCentre() {
  const [activeTab, setActiveTab] = useState<UsersSubScreenKey>("candidates");
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [dossierProfileId, setDossierProfileId] = useState<string | null>(null);
  const [dossierTab, setDossierTab] = useState<
    "overview" | "career" | "resume" | "governance"
  >("overview");

  const openDossier = (
    profileId: string,
    tab: "overview" | "career" | "resume" | "governance" = "overview"
  ) => {
    setDossierProfileId(profileId);
    setDossierTab(tab);
  };

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {/* Horizontal Frosted Glass Sub-Menu */}
        <div className="sticky top-18 z-20 rounded-2xl border border-white/80 bg-white/80 p-1.5 shadow-md shadow-slate-900/5 backdrop-blur-xl">
          <div className="flex snap-x snap-mandatory gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible">
            {[
              {
                key: "candidates" as const,
                label: "1. Candidates & Resumes",
                shortLabel: "Candidates",
                icon: UserCheck,
              },
              {
                key: "cv-intelligence" as const,
                label: "2. CV Intelligence & AI Sync",
                shortLabel: "CV AI",
                icon: FileCheck2,
              },
              {
                key: "all-users" as const,
                label: "3. All Platform Accounts",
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
                  className={`flex shrink-0 snap-start cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition-all duration-250 ${
                    active
                      ? "bg-[#041E42] text-white shadow-md shadow-[#041E42]/20"
                      : "text-slate-700 hover:bg-white/90 hover:text-[#041E42]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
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

        <div
          key={activeTab}
          className="animate-[fadeIn_240ms_ease-out]"
        >
          {activeTab === "candidates" && (
            <CandidatesDirectoryTab
              onOpenDossier={openDossier}
              onToast={setToast}
            />
          )}

          {activeTab === "cv-intelligence" && (
            <CvIntelligenceTab
              onOpenCandidateResume={(pid) => openDossier(pid, "resume")}
              onToast={setToast}
            />
          )}

          {activeTab === "all-users" && (
            <AllUsersDirectoryTab onToast={setToast} />
          )}
        </div>
      </div>

      {/* Compact 4-Tab Candidate & Resume Pop-Up */}
      <CandidateDossierModal
        profileId={dossierProfileId}
        initialTab={dossierTab}
        onClose={() => setDossierProfileId(null)}
        onToast={setToast}
      />
    </AdminShell>
  );
}