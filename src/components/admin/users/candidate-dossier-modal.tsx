"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Ban,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

interface CandidateDossierModalProps {
  profileId: string | null;
  initialTab?: "overview" | "career" | "resume" | "governance";
  onClose: () => void;
  onToast: (t: SideToastState) => void;
}

export function CandidateDossierModal({
  profileId,
  initialTab = "overview",
  onClose,
  onToast,
}: CandidateDossierModalProps) {
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "overview" | "career" | "resume" | "governance"
  >(initialTab);
  const [draftReason, setDraftReason] = useState("");
  const [suspendReason, setSuspendReason] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, profileId]);

  useEffect(() => {
    if (!profileId) {
      setVisible(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const handleClose = () => {
    setVisible(false);
    setTimeout(() => {
      setDraftReason("");
      setSuspendReason("");
      onClose();
    }, 220);
  };

  const detailQuery = useQuery({
    queryKey: ["admin-candidate-detail", profileId],
    queryFn: () => adminUsersGovernanceApi.getCandidateDetail(profileId!),
    enabled: Boolean(profileId),
  });

  const cvDetailQuery = useQuery({
    queryKey: ["admin-cv-detail", profileId],
    queryFn: () => adminUsersGovernanceApi.getCvAnalysisDetail(profileId!),
    enabled: Boolean(profileId) && activeTab === "resume",
    retry: false,
  });

  const reanalyzeMutation = useMutation({
    mutationFn: () => adminUsersGovernanceApi.forceReanalyzeCv(profileId!),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-cv-detail", profileId],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin-candidate-detail", profileId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
      queryClient.invalidateQueries({ queryKey: ["admin-cv-analyses"] });
      onToast({
        type: "success",
        title: "CV Re-Analyzed",
        message: "Resume quality and 100-pt sync scores refreshed.",
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Re-Analysis Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const profileModMutation = useMutation({
    mutationFn: (payload: {
      profile_status: "ACTIVE" | "DRAFT";
      reason?: string;
    }) => adminUsersGovernanceApi.moderateCandidateProfile(profileId!, payload),
    onSuccess: (updated) => {
      setDraftReason("");
      queryClient.invalidateQueries({
        queryKey: ["admin-candidate-detail", profileId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
      onToast({
        type: "success",
        title: "Profile Status Updated",
        message: `${updated.full_name}'s profile is now ${updated.profile_status}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const accountStatusMutation = useMutation({
    mutationFn: (payload: {
      userId: string;
      account_status: "ACTIVE" | "SUSPENDED";
      reason: string;
    }) =>
      adminUsersGovernanceApi.updateUserAccountStatus(payload.userId, {
        account_status: payload.account_status,
        reason: payload.reason,
      }),
    onSuccess: (res) => {
      setSuspendReason("");
      queryClient.invalidateQueries({
        queryKey: ["admin-candidate-detail", profileId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-candidates"] });
      queryClient.invalidateQueries({ queryKey: ["admin-platform-users"] });
      onToast({
        type: "success",
        title: "Account Updated",
        message: `${res.email} is now ${res.account_status}.`,
      });
    },
    onError: (err) =>
      onToast({
        type: "error",
        title: "Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const revokeSessionsMutation = useMutation({
    mutationFn: (userId: string) =>
      adminUsersGovernanceApi.revokeUserSessions(userId),
    onSuccess: (res) =>
      onToast({
        type: "success",
        title: "Sessions Revoked",
        message: res.message,
      }),
    onError: (err) =>
      onToast({
        type: "error",
        title: "Revoke Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  if (!mounted || !profileId) return null;

  const cand = detailQuery.data;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Candidate 360 Dossier"
      onClick={handleClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/70 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[82dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[84dvh] sm:rounded-3xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-95 opacity-0"
        }`}
      >
        {/* Mobile Sheet Handle */}
        <div className="flex shrink-0 justify-center pt-2 pb-1 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Always-Visible Sticky Modal Header + Close Button */}
        <div className="flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-100 bg-white px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-extrabold text-[#041E42] sm:text-base">
                {cand?.full_name || "Loading Candidate..."}
              </h3>
              <p className="truncate text-[11px] font-semibold text-slate-500">
                {cand
                  ? `${cand.email} • ${cand.total_experience_label}`
                  : "Fetching 360° profile"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs transition hover:bg-[#041E42] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Aligned 4-Tab Bar */}
        <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-slate-100 bg-[#F6F7F9] p-1.5">
          {[
            { id: "overview" as const, short: "Profile", full: "1. Profile" },
            { id: "career" as const, short: "Career", full: "2. Career" },
            { id: "resume" as const, short: "Resume", full: "3. Resume" },
            { id: "governance" as const, short: "Actions", full: "4. Actions" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`cursor-pointer truncate rounded-xl px-1.5 py-2 text-center text-[11px] font-extrabold transition-all duration-200 sm:text-xs ${
                activeTab === t.id
                  ? "bg-[#041E42] text-white shadow-2xs"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              <span className="sm:hidden">{t.short}</span>
              <span className="hidden sm:inline">{t.full}</span>
            </button>
          ))}
        </div>

        {/* Smooth Touch-Scrollable Content Area */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] sm:p-5 sm:pb-6">
          {detailQuery.isLoading || !cand ? (
            <div className="space-y-3">
              <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
              <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
            </div>
          ) : (
            <div
              key={activeTab}
              className="animate-[fadeIn_200ms_ease-out] space-y-4"
            >
              {/* TAB 1: PROFILE & PREFERENCES */}
              {activeTab === "overview" && (
                <>
                  <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[#F6F7F9] p-3.5 text-xs sm:grid-cols-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        City &amp; Track
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-extrabold text-[#041E42]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                        <span className="truncate">
                          {cand.current_city || "India"} ({cand.experience_mode})
                        </span>
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Completeness
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 font-extrabold text-[#041E42]">
                        <Award className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                        <span>
                          {cand.completeness_score}% • {cand.profile_status}
                        </span>
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Phone &amp; DOB
                      </p>
                      <p className="mt-0.5 truncate font-extrabold text-[#041E42]">
                        {cand.phone || "—"} • {cand.date_of_birth || "—"}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Expected CTC
                      </p>
                      <p className="mt-0.5 font-extrabold text-[#041E42]">
                        {cand.expected_annual_ctc_min != null
                          ? `₹${cand.expected_annual_ctc_min}–${cand.expected_annual_ctc_max ?? ""} LPA`
                          : "Not Specified"}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Notice / Work Mode
                      </p>
                      <p className="mt-0.5 truncate font-extrabold text-[#041E42]">
                        {cand.notice_period_days != null
                          ? `${cand.notice_period_days}d`
                          : cand.availability_type || "—"}{" "}
                        • {cand.work_mode || "Any"}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Account State
                      </p>
                      <p className="mt-0.5 font-extrabold text-[#041E42]">
                        {cand.account_status} (
                        {cand.is_verified ? "Verified" : "Unverified"})
                      </p>
                    </div>
                  </div>

                  {cand.headline && (
                    <div className="rounded-2xl border border-slate-200 p-3.5 text-xs">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Headline &amp; Summary
                      </p>
                      <p className="mt-1 font-extrabold text-[#041E42]">
                        {cand.headline}
                      </p>
                      {cand.about_me && (
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600">
                          {cand.about_me}
                        </p>
                      )}
                    </div>
                  )}

                  {(cand.linkedin_url || cand.portfolio_github_url) && (
                    <div className="flex flex-wrap gap-2">
                      {cand.linkedin_url && (
                        <a
                          href={cand.linkedin_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>LinkedIn</span>
                        </a>
                      )}
                      {cand.portfolio_github_url && (
                        <a
                          href={cand.portfolio_github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-extrabold text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Portfolio / GitHub</span>
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: EXPERIENCE, EDUCATION & SKILLS */}
              {activeTab === "career" && (
                <div className="space-y-4 text-xs">
                  {cand.skills.length > 0 && (
                    <div>
                      <p className="text-[10px] font-extrabold uppercase text-slate-500">
                        Skills ({cand.skills.length})
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {cand.skills.map((sk) => (
                          <span
                            key={sk.id}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                              sk.is_pinned
                                ? "bg-[#041E42] text-[#C69749]"
                                : "bg-[#F6F7F9] text-[#041E42]"
                            }`}
                          >
                            {sk.canonical_name || sk.raw_name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500">
                      <Briefcase className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Work Experience ({cand.experiences.length})</span>
                    </p>
                    {cand.experiences.length === 0 ? (
                      <p className="mt-1 text-slate-500">
                        No work history added.
                      </p>
                    ) : (
                      <div className="mt-1.5 space-y-2">
                        {cand.experiences.map((exp) => (
                          <div
                            key={exp.id}
                            className="rounded-xl border border-slate-200 p-3"
                          >
                            <p className="font-extrabold text-[#041E42]">
                              {exp.job_title} • {exp.company_name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {exp.start_year || "—"} –{" "}
                              {exp.is_current ? "Present" : exp.end_year || "—"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-slate-500">
                      <GraduationCap className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>Education ({cand.educations.length})</span>
                    </p>
                    {cand.educations.length === 0 ? (
                      <p className="mt-1 text-slate-500">
                        No education entries added.
                      </p>
                    ) : (
                      <div className="mt-1.5 space-y-2">
                        {cand.educations.map((ed) => (
                          <div
                            key={ed.id}
                            className="rounded-xl border border-slate-200 p-3"
                          >
                            <p className="font-extrabold text-[#041E42]">
                              {ed.qualification}{" "}
                              {ed.field_of_study
                                ? `(${ed.field_of_study})`
                                : ""}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {ed.institution} •{" "}
                              {ed.graduation_year || "Pursuing"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: RESUME FILE & CV INTELLIGENCE */}
              {activeTab === "resume" && (
                <div className="space-y-3.5 text-xs">
                  <div className="flex flex-col gap-3 rounded-2xl bg-[#F6F7F9] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-[#041E42]">
                        {cand.cv_filename || "No Resume Uploaded"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Quality: {cand.cv_quality_score ?? "—"} / 10 • 100-Pt
                        Match: {cand.cv_match_score ?? "—"}%
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                      {cand.cv_signed_view_url && (
                        <a
                          href={cand.cv_signed_view_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-3.5 py-2 font-extrabold text-white"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Open Resume</span>
                        </a>
                      )}

                      {cand.cv_filename && (
                        <button
                          type="button"
                          disabled={reanalyzeMutation.isPending}
                          onClick={() => reanalyzeMutation.mutate()}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#C69749] px-3 py-2 font-extrabold text-[#041E42]"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${
                              reanalyzeMutation.isPending ? "animate-spin" : ""
                            }`}
                          />
                          <span>Re-Analyze</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {cvDetailQuery.data?.raw_text_preview && (
                    <div>
                      <p className="text-[10px] font-extrabold uppercase text-slate-500">
                        Extracted Resume Text Preview
                      </p>
                      <pre className="mt-1.5 max-h-48 overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-slate-50 p-3 font-sans text-[11px] whitespace-pre-wrap text-slate-700">
                        {cvDetailQuery.data.raw_text_preview}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: PROFILE & ACCOUNT GOVERNANCE */}
              {activeTab === "governance" && (
                <div className="space-y-3.5 text-xs">
                  <div className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
                    <p className="flex items-center gap-1.5 font-extrabold text-[#041E42]">
                      <ShieldCheck className="h-4 w-4 text-[#C69749]" />
                      <span>
                        Candidate Profile Visibility ({cand.profile_status})
                      </span>
                    </p>
                    <input
                      type="text"
                      value={draftReason}
                      onChange={(e) => setDraftReason(e.target.value)}
                      placeholder="Reason required when reverting profile to DRAFT..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs text-[#041E42]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={
                          profileModMutation.isPending ||
                          cand.profile_status === "ACTIVE"
                        }
                        onClick={() =>
                          profileModMutation.mutate({ profile_status: "ACTIVE" })
                        }
                        className="cursor-pointer rounded-xl bg-emerald-600 py-2.5 font-extrabold text-white disabled:opacity-50"
                      >
                        Set ACTIVE
                      </button>
                      <button
                        type="button"
                        disabled={
                          profileModMutation.isPending ||
                          draftReason.trim().length < 5
                        }
                        onClick={() =>
                          profileModMutation.mutate({
                            profile_status: "DRAFT",
                            reason: draftReason.trim(),
                          })
                        }
                        className="cursor-pointer rounded-xl bg-slate-800 py-2.5 font-extrabold text-white disabled:opacity-50"
                      >
                        Revert to DRAFT
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
                    <p className="font-extrabold text-[#041E42]">
                      Account Access &amp; Sessions ({cand.account_status})
                    </p>
                    <input
                      type="text"
                      value={suspendReason}
                      onChange={(e) => setSuspendReason(e.target.value)}
                      placeholder="Audit reason (min 8 chars to suspend/activate)..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs text-[#041E42]"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        disabled={
                          accountStatusMutation.isPending ||
                          suspendReason.trim().length < 8
                        }
                        onClick={() =>
                          accountStatusMutation.mutate({
                            userId: cand.user_id,
                            account_status: "ACTIVE",
                            reason: suspendReason.trim(),
                          })
                        }
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2.5 font-extrabold text-white disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Activate</span>
                      </button>
                      <button
                        type="button"
                        disabled={
                          accountStatusMutation.isPending ||
                          suspendReason.trim().length < 8
                        }
                        onClick={() =>
                          accountStatusMutation.mutate({
                            userId: cand.user_id,
                            account_status: "SUSPENDED",
                            reason: suspendReason.trim(),
                          })
                        }
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-red-600 py-2.5 font-extrabold text-white disabled:opacity-50"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>Suspend</span>
                      </button>
                      <button
                        type="button"
                        disabled={revokeSessionsMutation.isPending}
                        onClick={() =>
                          revokeSessionsMutation.mutate(cand.user_id)
                        }
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-slate-900 py-2.5 font-extrabold text-white"
                      >
                        {revokeSessionsMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <LogOut className="h-3.5 w-3.5 text-[#C69749]" />
                        )}
                        <span>Logout</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}