"use client";

import { EmployerShell } from "@/components/shared/employer-shell";
import { ReportGeneratorWorkspace } from "@/components/shared/report-generator-workspace";

export default function EmployerReportsPage() {
  return (
    <EmployerShell>
      <ReportGeneratorWorkspace audience="EMPLOYER" />
    </EmployerShell>
  );
}