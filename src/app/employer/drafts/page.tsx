"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  Clock,
  Edit3,
  MapPin,
  PlusCircle,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { EmployerShell } from "@/components/shared/employer-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { JobEditorModal } from "@/components/employer/job-editor-modal";
import { employerJobsApi } from "@/lib/api/employer-jobs";
import { apiRequest, extractApiErrorMessage } from "@/lib/api/client";
import {
  clearLocalDraft,
  loadLocalDraft,
  type StoredDraftEnvelope,
} from "@/lib/utils/draft-storage";
import { useAuthStore } from "@/store/auth-store";
import type { EmployerJobItem } from "@/types/employer-jobs";

export default function EmployerDraftsPage() {
  const queryClient = useQueryClient();
  const { platformUser, activeCompanyId, getActiveCompany } = useAuthStore();
  const activeCompany = getActiveCompany();

  const [recoveredProfileDraft, setRecoveredProfileDraft] =
    useState<StoredDraftEnvelope<Record<string, unknown>> | null>(null);
  const [recoveredJobDraft, setRecoveredJobDraft] =
    useState<StoredDraftEnvelope<Record<string, unknown>> | null>(null);
  const [editingJob, setEditingJob] = useState<EmployerJobItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [toast, setToast] = useState<SideToastState | null>(null);

  useEffect(() => {
    setRecoveredProfileDraft(
      loadLocalDraft<Record<string, unknown>>(
        "employer_profile",
        activeCompany?.company_id,
        platformUser?.email
      )
    );
    setRecoveredJobDraft(
      loadLocalDraft<Record<string, unknown>>(
        "employer_job",
        activeCompany?.company_id,
        platformUser?.email
      )
    );
  }, [activeCompany?.company_id, platformUser?.email]);

  const draftJobsQuery = useQuery({
    queryKey: ["employer-drafts-jobs", activeCompanyId],
    queryFn: () => employerJobsApi.listJobs("DRAFT", 50, 0),
    enabled: Boolean(activeCompany?.company_id),
  });

  const profileQuery = useQuery({
    queryKey: ["employer-drafts-profile", activeCompanyId],
    queryFn: () =>
      apiRequest<{
        organisation_name?: string;
        profile_status: "DRAFT" | "ACTIVE";
        city?: string | null;
        account_type: string;
      }>("/platform/employer/profile", { method: "GET" }),
    enabled: Boolean(activeCompany?.company_id),
  });

  const publishDraftMutation = useMutation({
    mutationFn: (jobId: string) =>
      employerJobsApi.updateLifecycleStatus(jobId, "PUBLISHED"),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["employer-drafts-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      queryClient.invalidateQueries({
        queryKey: ["shell-employer-draft-jobs"],
      });
      setToast({
        type: "success",
        title: "Job Submitted / Published",
        message: `"${updated.job_title}" has been submitted from drafts.`,
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Could Not Submit Draft",
        message: extractApiErrorMessage(err),
      }),
  });

  const draftJobs = draftJobsQuery.data?.items ?? [];
  const isProfileDraft = profileQuery.data?.profile_status === "DRAFT";

  return (
    <EmployerShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {/* Header */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center sm:p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
              <Edit3 className="h-3.5 w-3.5" />
              <span>Saved Drafts &amp; Recovery</span>
            </span>
            <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
              Saved Drafts
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Continue editing saved job drafts or your hiring profile. All
              drafts are preserved automatically across session timeouts.
            </p>
          </div>

          <Link
            href="/employer/jobs/new"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
          >
            <PlusCircle className="h-4 w-4 text-[#C69749]" />
            <span>New Job Draft</span>
          </Link>
        </section>

        {/* Session-Recovered Unsynced Local Drafts */}
        {((recoveredProfileDraft && !recoveredProfileDraft.syncedToServer) ||
          (recoveredJobDraft && !recoveredJobDraft.syncedToServer)) && (
          <section className="space-y-3 rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-5 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A6F26]">
              <ShieldCheck className="h-4 w-4" />
              <span>Preserved Across Session Expiration</span>
            </div>

            {recoveredProfileDraft && !recoveredProfileDraft.syncedToServer && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E8D5B5] bg-white p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-[#041E42]">
                    {recoveredProfileDraft.title ||
                      "Unsaved Hiring Profile Draft"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Preserved locally at{" "}
                    {new Date(recoveredProfileDraft.updatedAt).toLocaleString(
                      "en-IN"
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/employer/profile"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                  >
                    <span>Restore &amp; Save</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      clearLocalDraft(
                        "employer_profile",
                        activeCompany?.company_id
                      );
                      setRecoveredProfileDraft(null);
                    }}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    <span>Discard</span>
                  </button>
                </div>
              </div>
            )}

            {recoveredJobDraft && !recoveredJobDraft.syncedToServer && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E8D5B5] bg-white p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-[#041E42]">
                    {recoveredJobDraft.title || "Unsaved Job Vacancy Draft"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Preserved locally at{" "}
                    {new Date(recoveredJobDraft.updatedAt).toLocaleString(
                      "en-IN"
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/employer/jobs/new"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                  >
                    <span>Restore Job Draft</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      clearLocalDraft("employer_job", activeCompany?.company_id);
                      setRecoveredJobDraft(null);
                    }}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    <span>Discard</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Hiring Profile Draft Card */}
        {isProfileDraft && (
          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#C69749]/70 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-[#041E42]">
                    {profileQuery.data?.organisation_name ||
                      activeCompany?.company_name ||
                      "Hiring Profile"}
                  </h2>
                  <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#9A6F26]">
                    PROFILE DRAFT
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Your organisation profile is saved as a draft. Complete and
                  activate it to publish live job openings.
                </p>
              </div>
            </div>

            <Link
              href="/employer/profile"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
            >
              <span>Finish Hiring Profile</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>
          </section>
        )}

        {/* Saved Job Drafts List */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold tracking-wider text-slate-500 uppercase">
            Job Posting Drafts ({draftJobs.length})
          </h2>

          {draftJobsQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : draftJobs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center">
              <Edit3 className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-[#041E42]">
                No saved job drafts right now
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Any job you save as a draft while posting will appear here so
                you can resume anytime.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {draftJobs.map((job) => (
                <article
                  key={job.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors hover:border-[#C69749] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-semibold text-[#041E42]">
                        {job.job_title || "Untitled Role Draft"}
                      </h3>
                      <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#9A6F26]">
                        DRAFT
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#B28336]" />
                        {job.job_location || job.workplace_type || "India"}
                      </span>
                      {job.updated_at && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          Updated{" "}
                          {new Date(job.updated_at).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingJob(job);
                        setEditorOpen(true);
                      }}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 text-xs font-semibold text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Continue Editing</span>
                    </button>

                    <button
                      type="button"
                      disabled={publishDraftMutation.isPending}
                      onClick={() => publishDraftMutation.mutate(job.id)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold text-white hover:bg-[#0A2E5C] disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Submit for Review</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <JobEditorModal
        isOpen={editorOpen}
        editingJob={editingJob}
        accountType={activeCompany?.account_type ?? "DIRECT_EMPLOYER"}
        organisationName={activeCompany?.company_name ?? "Works24 Partner"}
        onClose={() => setEditorOpen(false)}
        onSaved={(t) => {
          setToast(t);
          queryClient.invalidateQueries({ queryKey: ["employer-drafts-jobs"] });
          queryClient.invalidateQueries({
            queryKey: ["shell-employer-draft-jobs"],
          });
        }}
      />
    </EmployerShell>
  );
}