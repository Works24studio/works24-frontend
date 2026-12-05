"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, GitCompare, Loader2, Lock } from "lucide-react";
import type {
  CvSyncApplyPayload,
  CvSyncComparisonResponse,
  EducationDecisionPayload,
  ExperienceDecisionPayload,
  SyncDiffStatus,
} from "@/types/cv-tools";

const STATUS_STYLE: Record<SyncDiffStatus, string> = {
  MATCHED: "border-emerald-200 bg-emerald-50 text-emerald-800",
  CONFLICT: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  NEW_IN_CV: "border-sky-200 bg-sky-50 text-sky-800",
  MISSING_IN_CV: "border-slate-200 bg-slate-100 text-slate-700",
  NEEDS_REVIEW: "border-amber-200 bg-amber-50 text-amber-800",
};

const STATUS_LABEL: Record<SyncDiffStatus, string> = {
  MATCHED: "Matches Profile",
  CONFLICT: "Different Details",
  NEW_IN_CV: "New on Resume",
  MISSING_IN_CV: "Only on Profile",
  NEEDS_REVIEW: "Worth Checking",
};

function CvSyncSkeleton() {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="h-4 w-32 animate-pulse rounded-full bg-[#FBF7F0]" />
          <div className="h-6 w-60 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-80 animate-pulse rounded-md bg-slate-100" />
        </div>
        <div className="h-14 w-48 animate-pulse rounded-xl bg-slate-100" />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-[#F6F7F9]"
          />
        ))}
      </div>
    </section>
  );
}

interface CvSyncDiffStageProps {
  unlocked: boolean;
  syncData?: CvSyncComparisonResponse;
  isLoading?: boolean;
  isApplying: boolean;
  onApplySync: (payload: CvSyncApplyPayload) => void;
}

export function CvSyncDiffStage({
  unlocked,
  syncData,
  isLoading = false,
  isApplying,
  onApplySync,
}: CvSyncDiffStageProps) {
  const [filterStatus, setFilterStatus] = useState<SyncDiffStatus | "ALL">("ALL");
  const [useCvName, setUseCvName] = useState(false);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [expDecisions, setExpDecisions] = useState<
    Record<number, ExperienceDecisionPayload>
  >({});
  const [eduDecisions, setEduDecisions] = useState<
    Record<number, EducationDecisionPayload>
  >({});

  const report = syncData?.sync_report;

  useEffect(() => {
    if (!report?.is_readable) return;
    setUseCvName(report.fields.full_name?.status === "NEW_IN_CV");
    const skillsObj =
      "new_in_cv" in report.skills ? report.skills : undefined;
    setSelectedSkills(skillsObj?.new_in_cv ?? []);

    const nextExp: Record<number, ExperienceDecisionPayload> = {};
    report.experiences.forEach((item, idx) => {
      if (item.status === "NEW_IN_CV") {
        nextExp[idx] = {
          action: "ADD_FROM_CV",
          profile_experience_id: item.profile_experience_id ?? null,
          cv_index: idx,
        };
      }
    });
    setExpDecisions(nextExp);

    const nextEdu: Record<number, EducationDecisionPayload> = {};
    report.educations.forEach((item, idx) => {
      if (item.status === "NEW_IN_CV") {
        nextEdu[idx] = {
          action: "ADD_FROM_CV",
          profile_education_id: item.profile_education_id ?? null,
          cv_index: idx,
        };
      }
    });
    setEduDecisions(nextEdu);
  }, [report]);

  if (isLoading && !report) {
    return <CvSyncSkeleton />;
  }

  if (!unlocked || !report?.is_readable) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-5 opacity-80 transition-all duration-300 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-400">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">
              Step 3 · Unlocks once your resume is compared with your profile
            </p>
            <h2 className="text-base font-semibold text-slate-600">
              Keep Your Resume &amp; Profile in Sync
            </h2>
          </div>
        </div>
      </section>
    );
  }

  const skillsObj =
    "shared_skills" in report.skills ? report.skills : undefined;

  const toggleSkill = (sk: string) => {
    setSelectedSkills((prev) =>
      prev.includes(sk) ? prev.filter((item) => item !== sk) : [...prev, sk]
    );
  };

  const handleApplySelected = () => {
    onApplySync({
      accept_all_cv_updates: false,
      use_cv_full_name: useCvName,
      add_skills: selectedSkills,
      experience_decisions: Object.values(expDecisions),
      education_decisions: Object.values(eduDecisions),
    });
  };

  const matchesFilter = (status: SyncDiffStatus) =>
    filterStatus === "ALL" || filterStatus === status;

  return (
    <section
      style={{ perspective: "1200px" }}
      className="animate-auth-enter space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_0_0_rgba(4,30,66,0.07)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]/80 hover:shadow-[0_16px_32px_-12px_rgba(4,30,66,0.15)] sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#041E42] text-xs font-semibold text-[#C69749]">
              3
            </span>
            <span className="text-xs font-medium tracking-wider text-[#9A6F26] uppercase">
              Step 3 · Profile Sync
            </span>
          </div>
          <h2 className="mt-1.5 flex items-center gap-2 text-lg font-semibold text-[#041E42] sm:text-xl">
            <GitCompare className="h-5 w-5 text-[#B28336]" />
            <span>{report.popup_summary.heading}</span>
          </h2>
          <p className="mt-1 text-xs font-medium text-[#041E42] sm:text-sm">
            {report.popup_summary.match_line} ·{" "}
            <span className="font-normal text-slate-600">
              {report.popup_summary.difference_line}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2.5 text-xs">
          <p className="font-semibold text-[#9A6F26]">{report.header_badge}</p>
          <p className="mt-0.5 text-slate-600">
            {report.earned_points} of {report.assessed_weight} checked points
            aligned
          </p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { key: "ALL", label: "Everything" },
            { key: "CONFLICT", label: "Different Details" },
            { key: "NEW_IN_CV", label: "New on Resume" },
            { key: "MISSING_IN_CV", label: "Only on Profile" },
            { key: "NEEDS_REVIEW", label: "Worth Checking" },
            { key: "MATCHED", label: "Already Matching" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterStatus(tab.key)}
            className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
              filterStatus === tab.key
                ? "bg-[#041E42] text-white"
                : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Name, Email & Phone Comparison */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {report.fields.full_name &&
          matchesFilter(report.fields.full_name.status) && (
            <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-white sm:text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#041E42]">Your Name</span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    STATUS_STYLE[report.fields.full_name.status]
                  }`}
                >
                  {STATUS_LABEL[report.fields.full_name.status]}
                </span>
              </div>
              <p className="mt-2.5 text-slate-600">
                Profile:{" "}
                <strong className="text-[#041E42]">
                  {report.fields.full_name.profile_value || "Not added"}
                </strong>
              </p>
              <p className="mt-1 text-slate-600">
                Resume:{" "}
                <strong className="text-[#041E42]">
                  {report.fields.full_name.cv_value || "Not found"}
                </strong>
              </p>
              {report.fields.full_name.status !== "MATCHED" &&
                report.fields.full_name.cv_value && (
                  <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-[#9A6F26]">
                    <input
                      type="checkbox"
                      checked={useCvName}
                      onChange={(e) => setUseCvName(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#041E42]"
                    />
                    <span>Update profile name to match resume</span>
                  </label>
                )}
            </div>
          )}

        {report.fields.email && matchesFilter(report.fields.email.status) && (
          <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#041E42]">Email</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  STATUS_STYLE[report.fields.email.status]
                }`}
              >
                {STATUS_LABEL[report.fields.email.status]}
              </span>
            </div>
            <p className="mt-2.5 font-mono text-xs text-slate-600">
              Profile: {report.fields.email.profile_value_masked || "—"}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-600">
              Resume: {report.fields.email.cv_value_masked || "—"}
            </p>
          </div>
        )}

        {report.fields.phone && matchesFilter(report.fields.phone.status) && (
          <div className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#041E42]">Phone Number</span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  STATUS_STYLE[report.fields.phone.status]
                }`}
              >
                {STATUS_LABEL[report.fields.phone.status]}
              </span>
            </div>
            <p className="mt-2.5 font-mono text-xs text-slate-600">
              Profile: {report.fields.phone.profile_value_masked || "—"}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-600">
              Resume: {report.fields.phone.cv_value_masked || "—"}
            </p>
          </div>
        )}
      </div>

      {/* Work Experience Comparison */}
      {report.experiences.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
            Work Experience ({report.experiences.length})
          </h3>
          <div className="space-y-2.5">
            {report.experiences
              .map((exp, idx) => ({ exp, idx }))
              .filter(({ exp }) => matchesFilter(exp.status))
              .map(({ exp, idx }) => (
                <div
                  key={`${exp.status}-${idx}`}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-white sm:text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_STYLE[exp.status]
                      }`}
                    >
                      {STATUS_LABEL[exp.status]}
                    </span>
                    {exp.date_notes && exp.date_notes.length > 0 && (
                      <span className="text-xs font-medium text-[#9A6F26]">
                        {exp.date_notes.join(" · ")}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                      <p className="text-[11px] font-medium text-slate-400 uppercase">
                        Your Profile
                      </p>
                      {exp.profile_value ? (
                        <p className="mt-0.5 font-medium text-[#041E42]">
                          {exp.profile_value.job_title} at{" "}
                          {exp.profile_value.company_name} (
                          {exp.profile_value.start_year})
                        </p>
                      ) : (
                        <p className="mt-0.5 text-slate-400">Not listed</p>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                      <p className="text-[11px] font-medium text-slate-400 uppercase">
                        Your Resume
                      </p>
                      {exp.cv_value ? (
                        <p className="mt-0.5 font-medium text-[#041E42]">
                          {exp.cv_value.job_title} at{" "}
                          {exp.cv_value.company_name} (
                          {exp.cv_value.start_year})
                        </p>
                      ) : (
                        <p className="mt-0.5 text-slate-400">Not listed</p>
                      )}
                    </div>
                  </div>

                  {exp.status !== "MATCHED" &&
                    exp.status !== "MISSING_IN_CV" &&
                    exp.cv_value && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {exp.status === "NEW_IN_CV" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpDecisions((prev) => ({
                                ...prev,
                                [idx]: {
                                  action: "ADD_FROM_CV",
                                  profile_experience_id:
                                    exp.profile_experience_id ?? null,
                                  cv_index: idx,
                                },
                              }))
                            }
                            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                              expDecisions[idx]?.action === "ADD_FROM_CV"
                                ? "bg-[#041E42] text-white"
                                : "border border-[#C69749] bg-white text-[#9A6F26] hover:bg-[#FBF7F0]"
                            }`}
                          >
                            Add Role to Profile
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setExpDecisions((prev) => ({
                                  ...prev,
                                  [idx]: {
                                    action: "USE_CV",
                                    profile_experience_id:
                                      exp.profile_experience_id ?? null,
                                    cv_index: idx,
                                  },
                                }))
                              }
                              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                expDecisions[idx]?.action === "USE_CV"
                                  ? "bg-[#041E42] text-white"
                                  : "border border-[#C69749] bg-white text-[#9A6F26] hover:bg-[#FBF7F0]"
                              }`}
                            >
                              Use Resume Details
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpDecisions((prev) => ({
                                  ...prev,
                                  [idx]: {
                                    action: "KEEP_PROFILE",
                                    profile_experience_id:
                                      exp.profile_experience_id ?? null,
                                    cv_index: idx,
                                  },
                                }))
                              }
                              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                                expDecisions[idx]?.action === "KEEP_PROFILE"
                                  ? "bg-[#041E42] text-white"
                                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              Keep Profile Details
                            </button>
                          </>
                        )}
                      </div>
                    )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Education Comparison */}
      {report.educations.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#041E42] sm:text-base">
            Education ({report.educations.length})
          </h3>
          <div className="space-y-2">
            {report.educations
              .map((ed, idx) => ({ ed, idx }))
              .filter(({ ed }) => matchesFilter(ed.status))
              .map(({ ed, idx }) => (
                <div
                  key={`${ed.status}-${idx}`}
                  className="animate-auth-enter rounded-xl border border-slate-200 bg-[#F6F7F9]/60 p-3.5 text-xs sm:text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#041E42]">
                      {ed.cv_value?.qualification ||
                        ed.profile_value?.qualification ||
                        "Qualification"}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_STYLE[ed.status]
                      }`}
                    >
                      {STATUS_LABEL[ed.status]}
                    </span>
                  </div>
                  {ed.status === "NEW_IN_CV" && ed.cv_value && (
                    <button
                      type="button"
                      onClick={() =>
                        setEduDecisions((prev) => ({
                          ...prev,
                          [idx]: {
                            action: "ADD_FROM_CV",
                            profile_education_id:
                              ed.profile_education_id ?? null,
                            cv_index: idx,
                          },
                        }))
                      }
                      className={`mt-2 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        eduDecisions[idx]?.action === "ADD_FROM_CV"
                          ? "bg-[#041E42] text-white"
                          : "border border-[#C69749] bg-white text-[#9A6F26] hover:bg-[#FBF7F0]"
                      }`}
                    >
                      Add Education to Profile
                    </button>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Skills Alignment */}
      {skillsObj &&
        (skillsObj.new_in_cv.length > 0 || skillsObj.shared_skills.length > 0) && (
          <div className="rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 text-xs sm:text-sm">
            <h3 className="font-semibold text-[#041E42]">Skills</h3>

            {skillsObj.new_in_cv.length > 0 && (
              <div className="mt-2.5">
                <p className="text-xs font-medium text-[#9A6F26]">
                  Found on your resume — pick the skills you want on your profile:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {skillsObj.new_in_cv.map((sk) => {
                    const checked = selectedSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => toggleSkill(sk)}
                        className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                          checked
                            ? "bg-[#041E42] text-white"
                            : "border border-[#C69749] bg-white text-[#9A6F26] hover:bg-[#FBF7F0]"
                        }`}
                      >
                        {checked ? "✓ " : "+ "}
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {skillsObj.shared_skills.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium text-emerald-700">
                  Already matching ({skillsObj.shared_skills.length}):
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {skillsObj.shared_skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {/* Save Buttons */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={isApplying}
          onClick={handleApplySelected}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-white px-5 py-2.5 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:opacity-60 sm:w-auto sm:text-sm"
        >
          {isApplying && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>Save Selected Changes</span>
        </button>

        <button
          type="button"
          disabled={isApplying}
          onClick={() => onApplySync({ accept_all_cv_updates: true })}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 disabled:opacity-60 sm:w-auto sm:text-sm"
        >
          {isApplying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#C69749]" />
          )}
          <span>Sync All Resume Updates</span>
        </button>
      </div>
    </section>
  );
}