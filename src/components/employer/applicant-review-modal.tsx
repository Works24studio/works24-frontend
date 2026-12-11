"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Send,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { employerAtsApi } from "@/lib/api/ats";
import {
  extractApiErrorMessage,
  isBillingPaymentRequiredError,
} from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type { AtsStageTransitionPayload } from "@/types/ats";

interface ApplicantReviewModalProps {
  applicationId: string | null;
  jobId: string;
  initialStage?: AtsStageTransitionPayload["new_status"];
  onClose: () => void;
  onStageUpdated: (toast: SideToastState) => void;
}

const TRANSITION_OPTIONS: Array<{
  value: AtsStageTransitionPayload["new_status"];
  label: string;
}> = [
  { value: "SHORTLISTED", label: "Shortlist Candidate" },
  { value: "INTERVIEW_SCHEDULED", label: "Schedule Interview" },
  { value: "OFFERED", label: "Extend Offer" },
  { value: "HIRED", label: "Mark as Hired" },
  { value: "REJECTED", label: "Decline / Reject" },
];

const INPUT_CLASS =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs text-[#041E42] placeholder:text-slate-400 transition-colors focus:border-[#C69749] focus:ring-2 focus:ring-[#C69749]/20 focus:outline-none sm:text-sm";

export function ApplicantReviewModal({
  applicationId,
  jobId,
  initialStage,
  onClose,
  onStageUpdated,
}: ApplicantReviewModalProps) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [transitionNeedsPlan, setTransitionNeedsPlan] = useState(false);

  const [newStatus, setNewStatus] =
    useState<AtsStageTransitionPayload["new_status"]>(
      initialStage ?? "SHORTLISTED"
    );
  const [scheduledFor, setScheduledFor] = useState("");
  const [interviewMode, setInterviewMode] = useState<
    "VIDEO" | "ONSITE" | "PHONE"
  >("VIDEO");
  const [meetingLinkOrAddress, setMeetingLinkOrAddress] = useState("");
  const [interviewerName, setInterviewerName] = useState("");
  const [candidateNote, setCandidateNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const detailQuery = useQuery({
    queryKey: ["employer-applicant-detail", applicationId],
    queryFn: () => employerAtsApi.openApplicantDetail(applicationId!),
    enabled: Boolean(applicationId),
    retry: false,
  });

  const handleAnimatedClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  useEffect(() => {
    if (!applicationId) {
      setVisible(false);
      return;
    }

    setLocalError(null);
    setTransitionNeedsPlan(false);
    if (initialStage) setNewStatus(initialStage);
    setScheduledFor("");
    setMeetingLinkOrAddress("");
    setInterviewerName("");
    setCandidateNote("");
    setRejectionReason("");

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = requestAnimationFrame(() => setVisible(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleAnimatedClose();
    };
    window.addEventListener("keydown", onKeyDown);

    queryClient.invalidateQueries({
      queryKey: ["employer-job-applicants", jobId],
    });

    return () => {
      document.body.style.overflow = previousOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId, jobId, initialStage]);

  useEffect(() => {
    if (detailQuery.data?.recruiter_internal_notes) {
      setInternalNotes(detailQuery.data.recruiter_internal_notes);
    } else {
      setInternalNotes("");
    }
  }, [detailQuery.data]);

  const transitionMutation = useMutation({
    mutationFn: async () => {
      if (!applicationId) throw new Error("Missing application ID.");
      if (newStatus === "INTERVIEW_SCHEDULED") {
        if (
          scheduledFor.trim().length < 4 ||
          meetingLinkOrAddress.trim().length < 4
        ) {
          throw new Error(
            "Provide interview date/time and a meeting link or venue address."
          );
        }
      }
      const payload: AtsStageTransitionPayload = {
        new_status: newStatus,
        interview_details:
          newStatus === "INTERVIEW_SCHEDULED"
            ? {
                scheduled_for: scheduledFor.trim(),
                mode: interviewMode,
                meeting_link_or_address: meetingLinkOrAddress.trim(),
                interviewer_name: interviewerName.trim() || null,
              }
            : null,
        candidate_visible_note: candidateNote.trim() || null,
        rejection_reason:
          newStatus === "REJECTED" ? rejectionReason.trim() || null : null,
        recruiter_internal_notes: internalNotes.trim() || null,
      };
      return employerAtsApi.transitionStage(applicationId, payload);
    },
    onSuccess: (updated) => {
      setLocalError(null);
      setTransitionNeedsPlan(false);
      queryClient.invalidateQueries({
        queryKey: ["employer-applicant-detail", applicationId],
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-job-applicants", jobId],
      });
      queryClient.invalidateQueries({
        queryKey: ["employer-all-applicants-hub"],
      });
      onStageUpdated({
        type: "success",
        title: "Response & Stage Sent",
        message: `${updated.candidate.full_name} moved to ${updated.status.replaceAll("_", " ")}.`,
      });
    },
    onError: (err) => {
      if (isBillingPaymentRequiredError(err)) {
        setTransitionNeedsPlan(true);
        queryClient.invalidateQueries({
          queryKey: ["platform-billing-status"],
        });
      }
      setLocalError(extractApiErrorMessage(err));
    },
  });

  if (!applicationId || !mounted) return null;

  const app = detailQuery.data;
  const cand = app?.candidate;
  const detailIs402 =
    detailQuery.isError && isBillingPaymentRequiredError(detailQuery.error);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cand?.full_name || "Applicant Review & Response"}
      onClick={handleAnimatedClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/55 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:items-center sm:p-4 lg:p-6 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white shadow-2xl shadow-[#041E42]/25 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-6 scale-[0.98] opacity-0 sm:translate-y-3"
        }`}
      >
        {/* Mobile Drag Pill */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        {/* Sticky Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div className="min-w-0 flex-1">
            {cand && app ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold text-[#041E42] sm:text-xl">
                    {cand.full_name}
                  </h2>
                  <span className="rounded-full bg-[#041E42] px-3 py-0.5 text-[11px] font-medium text-[#C69749]">
                    {app.status.replaceAll("_", " ")}
                  </span>
                  {app.ai_match_score !== null &&
                    app.ai_match_score !== undefined && (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {app.ai_match_score}% Match
                      </span>
                    )}
                </div>
                <p className="mt-1 truncate text-xs text-slate-600 sm:text-sm">
                  {cand.headline || cand.latest_role || "Candidate Profile"} ·{" "}
                  {cand.total_experience_label}
                </p>
              </>
            ) : detailIs402 ? (
              <div>
                <h2 className="text-lg font-semibold text-[#041E42]">
                  Active Plan Required
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Unlock full candidate profiles, contacts, and resumes.
                </p>
              </div>
            ) : detailQuery.isError ? (
              <h2 className="text-lg font-semibold text-[#041E42]">
                Unable to Load Applicant
              </h2>
            ) : (
              <div className="space-y-2">
                <div className="h-6 w-56 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-3.5 w-40 animate-pulse rounded bg-slate-100" />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAnimatedClose}
            aria-label="Close applicant review"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
          {detailQuery.isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl bg-slate-100"
                />
              ))}
            </div>
          ) : detailIs402 ? (
            <div className="rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#041E42] text-[#C69749]">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#041E42] sm:text-lg">
                Activate a Plan to View Candidate Contact &amp; CV
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
                {extractApiErrorMessage(detailQuery.error)}
              </p>
              <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                <Link
                  href="/employer/checkout?plan=TRIAL_1&cycle=TRIAL"
                  onClick={handleAnimatedClose}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
                >
                  <Sparkles className="h-4 w-4 text-[#C69749]" />
                  <span>Try 7 Days for ₹1</span>
                </Link>
                <Link
                  href="/pricing"
                  onClick={handleAnimatedClose}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-5 py-2.5 text-xs font-semibold text-[#9A6F26] hover:bg-white/80 sm:text-sm"
                >
                  <span>View All Plans</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : detailQuery.isError || !cand || !app ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
              <p className="mt-2 text-sm font-semibold text-red-900">
                {extractApiErrorMessage(detailQuery.error)}
              </p>
              <button
                type="button"
                onClick={() => detailQuery.refetch()}
                className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              {/* Contact & Signed CV Bar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5 text-xs text-slate-700">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                    <span className="font-medium text-[#041E42]">
                      {cand.email}
                    </span>
                  </p>
                  {cand.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                      <span>{cand.phone}</span>
                    </p>
                  )}
                  {cand.current_city && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                      <span>{cand.current_city}</span>
                    </p>
                  )}
                </div>

                {cand.cv_signed_download_url ? (
                  <a
                    href={cand.cv_signed_download_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_2px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] sm:w-auto"
                  >
                    <FileText className="h-4 w-4 shrink-0 text-[#C69749]" />
                    <span className="truncate">
                      Open Resume ({cand.cv_filename || "CV"})
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-500">
                    No CV attached
                  </span>
                )}
              </div>

              {/* Match Summary & Skill Gap */}
              <div className="rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4">
                <p className="text-xs font-semibold text-[#041E42] sm:text-sm">
                  {app.ai_match_summary ||
                    "Candidate profile evaluated against role requirements."}
                </p>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-medium text-emerald-800">
                      Matched Skills (
                      {app.skill_gap?.matched_skills?.length ?? 0})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(app.skill_gap?.matched_skills ?? []).map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-medium text-[#9A6F26]">
                      Missing Skills (
                      {app.skill_gap?.missing_skills?.length ?? 0})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(app.skill_gap?.missing_skills ?? []).map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#C69749]/60 bg-white px-2.5 py-1 text-[11px] font-medium text-[#9A6F26]"
                        >
                          <XCircle className="h-3 w-3" />
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Candidate Response & ATS Stage Transition Box */}
              <div className="rounded-2xl border border-[#C69749] bg-[#F6F7F9]/80 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#041E42] sm:text-base">
                    <MessageSquareText className="h-4 w-4 text-[#9A6F26]" />
                    <span>Respond &amp; Update Hiring Stage</span>
                  </h3>
                  <span className="rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                    Notifies Candidate
                  </span>
                </div>

                {localError && (
                  <div
                    role="alert"
                    className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{localError}</span>
                    </div>
                    {transitionNeedsPlan && (
                      <Link
                        href="/pricing"
                        onClick={handleAnimatedClose}
                        className="rounded-lg bg-[#041E42] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0A2E5C]"
                      >
                        Choose Plan
                      </Link>
                    )}
                  </div>
                )}

                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Hiring Decision / Next Stage *
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) =>
                        setNewStatus(
                          e.target
                            .value as AtsStageTransitionPayload["new_status"]
                        )
                      }
                      className={INPUT_CLASS}
                    >
                      {TRANSITION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Response Message to Candidate
                    </label>
                    <input
                      type="text"
                      value={candidateNote}
                      onChange={(e) => setCandidateNote(e.target.value)}
                      placeholder="e.g., Great profile! Moving you to round 1."
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                {/* Interview Scheduling Sub-Form */}
                {newStatus === "INTERVIEW_SCHEDULED" && (
                  <div className="mt-4 space-y-3 rounded-xl border border-[#E8D5B5] bg-white p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42]">
                      <Calendar className="h-3.5 w-3.5 text-[#9A6F26]" />
                      <span>
                        Interview Invite Details (Emailed to Candidate)
                      </span>
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Date &amp; Time (IST) *
                        </label>
                        <input
                          type="text"
                          value={scheduledFor}
                          onChange={(e) => setScheduledFor(e.target.value)}
                          placeholder="e.g., 10 Dec 2026, 11:30 AM IST"
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Interview Mode *
                        </label>
                        <select
                          value={interviewMode}
                          onChange={(e) =>
                            setInterviewMode(
                              e.target.value as "VIDEO" | "ONSITE" | "PHONE"
                            )
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="VIDEO">Video Call</option>
                          <option value="ONSITE">On-site Office</option>
                          <option value="PHONE">Phone Interview</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Meeting Link or Office Address *
                        </label>
                        <input
                          type="text"
                          value={meetingLinkOrAddress}
                          onChange={(e) =>
                            setMeetingLinkOrAddress(e.target.value)
                          }
                          placeholder="https://meet.google.com/..."
                          className={INPUT_CLASS}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-700">
                          Interviewer Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={interviewerName}
                          onChange={(e) => setInterviewerName(e.target.value)}
                          placeholder="e.g., Priya Nair"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {newStatus === "REJECTED" && (
                  <div className="mt-3">
                    <label className="block text-xs font-medium text-slate-700">
                      Rejection Reason (Recorded in Audit &amp; Feedback)
                    </label>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g., Looking for deeper production FastAPI experience"
                      className={INPUT_CLASS}
                    />
                  </div>
                )}

                <div className="mt-3">
                  <label className="block text-xs font-medium text-slate-700">
                    Private Team Notes (Included in Excel Export)
                  </label>
                  <textarea
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Add internal screening notes for your hiring team..."
                    className={INPUT_CLASS}
                  />
                </div>

                <button
                  type="button"
                  disabled={transitionMutation.isPending}
                  onClick={() => transitionMutation.mutate()}
                  className="mt-4 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] disabled:opacity-50 sm:w-auto sm:text-sm"
                >
                  {transitionMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 text-[#C69749]" />
                  )}
                  <span>Send Response &amp; Update Stage</span>
                </button>
              </div>

              {/* Experience & Education */}
              {cand.experiences && cand.experiences.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                    <span>Work Experience</span>
                  </h3>
                  <div className="mt-2.5 space-y-2.5">
                    {cand.experiences.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-[#F6F7F9]/60 p-3.5 text-xs"
                      >
                        <p className="font-semibold text-[#041E42]">
                          {exp.job_title} · {exp.company_name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {exp.start_month}/{exp.start_year} –{" "}
                          {exp.is_current
                            ? "Present"
                            : `${exp.end_month}/${exp.end_year}`}
                        </p>
                        {exp.description && (
                          <p className="mt-1.5 leading-relaxed text-slate-700">
                            {exp.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {cand.educations && cand.educations.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    <GraduationCap className="h-3.5 w-3.5 text-[#B28336]" />
                    <span>Education</span>
                  </h3>
                  <div className="mt-2 space-y-2">
                    {cand.educations.map((ed, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-[#041E42]">
                          {ed.qualification}
                        </span>{" "}
                        <span className="text-slate-600">
                          — {ed.institution} ({ed.graduation_year})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}