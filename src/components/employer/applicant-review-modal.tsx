"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  X,
  XCircle,
} from "lucide-react";
import { employerAtsApi } from "@/lib/api/ats";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";
import type { AtsStageTransitionPayload } from "@/types/ats";

interface ApplicantReviewModalProps {
  applicationId: string | null;
  jobId: string;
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
  { value: "REJECTED", label: "Reject Application" },
];

export function ApplicantReviewModal({
  applicationId,
  jobId,
  onClose,
  onStageUpdated,
}: ApplicantReviewModalProps) {
  const queryClient = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [newStatus, setNewStatus] =
    useState<AtsStageTransitionPayload["new_status"]>("SHORTLISTED");
  const [scheduledFor, setScheduledFor] = useState("");
  const [interviewMode, setInterviewMode] = useState<"VIDEO" | "ONSITE" | "PHONE">(
    "VIDEO"
  );
  const [meetingLinkOrAddress, setMeetingLinkOrAddress] = useState("");
  const [interviewerName, setInterviewerName] = useState("");
  const [candidateNote, setCandidateNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  const detailQuery = useQuery({
    queryKey: ["employer-applicant-detail", applicationId],
    queryFn: () => employerAtsApi.openApplicantDetail(applicationId!),
    enabled: Boolean(applicationId),
  });

  useEffect(() => {
    if (!applicationId) {
      setVisible(false);
      return;
    }

    setLocalError(null);
    setScheduledFor("");
    setMeetingLinkOrAddress("");
    setInterviewerName("");
    setCandidateNote("");
    setRejectionReason("");

    const raf = requestAnimationFrame(() => setVisible(true));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleAnimatedClose();
    };
    window.addEventListener("keydown", onKeyDown);

    // Refresh ranked list so APPLIED -> VIEWED auto-transition reflects immediately
    queryClient.invalidateQueries({ queryKey: ["employer-job-applicants", jobId] });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicationId, jobId]);

  useEffect(() => {
    if (detailQuery.data?.recruiter_internal_notes) {
      setInternalNotes(detailQuery.data.recruiter_internal_notes);
    }
  }, [detailQuery.data]);

  const handleAnimatedClose = () => {
    setVisible(false);
    setTimeout(onClose, 200);
  };

  const transitionMutation = useMutation({
    mutationFn: async () => {
      if (!applicationId) throw new Error("Missing application ID.");
      if (newStatus === "INTERVIEW_SCHEDULED") {
        if (scheduledFor.trim().length < 4 || meetingLinkOrAddress.trim().length < 4) {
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
      queryClient.invalidateQueries({
        queryKey: ["employer-applicant-detail", applicationId],
      });
      queryClient.invalidateQueries({ queryKey: ["employer-job-applicants", jobId] });
      onStageUpdated({
        type: "success",
        title: "Pipeline Stage Updated",
        message: `${updated.candidate.full_name} moved to ${updated.status.replaceAll("_", " ")}.`,
      });
    },
    onError: (err) => setLocalError(extractApiErrorMessage(err)),
  });

  if (!applicationId) return null;

  const app = detailQuery.data;
  const cand = app?.candidate;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={cand?.full_name || "Applicant Review"}
      onClick={handleAnimatedClose}
      className={`fixed inset-0 z-50 flex items-end justify-end bg-slate-950/60 backdrop-blur-xs transition-opacity duration-200 md:items-stretch ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 flex max-h-[93dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-250 ease-out md:h-full md:max-h-full md:max-w-3xl md:rounded-none md:rounded-l-3xl ${
          visible
            ? "translate-y-0 md:translate-x-0"
            : "translate-y-full md:translate-y-0 md:translate-x-full"
        }`}
      >
        {/* Mobile Drag Pill */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300" />
        </div>

        {/* Sticky Top Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
          <div className="min-w-0 flex-1">
            {cand && app ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-extrabold text-[#041E42] sm:text-xl">
                    {cand.full_name}
                  </h2>
                  <span className="rounded-full bg-[#041E42] px-3 py-0.5 text-[11px] font-extrabold text-[#C69749]">
                    {app.status.replaceAll("_", " ")}
                  </span>
                  {app.ai_match_score !== null && app.ai_match_score !== undefined && (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      {app.ai_match_score}% Fit
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {cand.headline || cand.latest_role || "Candidate Profile"} •{" "}
                  {cand.total_experience_label}
                </p>
              </>
            ) : (
              <div className="h-6 w-56 animate-pulse rounded-lg bg-slate-200" />
            )}
          </div>

          <button
            type="button"
            onClick={handleAnimatedClose}
            aria-label="Close applicant drawer"
            className="cursor-pointer rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
          {detailQuery.isLoading || !cand || !app ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl bg-slate-100"
                />
              ))}
            </div>
          ) : (
            <>
              {/* Contact & Signed CV Bar */}
              <div className="flex flex-col gap-3 rounded-2xl bg-[#F6F7F9] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1 text-xs font-semibold text-slate-700">
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-[#C69749]" />
                    <span className="font-mono font-bold text-[#041E42]">
                      {cand.email}
                    </span>
                  </p>
                  {cand.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[#C69749]" />
                      <span className="font-mono">{cand.phone}</span>
                    </p>
                  )}
                  {cand.current_city && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>{cand.current_city}</span>
                    </p>
                  )}
                </div>

                {cand.cv_signed_download_url ? (
                  <a
                    href={cand.cv_signed_download_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0A2E5C] sm:w-auto"
                  >
                    <FileText className="h-4 w-4 text-[#C69749]" />
                    <span>Open Resume ({cand.cv_filename || "CV"})</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <span className="rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600">
                    No CV attached
                  </span>
                )}
              </div>

              {/* Match Summary & Skill Gap */}
              <div className="rounded-2xl border border-[#E8D5B5] bg-[#FBF7F0] p-4">
                <p className="text-xs font-extrabold text-[#041E42]">
                  {app.ai_match_summary || "Candidate profile evaluated against job requirements."}
                </p>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold text-emerald-800">
                      Matched Skills ({app.skill_gap?.matched_skills?.length ?? 0})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(app.skill_gap?.matched_skills ?? []).map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold text-amber-900">
                      Missing Skills ({app.skill_gap?.missing_skills?.length ?? 0})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {(app.skill_gap?.missing_skills ?? []).map((s) => (
                        <span
                          key={s}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          <XCircle className="h-3 w-3" />
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Experience & Education */}
              {cand.experiences && cand.experiences.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Work Experience</span>
                  </h3>
                  <div className="mt-2.5 space-y-2.5">
                    {cand.experiences.map((exp, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-[#F6F7F9]/60 p-3.5 text-xs"
                      >
                        <p className="font-extrabold text-[#041E42]">
                          {exp.job_title} • {exp.company_name}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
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
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    <GraduationCap className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Education</span>
                  </h3>
                  <div className="mt-2 space-y-2">
                    {cand.educations.map((ed, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-extrabold text-[#041E42]">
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

              {/* Stage Transition & Interview Scheduling Box */}
              <div className="rounded-2xl border-2 border-[#041E42] bg-[#F6F7F9] p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#041E42]">
                  <Calendar className="h-4 w-4 text-[#C69749]" />
                  <span>Update Hiring Stage</span>
                </h3>

                {localError && (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700">
                    {localError}
                  </div>
                )}

                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Next Stage *
                    </label>
                    <select
                      value={newStatus}
                      onChange={(e) =>
                        setNewStatus(
                          e.target.value as AtsStageTransitionPayload["new_status"]
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-[#041E42]"
                    >
                      {TRANSITION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Note to Candidate (Optional)
                    </label>
                    <input
                      type="text"
                      value={candidateNote}
                      onChange={(e) => setCandidateNote(e.target.value)}
                      placeholder="e.g., Technical round scheduled"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>
                </div>

                {/* Interview Scheduling Sub-Form */}
                {newStatus === "INTERVIEW_SCHEDULED" && (
                  <div className="mt-4 space-y-3 rounded-xl border border-[#E8D5B5] bg-white p-3.5">
                    <p className="text-xs font-extrabold text-[#041E42]">
                      Interview Details (Sent to Candidate via Email)
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">
                          Date &amp; Time *
                        </label>
                        <input
                          type="text"
                          value={scheduledFor}
                          onChange={(e) => setScheduledFor(e.target.value)}
                          placeholder="2026-12-10 11:30 AM IST"
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">
                          Interview Mode *
                        </label>
                        <select
                          value={interviewMode}
                          onChange={(e) =>
                            setInterviewMode(
                              e.target.value as "VIDEO" | "ONSITE" | "PHONE"
                            )
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                        >
                          <option value="VIDEO">Video Call</option>
                          <option value="ONSITE">On-site Office</option>
                          <option value="PHONE">Phone Interview</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">
                          Meeting Link or Office Address *
                        </label>
                        <input
                          type="text"
                          value={meetingLinkOrAddress}
                          onChange={(e) => setMeetingLinkOrAddress(e.target.value)}
                          placeholder="https://meet.google.com/..."
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700">
                          Interviewer Name (Optional)
                        </label>
                        <input
                          type="text"
                          value={interviewerName}
                          onChange={(e) => setInterviewerName(e.target.value)}
                          placeholder="e.g., Priya Nair"
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-[#041E42] sm:text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {newStatus === "REJECTED" && (
                  <div className="mt-3">
                    <label className="block text-xs font-bold text-slate-700">
                      Rejection Reason (Internal / Feedback)
                    </label>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g., Seeking deeper cloud production experience"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#041E42]"
                    />
                  </div>
                )}

                <div className="mt-3">
                  <label className="block text-xs font-bold text-slate-700">
                    Internal Recruiter Notes (Private to Your Team)
                  </label>
                  <textarea
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Add screening notes for your hiring team..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-[#041E42] sm:text-sm"
                  />
                </div>

                <button
                  type="button"
                  disabled={transitionMutation.isPending}
                  onClick={() => transitionMutation.mutate()}
                  className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0A2E5C] disabled:opacity-50 sm:w-auto sm:text-sm"
                >
                  {transitionMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 text-[#C69749]" />
                  )}
                  <span>Save Stage Update</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}