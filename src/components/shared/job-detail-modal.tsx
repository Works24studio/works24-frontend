"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  IndianRupee,
  Loader2,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useGuestAuthGate } from "@/components/shared/route-guards";
import { candidateJobActionsApi, publicJobsApi } from "@/lib/api/jobs";
import { extractApiErrorMessage } from "@/lib/api/client";

interface JobDetailModalProps {
  jobId: string | null;
  onClose: () => void;
  onSelectJob: (nextJobId: string) => void;
}

export function JobDetailModal({
  jobId,
  onClose,
  onSelectJob,
}: JobDetailModalProps) {
  const queryClient = useQueryClient();
  const gateGuest = useGuestAuthGate();

  const [isVisible, setIsVisible] = useState(false);
  const [applyFormOpen, setApplyFormOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [applySuccess, setApplySuccess] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) {
      setIsVisible(false);
      return;
    }

    setApplyFormOpen(false);
    setCoverNote("");
    setApplySuccess(null);
    setApplyError(null);

    const raf = requestAnimationFrame(() => setIsVisible(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleAnimatedClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const handleAnimatedClose = () => {
    setIsVisible(false);
    setTimeout(() => {
      onClose();
    }, 220);
  };

  const jobQuery = useQuery({
    queryKey: ["public-job-detail", jobId],
    queryFn: () => publicJobsApi.getJobDetail(jobId!),
    enabled: Boolean(jobId),
  });

  const similarJobsQuery = useQuery({
    queryKey: ["similar-jobs", jobId],
    queryFn: () => publicJobsApi.getSimilarJobs(jobId!, 3),
    enabled: Boolean(jobId),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      candidateJobActionsApi.toggleSaveJob(
        jobId!,
        Boolean(jobQuery.data?.is_saved)
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-job-detail", jobId] });
      queryClient.invalidateQueries({ queryKey: ["public-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-ai-match-jobs"] });
    },
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      candidateJobActionsApi.applyToJob(jobId!, {
        cover_note: coverNote.trim() || undefined,
      }),
    onSuccess: (res) => {
      setApplyError(null);
      setApplySuccess(res.message || "Application submitted successfully!");
      setApplyFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ["public-job-detail", jobId] });
      queryClient.invalidateQueries({ queryKey: ["public-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-ai-match-jobs"] });
    },
    onError: (err) => {
      setApplyError(extractApiErrorMessage(err));
    },
  });

  if (!jobId) return null;

  const job = jobQuery.data;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={job?.job_title || "Job Details"}
      className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch"
    >
      {/* Backdrop */}
      <div
        onClick={handleAnimatedClose}
        className={`fixed inset-0 bg-slate-950/55 backdrop-blur-xs transition-opacity duration-200 ease-out ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Mobile Bottom Sheet -> Desktop Right Drawer */}
      <div
        className={`relative z-10 flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-250 ease-out md:h-full md:max-h-full md:max-w-3xl md:rounded-none md:rounded-l-3xl ${
          isVisible
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-y-0 md:translate-x-full"
        }`}
      >
        {/* Mobile Drag Pill */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        {/* Sticky Top Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="min-w-0 flex-1">
            {job ? (
              <>
                <h2 className="truncate text-lg font-extrabold tracking-tight text-[#041E42] sm:text-xl">
                  {job.job_title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                  <span>{job.hiring_organisation_display}</span>
                  {job.is_client_confidential && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      <ShieldCheck className="h-3 w-3 text-[#C69749]" />
                      Verified Agency Mandate
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="h-6 w-56 animate-pulse rounded-lg bg-slate-200" />
            )}
          </div>

          <button
            type="button"
            onClick={handleAnimatedClose}
            aria-label="Close job details"
            className="shrink-0 cursor-pointer rounded-full border border-slate-200 bg-slate-50 p-2 text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-[#041E42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Pop-Up Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          {applySuccess && (
            <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{applySuccess}</span>
            </div>
          )}

          {jobQuery.isLoading ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-40 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          ) : !job ? (
            <div className="py-16 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
              <p className="mt-3 text-sm font-extrabold text-[#041E42]">
                This job posting is no longer available
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Key Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F6F7F9] p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Experience
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                    <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                    {job.experience_range.replace("_", "–")} Yrs
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Salary (CTC)
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#C69749]" />
                    {job.salary_min_lpa != null && job.salary_max_lpa != null
                      ? `${job.salary_min_lpa}–${job.salary_max_lpa} LPA`
                      : "Not Disclosed"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Location
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                    <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                    {job.job_location || "India"} ({job.workplace_type})
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Openings
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-extrabold text-[#041E42]">
                    <Users className="h-3.5 w-3.5 text-[#C69749]" />
                    {job.number_of_openings} Role{job.number_of_openings > 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              {/* Inline 1-Click Apply Drawer */}
              {applyFormOpen && !job.has_applied && (
                <div className="rounded-2xl border-2 border-[#041E42] bg-[#F6F7F9] p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#041E42]">
                      Confirm Application
                    </h3>
                    <button
                      type="button"
                      onClick={() => setApplyFormOpen(false)}
                      className="cursor-pointer text-xs font-bold text-slate-500 hover:text-[#041E42]"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Your active Works24 profile and latest CV will be shared with{" "}
                    <strong className="text-[#041E42]">
                      {job.hiring_organisation_display}
                    </strong>
                    .
                  </p>

                  {applyError && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                      {applyError}
                    </div>
                  )}

                  <textarea
                    rows={3}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Optional note to recruiter (notice period, key highlight, portfolio link)..."
                    className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-sm"
                  />

                  <button
                    type="button"
                    disabled={applyMutation.isPending}
                    onClick={() => applyMutation.mutate()}
                    className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] py-2.5 text-xs font-bold text-white transition hover:bg-[#0A2E5C] disabled:opacity-60 sm:text-sm"
                  >
                    {applyMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>Submit Application</span>
                  </button>
                </div>
              )}

              {/* Live Skill Gap Check Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                <h3 className="text-sm font-extrabold text-[#041E42]">
                  Skill Match &amp; Gap Check
                </h3>

                {job.skill_gap?.auth_required ? (
                  <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] p-3.5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#041E42]">
                      <Lock className="h-4 w-4 shrink-0 text-[#C69749]" />
                      <span>
                        {job.skill_gap.summary_copy ||
                          "Log in as a Job Seeker to see which skills you already match."}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => gateGuest(() => {})}
                      className="shrink-0 cursor-pointer rounded-lg bg-[#041E42] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0A2E5C]"
                    >
                      Login to Check
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {job.skill_gap?.summary_copy && (
                      <p className="rounded-xl bg-[#F6F7F9] px-3 py-2 text-xs font-semibold text-[#041E42]">
                        {job.skill_gap.summary_copy}
                      </p>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-bold text-emerald-700">
                          Matched ({job.skill_gap?.matched_skills?.length ?? 0})
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {job.skill_gap?.matched_skills?.map((s) => (
                            <span
                              key={s}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-amber-700">
                          Missing ({job.skill_gap?.missing_skills?.length ?? 0})
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {job.skill_gap?.missing_skills?.map((s) => (
                            <span
                              key={s}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800"
                            >
                              <XCircle className="h-3 w-3" />
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Job Description */}
              <div>
                <h3 className="text-sm font-extrabold text-[#041E42]">
                  Job Description
                </h3>
                <div className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-sm">
                  {job.job_description}
                </div>
              </div>

              {/* Role Specifications */}
              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-bold text-slate-500">Department:</span>{" "}
                  <span className="font-semibold text-[#041E42]">{job.department}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-500">Workforce Track:</span>{" "}
                  <span className="font-semibold text-[#041E42]">{job.workforce_track}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-500">Employment Type:</span>{" "}
                  <span className="font-semibold text-[#041E42]">
                    {job.employment_type.replaceAll("_", " ")}
                  </span>
                </div>
                {job.educational_qualification && (
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-bold text-slate-500">Qualification:</span>{" "}
                    <span className="font-semibold text-[#041E42]">
                      {job.educational_qualification}
                    </span>
                  </div>
                )}
                {job.max_notice_period && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-bold text-slate-500">Notice Period:</span>{" "}
                    <span className="font-semibold text-[#041E42]">
                      {job.max_notice_period.replaceAll("_", " ")}
                    </span>
                  </div>
                )}
              </div>

              {/* Benefits & Perks */}
              {job.benefits_and_perks.length > 0 && (
                <div className="border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Benefits &amp; Perks
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.benefits_and_perks.map((perk) => (
                      <span
                        key={perk}
                        className="rounded-lg border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-1 text-xs font-semibold text-[#041E42]"
                      >
                        {perk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Similar Roles */}
              {similarJobsQuery.data && similarJobsQuery.data.length > 0 && (
                <div className="border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Similar Roles
                  </h3>
                  <div className="mt-2.5 space-y-2">
                    {similarJobsQuery.data.map((sim) => (
                      <button
                        key={sim.id}
                        type="button"
                        onClick={() => onSelectJob(sim.id)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-[#F6F7F9]/70 px-3.5 py-2.5 text-left transition hover:border-[#041E42] hover:bg-white"
                      >
                        <div className="min-w-0 pr-3">
                          <p className="truncate text-xs font-extrabold text-[#041E42]">
                            {sim.job_title}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {sim.hiring_organisation_display} •{" "}
                            {sim.job_location || "India"}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] font-bold text-[#C69749]">
                          View →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom CTA Bar */}
        {job && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5 sm:px-7">
            <button
              type="button"
              onClick={() => gateGuest(() => saveMutation.mutate())}
              disabled={saveMutation.isPending}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                job.is_saved
                  ? "border-[#C69749] bg-[#FBF7F0] text-[#041E42]"
                  : "border-slate-300 bg-white text-[#041E42] hover:border-[#041E42]"
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${
                  job.is_saved ? "fill-[#C69749] text-[#C69749]" : ""
                }`}
              />
              <span>{job.is_saved ? "Saved" : "Save Job"}</span>
            </button>

            {job.has_applied ? (
              <span className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white sm:flex-initial sm:text-sm">
                <CheckCircle2 className="h-4 w-4" />
                Applied
              </span>
            ) : !job.is_accepting_applications ? (
              <span className="rounded-xl bg-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600">
                Applications Closed
              </span>
            ) : (
              <button
                type="button"
                onClick={() => gateGuest(() => setApplyFormOpen(true))}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-7 py-2.5 text-xs font-bold text-white shadow-md shadow-[#041E42]/20 transition hover:bg-[#0A2E5C] sm:flex-initial sm:text-sm"
              >
                <Send className="h-4 w-4 text-[#C69749]" />
                <span>Apply Now</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}