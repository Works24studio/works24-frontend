"use client";

import { CandidateShell } from "@/components/shared/candidate-shell";
import { ReportGeneratorWorkspace } from "@/components/shared/report-generator-workspace";

export default function CandidateReportsPage() {
  return (
    <CandidateShell>
      <ReportGeneratorWorkspace audience="CANDIDATE" />
    </CandidateShell>
  );
}