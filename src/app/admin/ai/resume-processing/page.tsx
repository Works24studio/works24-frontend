"use client";

import { useState } from "react";
import { FileCheck2 } from "lucide-react";
import { AdminShell } from "@/components/shared/admin-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { CvIntelligenceTab } from "@/components/admin/users/cv-intelligence-tab";
import { CandidateDossierModal } from "@/components/admin/users/candidate-dossier-modal";

export default function AdminResumeProcessingPage() {
  const [dossierProfileId, setDossierProfileId] = useState<string | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  return (
    <AdminShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="mx-auto w-full max-w-[1440px] space-y-5">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>AI Management</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Resume Processing
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Monitor uploaded resumes, identify unreadable PDFs, inspect parsed
            candidate data, and trigger resume re-checks.
          </p>
        </section>

        <CvIntelligenceTab
          onOpenCandidateResume={(pid) => setDossierProfileId(pid)}
          onToast={setToast}
        />
      </div>

      <CandidateDossierModal
        profileId={dossierProfileId}
        initialTab="cv_ai"
        onClose={() => setDossierProfileId(null)}
        onNotify={setToast}
      />
    </AdminShell>
  );
}