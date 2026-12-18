"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { EmployerWelcomeHeader } from "@/components/employer/employer-welcome-header";
import { EmployerKpisAndAnalytics } from "@/components/employer/employer-kpis-and-analytics";
import { EmployerTabularViews } from "@/components/employer/employer-tabular-views";
import { CommandCentreSummary } from "@/components/employer/command-centre-summary";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { employerApi } from "@/lib/api/employer";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { useAuthStore } from "@/store/auth-store";
import type { EmployerJobItem } from "@/types/employer-jobs";

function EmployerHomeSkeleton() {
  return (
    <div className="space-y-5">
      <div className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
        <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-4" />
      </div>
    </div>
  );
}

export default function EmployerHomePage() {
  const { platformUser, activeCompanyId } = useAuthStore();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<EmployerJobItem | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  const profileQuery = useQuery({
    queryKey: ["employer-profile", activeCompanyId],
    queryFn: employerApi.getProfile,
  });

  const jobsQuery = useQuery({
    queryKey: ["employer-jobs", activeCompanyId],
    queryFn: () => employerJobsApi.listJobs("ALL", 50, 0),
  });

  const teamQuery = useQuery({
    queryKey: ["employer-team", activeCompanyId],
    queryFn: employerApi.listTeam,
  });

  const isAgency = profileQuery.data?.account_type === "RECRUITMENT_AGENCY";

  const clientsQuery = useQuery({
    queryKey: ["employer-clients", activeCompanyId],
    queryFn: () => employerApi.listClients(),
    enabled: Boolean(isAgency),
  });

  const profile = profileQuery.data;
  const jobs = jobsQuery.data?.items ?? [];
  const team = teamQuery.data ?? [];
  const clients = clientsQuery.data ?? [];

  const publishedCount = jobs.filter((j) => j.status === "PUBLISHED").length;
  const pendingCount = jobs.filter((j) => j.status === "PENDING_REVIEW").length;
  const totalApplicants = jobs.reduce(
    (sum, j) => sum + (j.applications_count ?? 0),
    0
  );

  const handleOpenNewJob = () => {
    setEditingJob(null);
    setEditorOpen(true);
  };

  const handleOpenEditJob = (job: EmployerJobItem) => {
    setEditingJob(job);
    setEditorOpen(true);
  };

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      {profileQuery.isLoading && jobsQuery.isLoading ? (
        <EmployerHomeSkeleton />
      ) : (
        <div className="space-y-5">
          <EmployerWelcomeHeader
            profile={profile}
            representativeName={platformUser?.full_name}
            isFirstVisit={Boolean(platformUser?.is_first_visit)}
            onOpenPostJob={handleOpenNewJob}
          />

          <EmployerKpisAndAnalytics
            profile={profile}
            jobs={jobs}
            team={team}
            clients={clients}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <EmployerTabularViews
                isAgency={Boolean(isAgency)}
                jobs={jobs}
                clients={clients}
                team={team}
                onEditJob={handleOpenEditJob}
              />
            </div>

            <div className="min-w-0 lg:col-span-4">
              <CommandCentreSummary
                profile={profile}
                publishedJobsCount={publishedCount}
                pendingJobsCount={pendingCount}
                totalApplicantsCount={totalApplicants}
                onOpenPostJob={handleOpenNewJob}
              />
            </div>
          </div>
        </div>
      )}

      <JobEditorModal
        isOpen={editorOpen}
        editingJob={editingJob}
        accountType={profile?.account_type ?? "DIRECT_EMPLOYER"}
        organisationName={profile?.organisation_name ?? "Your Organisation"}
        onClose={() => {
          setEditorOpen(false);
          setEditingJob(null);
        }}
        onSaved={(nextToast) => setToast(nextToast)}
      />
    </EmployerShell>
  );
}