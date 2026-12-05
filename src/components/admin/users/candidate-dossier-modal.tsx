"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Briefcase,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  FolderGit2,
  GraduationCap,
  History,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { adminUsersGovernanceApi } from "@/lib/api/admin-users-governance";
import { extractApiErrorMessage } from "@/lib/api/client";
import type { SideToastState } from "@/components/shared/side-toast";

export type CandidateDossierTabKey =
  | "overview"
  | "career"
  | "cv_ai"
  | "ats_governance";

interface CandidateDossierModalProps {
  profileId: string | null;
  initialTab?: CandidateDossierTabKey;
  onClose: () => void;
  onNotify?: (toast: SideToastState) => void;
  onToast?: (toast: SideToastState) => void;
}

const INITIAL_VISIBLE_SKILLS = 12;

function formatLpaFromInr(amount?: number | null): string | null {
  if (amount === null || amount === undefined) return null;
  const lpa = amount / 100000;
  return `${Number.isInteger(lpa) ? lpa : lpa.toFixed(1)} LPA`;
}

export function CandidateDossierModal({
  profileId,
  initialTab = "overview",
  onClose,
  onNotify,
  onToast,
}: CandidateDossierModalProps) {
  const notify = onNotify ?? onToast ?? (() => {});
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [activeTab, setActiveTab] =
    useState<CandidateDossierTabKey>(initialTab);
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [draftReason, setDraftReason] = useState("");
  const [accountReason, setAccountReason] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!profileId) return;
    setActiveTab(initialTab);
    setShowAllSkills(false);
    setDraftReason("");
    setAccountReason("");
  }, [profileId, initialTab]);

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
      setAccountReason("");
      onClose();
    }, 220);
  };

  const detailQuery = useQuery({
    queryKey: ["admin-candidate-detail", profileId],
    queryFn: () => adminUsersGovernanceApi.getCandidateDetail(profileId!),
    enabled: Boolean(profileId),
  });

  const detail = detailQuery.data;

  const appsQuery = useQuery({
    queryKey: ["admin-candidate-apps", detail?.user_id, profileId],
    queryFn: () =>
      adminUsersGovernanceApi.getCandidateApplications(
        detail!.user_id,
        profileId!
      ),
    enabled: Boolean(
      detail?.user_id && profileId && activeTab === "ats_governance"
    ),
  });

  const profileStatusMutation = useMutation({
    mutationFn: (payload: {
      profile_status: "ACTIVE" | "DRAFT";
      reason?: string;
    }) => adminUsersGovernanceApi.moderateCandidateProfile(profileId!, payload),
    onSuccess: (updated) => {
      setDraftReason("");
      queryClient.setQueryData(["admin-candidate-detail", profileId], updated);
      queryClient.invalidateQueries({ queryKey: ["admin-candidates-list"] });
      notify({
        type: "success",
        title: "Profile Status Updated",
        message: `${updated.full_name}'s profile is now ${updated.profile_status.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      notify({
        type: "error",
        title: "Could Not Update Profile",
        message: extractApiErrorMessage(err),
      }),
  });

  const accountStatusMutation = useMutation({
    mutationFn: (payload: {
      userId: string;
      account_status: "ACTIVE" | "SUSPENDED";
      reason: string;
    }) =>
      adminUsersGovernanceApi.updateCandidateUserAccountStatus(payload.userId, {
        account_status: payload.account_status,
        reason: payload.reason,
      }),
    onSuccess: (res) => {
      setAccountReason("");
      queryClient.invalidateQueries({
        queryKey: ["admin-candidate-detail", profileId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-candidates-list"] });
      notify({
        type: "success",
        title: "Account Status Updated",
        message: `${res.email} is now ${res.account_status.toLowerCase()}.`,
      });
    },
    onError: (err) =>
      notify({
        type: "error",
        title: "Account Action Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const reanalyzeCvMutation = useMutation({
    mutationFn: () => adminUsersGovernanceApi.forceReanalyzeCv(profileId!),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-candidate-detail", profileId],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-candidates-list"] });
      notify({
        type: "success",
        title: "Resume Re-Checked",
        message: "Updated resume quality and match scores are ready.",
      });
    },
    onError: (err) =>
      notify({
        type: "error",
        title: "Resume Check Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const revokeSessionsMutation = useMutation({
    mutationFn: (userId: string) =>
      adminUsersGovernanceApi.revokeUserSessions(userId),
    onSuccess: (res) =>
      notify({
        type: "success",
        title: "Sessions Signed Out",
        message:
          res.message || "All active login sessions for this user were ended.",
      }),
    onError: (err) =>
      notify({
        type: "error",
        title: "Could Not Sign Out Sessions",
        message: extractApiErrorMessage(err),
      }),
  });

  if (!mounted || !profileId) return null;

  const minCtcLabel = formatLpaFromInr(detail?.expected_annual_ctc_min);
  const maxCtcLabel = formatLpaFromInr(detail?.expected_annual_ctc_max);
  const allSkills = detail?.skills ?? [];
  const visibleSkills = showAllSkills
    ? allSkills
    : allSkills.slice(0, INITIAL_VISIBLE_SKILLS);
  const hiddenSkillsCount = Math.max(
    0,
    allSkills.length - INITIAL_VISIBLE_SKILLS
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="candidate-dossier-heading"
      onClick={handleClose}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 px-0 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs transition-opacity duration-220 ease-out sm:items-center sm:p-5 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[84dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/90 bg-white text-[#041E42] shadow-2xl transition-all duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-h-[86dvh] sm:rounded-3xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-[0.98] opacity-0"
        }`}
      >
        {/* Mobile Sheet Pill */}
        <div className="flex shrink-0 justify-center bg-[#F6F7F9]/90 pt-2.5 pb-1 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Sticky Top Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200/80 bg-[#F6F7F9]/90 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="candidate-dossier-heading"
                className="truncate text-base font-semibold text-[#041E42] sm:text-xl"
              >
                {detail?.full_name || "Loading candidate profile..."}
              </h2>
              {detail && (
                <>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-200 ${
                      detail.profile_status === "ACTIVE"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                    }`}
                  >
                    Profile: {detail.profile_status}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors duration-200 ${
                      detail.account_status === "ACTIVE"
                        ? "border-sky-200 bg-sky-50 text-sky-800"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    Account: {detail.account_status}
                  </span>
                </>
              )}
            </div>

            {detail && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                  <span className="truncate">{detail.email}</span>
                </span>
                {detail.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                    <span>{detail.phone}</span>
                  </span>
                )}
                {detail.current_city && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
                    <span>{detail.current_city}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close candidate profile"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all duration-150 hover:border-slate-300 hover:bg-slate-100 hover:text-[#041E42] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Screen Tab Bar */}
        <div className="shrink-0 overflow-x-auto border-b border-slate-200/80 bg-white px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex w-max min-w-full items-center gap-2">
            {(
              [
                {
                  key: "overview",
                  label: "Overview & Preferences",
                  short: "Overview",
                },
                {
                  key: "career",
                  label: "Experience, Edu & Skills",
                  short: "Career & Skills",
                },
                {
                  key: "cv_ai",
                  label: "Resume & CV Scores",
                  short: "Resume & CV",
                },
                {
                  key: "ats_governance",
                  label: "Jobs / ATS & Actions",
                  short: "Jobs & Actions",
                },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-4 sm:text-sm ${
                    isActive
                      ? "bg-[#041E42] text-white shadow-xs"
                      : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
                  }`}
                >
                  <span className="sm:hidden">{tab.short}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Smooth Touch-Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-8 [webkit-overflow-scrolling:touch] sm:p-6">
          {detailQuery.isLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-2xl bg-[#F6F7F9]"
                  />
                ))}
              </div>
              <div className="h-28 animate-pulse rounded-2xl bg-[#F6F7F9]" />
              <div className="h-36 animate-pulse rounded-2xl bg-[#F6F7F9]" />
            </div>
          ) : detailQuery.isError || !detail ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs text-red-700 sm:text-sm">
              Could not load this candidate profile. Please close and try again.
            </div>
          ) : (
            <div
              key={activeTab}
              className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
            >
              {activeTab === "overview" && (
                <div className="space-y-4 sm:space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/75 p-3.5 transition-colors duration-200 hover:border-[#C69749]/70">
                      <p className="text-[11px] font-medium text-slate-500">
                        Experience
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#041E42]">
                        {detail.total_experience_label}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {detail.experience_mode}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/75 p-3.5 transition-colors duration-200 hover:border-[#C69749]/70">
                      <p className="text-[11px] font-medium text-slate-500">
                        Completeness
                      </p>
                      <p className="mt-1 text-sm font-semibold text-emerald-700">
                        {detail.completeness_score}%
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {detail.missing_items.length} items missing
                      </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/75 p-3.5 transition-colors duration-200 hover:border-[#C69749]/70">
                      <p className="text-[11px] font-medium text-slate-500">
                        Expected CTC
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#041E42]">
                        {minCtcLabel || maxCtcLabel
                          ? `${minCtcLabel ?? "—"} – ${maxCtcLabel ?? "—"}`
                          : "Not specified"}
                      </p>
                      <p className="text-[11px] text-slate-500">Annual pay</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/75 p-3.5 transition-colors duration-200 hover:border-[#C69749]/70">
                      <p className="text-[11px] font-medium text-slate-500">
                        Availability
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#041E42]">
                        {detail.notice_period_days === 0
                          ? "Immediate"
                          : detail.notice_period_days != null
                            ? `${detail.notice_period_days} days`
                            : detail.availability_type || "Not set"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {detail.work_mode || "Any work mode"}
                      </p>
                    </div>
                  </div>

                  {(detail.headline || detail.about_me) && (
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                      {detail.headline && (
                        <p className="text-sm font-semibold text-[#041E42]">
                          {detail.headline}
                        </p>
                      )}
                      {detail.about_me && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                          {detail.about_me}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-[#041E42]">
                        Preferred Roles
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {detail.preferred_job_roles.length > 0 ? (
                          detail.preferred_job_roles.map((r) => (
                            <span
                              key={r}
                              className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 text-xs font-medium text-slate-700"
                            >
                              {r}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">
                            None listed
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#041E42]">
                        Preferred Locations
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {detail.preferred_work_locations.length > 0 ? (
                          detail.preferred_work_locations.map((loc) => (
                            <span
                              key={loc}
                              className="rounded-lg border border-[#C69749]/60 bg-[#FBF7F0] px-2.5 py-1 text-xs font-medium text-[#9A6F26]"
                            >
                              {loc}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">
                            None listed
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#041E42]">
                        Preferred Industries &amp; Job Types
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {[
                          ...detail.preferred_industries,
                          ...detail.preferred_employment_types,
                        ].join(" · ") || "Open to all"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#041E42]">
                        Links &amp; Personal Info
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                        {detail.linkedin_url && (
                          <a
                            href={detail.linkedin_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#9A6F26] transition-colors hover:text-[#041E42]"
                          >
                            <span>LinkedIn</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {detail.portfolio_github_url && (
                          <a
                            href={detail.portfolio_github_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#9A6F26] transition-colors hover:text-[#041E42]"
                          >
                            <span>Portfolio / GitHub</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {detail.date_of_birth && (
                          <span className="text-slate-500">
                            DOB: {detail.date_of_birth}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "career" && (
                <div className="space-y-4 sm:space-y-5">
                  {/* Collapsible Skills Section */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        Skills ({allSkills.length})
                      </h3>
                      {hiddenSkillsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAllSkills((prev) => !prev)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-1 text-xs font-medium text-[#041E42] transition-all duration-150 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                        >
                          <span>
                            {showAllSkills
                              ? "Show fewer"
                              : `Show all ${allSkills.length}`}
                          </span>
                          {showAllSkills ? (
                            <ChevronUp className="h-3.5 w-3.5 text-[#B28336]" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-[#B28336]" />
                          )}
                        </button>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {visibleSkills.length > 0 ? (
                        visibleSkills.map((sk) => (
                          <span
                            key={sk.id}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                              sk.is_pinned
                                ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                                : "border-slate-200 bg-[#F6F7F9] text-slate-700"
                            }`}
                          >
                            {sk.canonical_name || sk.raw_name}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-400">
                          No skills added yet.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Work Experience */}
                  <div className="space-y-2.5">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>Work Experience ({detail.experiences.length})</span>
                    </h3>
                    {detail.experiences.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 text-xs text-slate-500">
                        No work experience entries listed.
                      </p>
                    ) : (
                      detail.experiences.map((exp) => (
                        <div
                          key={exp.id}
                          className="rounded-2xl border border-slate-200/90 bg-white p-4 transition-colors duration-150 hover:border-slate-300 sm:p-5"
                        >
                          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                            <p className="text-sm font-semibold text-[#041E42]">
                              {exp.job_title}{" "}
                              <span className="font-normal text-slate-400">
                                ·
                              </span>{" "}
                              <span className="font-medium text-slate-700">
                                {exp.company_name}
                              </span>
                            </p>
                            <span className="shrink-0 text-xs font-medium text-slate-500">
                              {exp.start_month}/{exp.start_year} –{" "}
                              {exp.is_current
                                ? "Present"
                                : `${exp.end_month ?? ""}/${exp.end_year ?? ""}`}
                            </span>
                          </div>
                          {exp.description && (
                            <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-slate-600 sm:text-sm">
                              {exp.description}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Education */}
                  <div className="space-y-2.5">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      <GraduationCap className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>Education ({detail.educations.length})</span>
                    </h3>
                    {detail.educations.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 bg-[#F6F7F9] p-4 text-xs text-slate-500">
                        No education entries listed.
                      </p>
                    ) : (
                      detail.educations.map((ed) => (
                        <div
                          key={ed.id}
                          className="rounded-2xl border border-slate-200/90 bg-white p-4 text-xs"
                        >
                          <p className="font-semibold text-[#041E42]">
                            {ed.qualification}
                            {ed.field_of_study ? ` (${ed.field_of_study})` : ""}
                          </p>
                          <p className="mt-0.5 text-slate-600">
                            {ed.institution}
                            {ed.graduation_year
                              ? ` · Class of ${ed.graduation_year}`
                              : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {(detail.projects.length > 0 ||
                    detail.certifications.length > 0) && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2 rounded-2xl border border-slate-200/90 bg-white p-4">
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42]">
                          <FolderGit2 className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>Projects ({detail.projects.length})</span>
                        </h3>
                        {detail.projects.map((p) => (
                          <div key={p.id} className="text-xs text-slate-600">
                            <p className="font-semibold text-[#041E42]">
                              {p.project_name}
                            </p>
                            {p.description && (
                              <p className="line-clamp-2">{p.description}</p>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2 rounded-2xl border border-slate-200/90 bg-white p-4">
                        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42]">
                          <Award className="h-3.5 w-3.5 text-[#B28336]" />
                          <span>
                            Certifications ({detail.certifications.length})
                          </span>
                        </h3>
                        {detail.certifications.map((c) => (
                          <div key={c.id} className="text-xs text-slate-600">
                            <p className="font-semibold text-[#041E42]">
                              {c.certification_name}
                            </p>
                            <p>
                              {c.issuing_organisation}
                              {c.issue_year ? ` · ${c.issue_year}` : ""}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "cv_ai" && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-[#F6F7F9]/80 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText className="h-6 w-6 shrink-0 text-[#B28336]" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#041E42]">
                          {detail.cv_filename || "No resume uploaded yet"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {detail.cv_uploaded_at
                            ? `Uploaded ${new Date(
                                detail.cv_uploaded_at
                              ).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}`
                            : "Candidate has not attached a resume file"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {detail.cv_signed_view_url && (
                        <a
                          href={detail.cv_signed_view_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-all duration-150 hover:bg-[#0A2E5C] active:scale-[0.98]"
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Open Resume</span>
                        </a>
                      )}
                      {detail.cv_analysis.has_cv && (
                        <button
                          type="button"
                          disabled={reanalyzeCvMutation.isPending}
                          onClick={() => reanalyzeCvMutation.mutate()}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:bg-[#FBF7F0] active:scale-[0.98] disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${
                              reanalyzeCvMutation.isPending ? "animate-spin" : ""
                            }`}
                          />
                          <span>Re-Check Resume</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Resume Quality Score
                      </p>
                      <p className="mt-1.5 text-2xl font-semibold text-[#041E42]">
                        {detail.cv_quality_score != null
                          ? `${detail.cv_quality_score}/10`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Resume ↔ Profile Match
                      </p>
                      <p className="mt-1.5 text-2xl font-semibold text-[#9A6F26]">
                        {detail.cv_match_score != null
                          ? `${detail.cv_match_score}%`
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                      <p className="text-xs font-medium text-slate-500">
                        Sync Status
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-[#041E42]">
                        {detail.cv_analysis.sync_badge ||
                          (detail.cv_analysis.is_readable === false
                            ? "Unreadable PDF"
                            : "Standard")}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "ats_governance" && (
                <div className="space-y-4 sm:space-y-5">
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        <Briefcase className="h-3.5 w-3.5 text-[#B28336]" />
                        <span>Job Applications &amp; Pipeline</span>
                      </h3>
                      <span className="text-xs font-medium text-slate-500">
                        {appsQuery.data?.total ?? 0} applications
                      </span>
                    </div>

                    {appsQuery.isLoading ? (
                      <div className="mt-3 space-y-2">
                        <div className="h-12 animate-pulse rounded-xl bg-[#F6F7F9]" />
                        <div className="h-12 animate-pulse rounded-xl bg-[#F6F7F9]" />
                      </div>
                    ) : (appsQuery.data?.items ?? []).length === 0 ? (
                      <p className="mt-3 rounded-xl bg-[#F6F7F9] p-3.5 text-xs text-slate-600">
                        No job applications recorded yet for this candidate.
                      </p>
                    ) : (
                      <div className="mt-3 divide-y divide-slate-100">
                        {(appsQuery.data?.items ?? []).map((app) => (
                          <div
                            key={app.application_id}
                            className="flex flex-col justify-between gap-2 py-2.5 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#041E42] sm:text-sm">
                                {app.job_title}
                              </p>
                              <p className="text-xs text-slate-500">
                                {app.hiring_organisation_display} · Applied{" "}
                                {new Date(app.applied_at).toLocaleDateString(
                                  "en-IN"
                                )}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {app.ai_match_score != null && (
                                <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-[11px] font-medium text-[#C69749]">
                                  {app.ai_match_score}% Fit
                                </span>
                              )}
                              <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
                                {app.status.replaceAll("_", " ")}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
                      <UserCheck className="h-4 w-4 text-[#B28336]" />
                      <span>Profile Visibility Control</span>
                    </h3>
                    <p className="text-xs text-slate-600">
                      Moving an active profile back to <strong>Draft</strong>{" "}
                      hides it from hiring teams and emails the candidate with
                      your note.
                    </p>
                    {detail.profile_status === "ACTIVE" ? (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={draftReason}
                          onChange={(e) => setDraftReason(e.target.value)}
                          placeholder="Reason for moving profile back to Draft (required)..."
                          className="flex-1 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
                        />
                        <button
                          type="button"
                          disabled={
                            profileStatusMutation.isPending ||
                            draftReason.trim().length < 3
                          }
                          onClick={() =>
                            profileStatusMutation.mutate({
                              profile_status: "DRAFT",
                              reason: draftReason.trim(),
                            })
                          }
                          className="cursor-pointer rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:bg-[#C69749] hover:text-[#041E42] active:scale-[0.98] disabled:opacity-50"
                        >
                          Move to Draft
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={profileStatusMutation.isPending}
                        onClick={() =>
                          profileStatusMutation.mutate({
                            profile_status: "ACTIVE",
                          })
                        }
                        className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-all duration-150 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
                      >
                        Activate Candidate Profile
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-4">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#041E42] sm:text-sm">
                      <ShieldAlert className="h-4 w-4 text-red-600" />
                      <span>Account Access &amp; Sessions</span>
                    </h3>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={accountReason}
                        onChange={(e) => setAccountReason(e.target.value)}
                        placeholder={
                          detail.account_status === "ACTIVE"
                            ? "Reason for suspending user account..."
                            : "Reason for reactivating user account..."
                        }
                        className="flex-1 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3.5 py-2 text-xs text-[#041E42] transition-colors focus:border-[#041E42] focus:bg-white focus:outline-none sm:text-sm"
                      />
                      <button
                        type="button"
                        disabled={
                          accountStatusMutation.isPending ||
                          accountReason.trim().length < 3
                        }
                        onClick={() =>
                          accountStatusMutation.mutate({
                            userId: detail.user_id,
                            account_status:
                              detail.account_status === "ACTIVE"
                                ? "SUSPENDED"
                                : "ACTIVE",
                            reason: accountReason.trim(),
                          })
                        }
                        className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-medium text-white transition-all duration-150 active:scale-[0.98] disabled:opacity-50 ${
                          detail.account_status === "ACTIVE"
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-emerald-600 hover:bg-emerald-700"
                        }`}
                      >
                        {detail.account_status === "ACTIVE"
                          ? "Suspend Account"
                          : "Reactivate Account"}
                      </button>
                      <button
                        type="button"
                        disabled={revokeSessionsMutation.isPending}
                        onClick={() =>
                          revokeSessionsMutation.mutate(detail.user_id)
                        }
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#041E42] transition-all duration-150 hover:bg-slate-50 active:scale-[0.98]"
                      >
                        {revokeSessionsMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B28336]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#B28336]" />
                        )}
                        <span>Sign Out All Devices</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      <History className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>
                        Recent Governance History (
                        {detail.recent_admin_actions.length})
                      </span>
                    </h3>
                    {detail.recent_admin_actions.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">
                        No admin actions logged yet.
                      </p>
                    ) : (
                      <div className="mt-2.5 divide-y divide-slate-100 text-xs">
                        {detail.recent_admin_actions.map((log) => (
                          <div
                            key={log.id}
                            className="flex items-center justify-between py-2"
                          >
                            <span className="font-medium text-[#041E42]">
                              {log.action.replaceAll("_", " ")}
                            </span>
                            <span className="text-slate-500">
                              {new Date(log.created_at).toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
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