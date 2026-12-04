"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Shield,
  Sparkles,FileCheck,
} from "lucide-react";
import type { CvSyncComparisonResponse, SyncDiffStatus } from "@/types/candidate";

interface CvSyncDiffStudioProps {
  syncData?: CvSyncComparisonResponse;
  isLoading: boolean;
  isApplying: boolean;
  onAcceptAll: () => void;
  onSaveSelected: (payload: {
    use_cv_full_name: boolean;
    add_skills: string[];
    experience_decisions: Array<{
      action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
      profile_experience_id?: string | null;
      cv_index?: number | null;
    }>;
    education_decisions: Array<{
      action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
      profile_education_id?: string | null;
      cv_index?: number | null;
    }>;
  }) => void;
}

const STATUS_BADGE: Record<
  SyncDiffStatus,
  { label: string; className: string }
> = {
  MATCHED: {
    label: "Matched",
    className: "bg-emerald-600 text-white",
  },
  CONFLICT: {
    label: "Conflict",
    className: "bg-amber-600 text-white",
  },
  NEW_IN_CV: {
    label: "New in CV",
    className: "bg-emerald-700 text-white",
  },
  MISSING_IN_CV: {
    label: "Only in Profile",
    className: "bg-slate-700 text-white",
  },
  NEEDS_REVIEW: {
    label: "Needs Review",
    className: "bg-sky-700 text-white",
  },
};

export function CvSyncDiffStudio({
  syncData,
  isLoading,
  isApplying,
  onAcceptAll,
  onSaveSelected,
}: CvSyncDiffStudioProps) {
  const [showMatched, setShowMatched] = useState(false);
  const [useCvName, setUseCvName] = useState(false);
  const [selectedNewSkills, setSelectedNewSkills] = useState<string[]>([]);
  const [expChoices, setExpChoices] = useState<
    Record<number, "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV">
  >({});
  const [eduChoices, setEduChoices] = useState<
    Record<number, "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV">
  >({});

  const report = syncData?.sync_report;

  useEffect(() => {
    if (!report) return;
    setUseCvName(report.fields.full_name?.status === "NEW_IN_CV");
    setSelectedNewSkills(report.skills?.new_in_cv ?? []);

    const nextExp: Record<number, "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV"> = {};
    report.experiences.forEach((item, idx) => {
      if (item.status === "NEW_IN_CV") nextExp[idx] = "ADD_FROM_CV";
    });
    setExpChoices(nextExp);

    const nextEdu: Record<number, "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV"> = {};
    report.educations.forEach((item, idx) => {
      if (item.status === "NEW_IN_CV") nextEdu[idx] = "ADD_FROM_CV";
    });
    setEduChoices(nextEdu);
  }, [report]);

  if (isLoading) {
    return (
      <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" />
    );
  }

  if (!report) return null;

  const toggleSkillSelection = (skill: string) => {
    setSelectedNewSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleSaveSelectedClick = () => {
    const experience_decisions = report.experiences
      .map((card, idx) => {
        const chosen = expChoices[idx];
        if (!chosen) return null;
        return {
          action: chosen,
          profile_experience_id: card.profile_experience_id ?? null,
          cv_index: idx,
        };
      })
      .filter(Boolean) as Array<{
      action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
      profile_experience_id?: string | null;
      cv_index?: number | null;
    }>;

    const education_decisions = report.educations
      .map((card, idx) => {
        const chosen = eduChoices[idx];
        if (!chosen) return null;
        return {
          action: chosen,
          profile_education_id: card.profile_education_id ?? null,
          cv_index: idx,
        };
      })
      .filter(Boolean) as Array<{
      action: "USE_CV" | "KEEP_PROFILE" | "ADD_FROM_CV";
      profile_education_id?: string | null;
      cv_index?: number | null;
    }>;

    onSaveSelected({
      use_cv_full_name: useCvName,
      add_skills: selectedNewSkills,
      experience_decisions,
      education_decisions,
    });
  };

  const nameField = report.fields.full_name;
  const emailField = report.fields.email;
  const phoneField = report.fields.phone;

  return (
    <section
      id="sync-studio"
      className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6"
    >
      {/* Header & Dynamic Match Score Badge */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
              100-Point CV &amp; Profile Match
            </h2>
            <span className="rounded-full bg-[#041E42] px-3 py-1 text-xs font-extrabold text-[#C69749]">
              {report.header_badge}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            {report.popup_summary.difference_line}
          </p>
        </div>

        {/* Adaptive Solid Bulk & Selective Action Buttons */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-center">
          <button
            type="button"
            disabled={isApplying}
            onClick={onAcceptAll}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] disabled:opacity-60 lg:w-auto"
          >
            <FileCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Accept All CV Updates</span>
          </button>

          <button
            type="button"
            disabled={isApplying}
            onClick={handleSaveSelectedClick}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0A2E5C] disabled:opacity-60 lg:w-auto"
          >
            {isApplying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
            )}
            <span>Save Selected Changes</span>
          </button>
        </div>
      </div>

      {/* Collapsed Matched Toggle Bar */}
      <div className="mt-4 flex flex-col gap-2.5 rounded-xl bg-[#F6F7F9] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <span className="text-xs font-bold text-slate-600">
          Score Earned:{" "}
          <strong className="text-[#041E42]">
            {report.earned_points} / {report.assessed_weight}
          </strong>{" "}
          applicable points
        </span>
        <button
          type="button"
          onClick={() => setShowMatched((prev) => !prev)}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#041E42] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
        >
          <span>{showMatched ? "Hide matched fields" : "Show matched fields"}</span>
          {showMatched ? (
            <ChevronUp className="h-3.5 w-3.5 text-[#C69749]" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-[#C69749]" />
          )}
        </button>
      </div>

      {/* Side-by-Side Comparison Cards */}
      <div className="mt-5 space-y-4">
        {/* 1. Identity Block */}
        {nameField && (showMatched || nameField.status !== "MATCHED") && (
          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Full Name (10 pts)
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  STATUS_BADGE[nameField.status].className
                }`}
              >
                {STATUS_BADGE[nameField.status].label}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F6F7F9] p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Works24 Profile
                </p>
                <p className="mt-1 break-words text-sm font-bold text-[#041E42]">
                  {nameField.profile_value || "Not set"}
                </p>
              </div>
              <div className="rounded-xl bg-[#FBF7F0] p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">
                  Extracted from CV
                </p>
                <p className="mt-1 break-words text-sm font-bold text-[#041E42]">
                  {nameField.cv_value || "Not detected"}
                </p>
              </div>
            </div>

            {nameField.cv_value && nameField.status !== "MATCHED" && (
              <div className="mt-3 flex flex-col gap-2.5 border-t border-slate-100 pt-3 text-xs font-bold sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[#041E42]">
                  <input
                    type="radio"
                    name="name_resolution"
                    checked={!useCvName}
                    onChange={() => setUseCvName(false)}
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>Keep Profile Name</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[#041E42]">
                  <input
                    type="radio"
                    name="name_resolution"
                    checked={useCvName}
                    onChange={() => setUseCvName(true)}
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>Use CV Name ({nameField.cv_value})</span>
                </label>
              </div>
            )}
          </div>
        )}

        {/* Masked Email & Phone Verification Strip */}
        {(showMatched ||
          emailField?.status !== "MATCHED" ||
          phoneField?.status !== "MATCHED") && (
          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <Shield className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                <span>Contact Details (10 pts • Masked for Privacy)</span>
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {emailField && (
                <div className="rounded-xl bg-[#F6F7F9] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-500">Email</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        STATUS_BADGE[emailField.status].className
                      }`}
                    >
                      {STATUS_BADGE[emailField.status].label}
                    </span>
                  </div>
                  <p className="mt-1.5 break-all font-mono font-bold text-[#041E42]">
                    Profile: {emailField.profile_value_masked || "—"}
                  </p>
                  <p className="mt-0.5 break-all font-mono font-bold text-slate-600">
                    CV: {emailField.cv_value_masked || "—"}
                  </p>
                </div>
              )}

              {phoneField && (
                <div className="rounded-xl bg-[#F6F7F9] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-500">Mobile</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        STATUS_BADGE[phoneField.status].className
                      }`}
                    >
                      {STATUS_BADGE[phoneField.status].label}
                    </span>
                  </div>
                  <p className="mt-1.5 break-all font-mono font-bold text-[#041E42]">
                    Profile: {phoneField.profile_value_masked || "—"}
                  </p>
                  <p className="mt-0.5 break-all font-mono font-bold text-slate-600">
                    CV: {phoneField.cv_value_masked || "—"}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. Work Experience Diff Cards (45 pts) */}
        {report.experiences.map((card, idx) => {
          if (!showMatched && card.status === "MATCHED") return null;
          return (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200 p-4 transition-all"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Work Experience #{idx + 1}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {card.date_notes?.map((note, nIdx) => (
                    <span
                      key={nIdx}
                      className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-900"
                    >
                      <Info className="h-3 w-3 shrink-0" />
                      {note}
                    </span>
                  ))}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      STATUS_BADGE[card.status].className
                    }`}
                  >
                    {STATUS_BADGE[card.status].label}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F6F7F9] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Works24 Profile
                  </p>
                  {card.profile_value ? (
                    <div className="mt-1">
                      <p className="text-sm font-extrabold text-[#041E42]">
                        {card.profile_value.job_title}
                      </p>
                      <p className="text-xs font-semibold text-slate-600">
                        {card.profile_value.company_name} •{" "}
                        {card.profile_value.start_year} –{" "}
                        {card.profile_value.is_current
                          ? "Present"
                          : card.profile_value.end_year}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs italic text-slate-400">
                      Not present on profile
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-[#FBF7F0] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Extracted from CV
                  </p>
                  {card.cv_value ? (
                    <div className="mt-1">
                      <p className="text-sm font-extrabold text-[#041E42]">
                        {card.cv_value.job_title}
                      </p>
                      <p className="text-xs font-semibold text-slate-600">
                        {card.cv_value.company_name} •{" "}
                        {card.cv_value.start_year} –{" "}
                        {card.cv_value.is_current
                          ? "Present"
                          : card.cv_value.end_year}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs italic text-slate-400">
                      Omitted from CV (kept safely on profile)
                    </p>
                  )}
                </div>
              </div>

              {card.status === "CONFLICT" && (
                <div className="mt-3 flex flex-col gap-2.5 border-t border-slate-100 pt-3 text-xs font-bold sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[#041E42]">
                    <input
                      type="radio"
                      name={`exp_choice_${idx}`}
                      checked={expChoices[idx] === "KEEP_PROFILE"}
                      onChange={() =>
                        setExpChoices((p) => ({ ...p, [idx]: "KEEP_PROFILE" }))
                      }
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Keep Profile Version</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[#041E42]">
                    <input
                      type="radio"
                      name={`exp_choice_${idx}`}
                      checked={expChoices[idx] === "USE_CV"}
                      onChange={() =>
                        setExpChoices((p) => ({ ...p, [idx]: "USE_CV" }))
                      }
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Use CV Version</span>
                  </label>
                </div>
              )}

              {card.status === "NEW_IN_CV" && (
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-emerald-800">
                    <input
                      type="checkbox"
                      checked={expChoices[idx] === "ADD_FROM_CV"}
                      onChange={(e) =>
                        setExpChoices((p) => ({
                          ...p,
                          [idx]: e.target.checked ? "ADD_FROM_CV" : "KEEP_PROFILE",
                        }))
                      }
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Add this role to my Works24 profile</span>
                  </label>
                </div>
              )}
            </div>
          );
        })}

        {/* 3. Education Diff Cards (20 pts) */}
        {report.educations.map((card, idx) => {
          if (!showMatched && card.status === "MATCHED") return null;
          return (
            <div
              key={`edu-${idx}`}
              className="rounded-2xl border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Education #{idx + 1}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    STATUS_BADGE[card.status].className
                  }`}
                >
                  {STATUS_BADGE[card.status].label}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F6F7F9] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Works24 Profile
                  </p>
                  {card.profile_value ? (
                    <p className="mt-1 text-xs font-bold text-[#041E42]">
                      {card.profile_value.qualification} •{" "}
                      {card.profile_value.institution} (
                      {card.profile_value.graduation_year})
                    </p>
                  ) : (
                    <p className="mt-1 text-xs italic text-slate-400">Not on profile</p>
                  )}
                </div>

                <div className="rounded-xl bg-[#FBF7F0] p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Extracted from CV
                  </p>
                  {card.cv_value ? (
                    <p className="mt-1 text-xs font-bold text-[#041E42]">
                      {card.cv_value.qualification} •{" "}
                      {card.cv_value.institution || "Institution"} (
                      {card.cv_value.graduation_year})
                    </p>
                  ) : (
                    <p className="mt-1 text-xs italic text-slate-400">Omitted in CV</p>
                  )}
                </div>
              </div>

              {card.status === "CONFLICT" && (
                <div className="mt-3 flex flex-col gap-2.5 border-t border-slate-100 pt-3 text-xs font-bold sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[#041E42]">
                    <input
                      type="radio"
                      name={`edu_choice_${idx}`}
                      checked={eduChoices[idx] === "KEEP_PROFILE"}
                      onChange={() =>
                        setEduChoices((p) => ({ ...p, [idx]: "KEEP_PROFILE" }))
                      }
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Keep Profile Education</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[#041E42]">
                    <input
                      type="radio"
                      name={`edu_choice_${idx}`}
                      checked={eduChoices[idx] === "USE_CV"}
                      onChange={() =>
                        setEduChoices((p) => ({ ...p, [idx]: "USE_CV" }))
                      }
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Use CV Education</span>
                  </label>
                </div>
              )}

              {card.status === "NEW_IN_CV" && (
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-emerald-800">
                    <input
                      type="checkbox"
                      checked={eduChoices[idx] === "ADD_FROM_CV"}
                      onChange={(e) =>
                        setEduChoices((p) => ({
                          ...p,
                          [idx]: e.target.checked ? "ADD_FROM_CV" : "KEEP_PROFILE",
                        }))
                      }
                      className="h-4 w-4 accent-[#041E42]"
                    />
                    <span>Add this qualification to my Works24 profile</span>
                  </label>
                </div>
              )}
            </div>
          );
        })}

        {/* 4. Skills Sync Card (15 pts) */}
        {report.skills && (showMatched || report.skills.status !== "MATCHED") && (
          <div className="rounded-2xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Key Skills Sync (15 pts)
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  STATUS_BADGE[report.skills.status].className
                }`}
              >
                {STATUS_BADGE[report.skills.status].label}
              </span>
            </div>

            {report.skills.new_in_cv.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-bold text-emerald-800">
                  New Skills Found in Your CV (tap to select for profile):
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {report.skills.new_in_cv.map((skill) => {
                    const checked = selectedNewSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkillSelection(skill)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                          checked
                            ? "bg-[#041E42] text-white shadow-2xs"
                            : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                        }`}
                      >
                        <CheckCircle2
                          className={`h-3.5 w-3.5 ${
                            checked ? "text-[#C69749]" : "text-slate-500"
                          }`}
                        />
                        <span>+ {skill}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {report.skills.shared_skills.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] font-bold text-slate-500">
                  Already Synced ({report.skills.shared_skills.length}):
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {report.skills.shared_skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}