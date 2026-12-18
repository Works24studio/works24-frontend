"use client";

import { useState } from "react";
import { Award, Pin, Plus, Trash2, X } from "lucide-react";
import type {
  CandidateCertificationItem,
  CandidateEducationItem,
  CandidateSkillItem,
} from "@/types/candidate";

interface ProfileEducationSkillsProps {
  educations: CandidateEducationItem[];
  onChangeEducations: (items: CandidateEducationItem[]) => void;
  skills: CandidateSkillItem[];
  onChangeSkills: (items: CandidateSkillItem[]) => void;
  certifications: CandidateCertificationItem[];
  onChangeCertifications: (items: CandidateCertificationItem[]) => void;
  skillInput?: string;
  onChangeSkillInput?: (val: string) => void;
}

export function ProfileEducationSkills({
  educations,
  onChangeEducations,
  skills,
  onChangeSkills,
  certifications,
  onChangeCertifications,
  skillInput: controlledSkillInput,
  onChangeSkillInput,
}: ProfileEducationSkillsProps) {
  const [internalSkillInput, setInternalSkillInput] = useState("");
  const skillInput = controlledSkillInput ?? internalSkillInput;
  const setSkillInput = onChangeSkillInput ?? setInternalSkillInput;

  const addEducation = () => {
    onChangeEducations([
      ...educations,
      {
        qualification: "",
        institution: "",
        field_of_study: "",
        graduation_year: new Date().getFullYear(),
        is_currently_studying: false,
      },
    ]);
  };

  const updateEdu = (idx: number, patch: Partial<CandidateEducationItem>) => {
    const next = [...educations];
    next[idx] = { ...next[idx], ...patch };
    onChangeEducations(next);
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (
      skills.some(
        (s) =>
          (s.canonical_name || s.name || "").toLowerCase() ===
          trimmed.toLowerCase()
      )
    ) {
      setSkillInput("");
      return;
    }
    onChangeSkills([
      ...skills,
      {
        canonical_name: trimmed,
        raw_name: trimmed,
        is_pinned: skills.length < 3,
      },
    ]);
    setSkillInput("");
  };

  const togglePinSkill = (idx: number) => {
    const next = [...skills];
    next[idx] = { ...next[idx], is_pinned: !next[idx].is_pinned };
    onChangeSkills(next);
  };

  const addCertification = () => {
    onChangeCertifications([
      ...certifications,
      {
        certification_name: "",
        issuing_organisation: "",
        issue_year: new Date().getFullYear(),
        credential_url: "",
      },
    ]);
  };

  const hasPendingSkill = skillInput.trim().length > 0;

  return (
    <div className="space-y-6">
      <section
        id="education"
        className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
                3. Education *
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Add your highest qualification first
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={addEducation}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#C69749]" />
            <span>Add Education</span>
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {educations.map((edu, idx) => (
            <div
              key={idx}
              className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-[#041E42] px-2.5 py-1 text-xs font-medium text-white">
                  Education #{idx + 1}
                </span>
                {educations.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeEducations(educations.filter((_, i) => i !== idx))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Qualification *
                  </label>
                  <input
                    type="text"
                    value={edu.qualification}
                    onChange={(e) =>
                      updateEdu(idx, { qualification: e.target.value })
                    }
                    placeholder="e.g., B.Tech, MBA, B.Com, Diploma"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    College or University *
                  </label>
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) =>
                      updateEdu(idx, { institution: e.target.value })
                    }
                    placeholder="e.g., Delhi Technological University"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Field of Study
                  </label>
                  <input
                    type="text"
                    value={edu.field_of_study ?? ""}
                    onChange={(e) =>
                      updateEdu(idx, { field_of_study: e.target.value })
                    }
                    placeholder="e.g., Computer Science, Finance"
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    {edu.is_currently_studying
                      ? "Expected Graduation Year *"
                      : "Graduation Year *"}
                  </label>
                  <input
                    type="number"
                    min={1960}
                    max={2035}
                    value={edu.graduation_year}
                    onChange={(e) =>
                      updateEdu(idx, {
                        graduation_year: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
              </div>

              <label className="mt-3.5 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#041E42] sm:text-sm">
                <input
                  type="checkbox"
                  checked={edu.is_currently_studying}
                  onChange={(e) =>
                    updateEdu(idx, { is_currently_studying: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#041E42]"
                />
                <span>I&apos;m currently studying</span>
              </label>
            </div>
          ))}
        </div>
      </section>

      {/* Key Skills */}
      <section
        id="skills"
        className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
      >
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
            4. Key Skills *
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Add at least 3 key skills and tap the pin icon to feature top skills
          </p>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddSkill();
              }
            }}
            placeholder="Type a skill (e.g., Sales, Networking, Marketing, Python)..."
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none sm:text-[15px]"
          />
          <button
            type="button"
            onClick={handleAddSkill}
            className={`min-h-11 w-full cursor-pointer rounded-xl px-5 py-2.5 text-xs font-medium text-white transition-all sm:w-auto sm:text-sm ${
              hasPendingSkill
                ? "bg-[#041E42] ring-2 ring-[#C69749] ring-offset-1 hover:bg-[#0A2E5C]"
                : "bg-[#041E42] hover:bg-[#0A2E5C]"
            }`}
          >
            Add Skill
          </button>
        </div>

        {hasPendingSkill && (
          <p className="mt-2 text-xs font-medium text-[#9A6F26]">
            Tip: Click <strong>Add Skill</strong> (or press{" "}
            <kbd className="rounded border border-[#C69749]/50 bg-[#FBF7F0] px-1.5 py-0.5 font-mono text-[10px]">
              Enter
            </kbd>
            ) to add &ldquo;{skillInput.trim()}&rdquo; to your profile.
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {skills.map((sk, idx) => {
            const label = sk.canonical_name || sk.name || "";
            return (
              <span
                key={`${label}-${idx}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  sk.is_pinned
                    ? "bg-[#041E42] text-white"
                    : "border border-[#C69749]/70 bg-[#FBF7F0] text-[#041E42]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => togglePinSkill(idx)}
                  title={sk.is_pinned ? "Unpin skill" : "Pin top skill"}
                  className={`cursor-pointer transition-opacity hover:opacity-80 ${
                    sk.is_pinned ? "text-[#C69749]" : "text-[#9A6F26]"
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <span>{label}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSkills(skills.filter((_, i) => i !== idx))
                  }
                  aria-label={`Remove ${label}`}
                  className={`cursor-pointer rounded p-0.5 ${
                    sk.is_pinned
                      ? "text-white/75 hover:text-white"
                      : "text-slate-500 hover:text-red-600"
                  }`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            );
          })}
        </div>
      </section>

      {/* Certifications */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#B28336] sm:mt-0" />
            <div>
              <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
                Certificates (Optional)
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Add certificates you&apos;ve earned.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={addCertification}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] sm:w-auto sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#B28336]" />
            <span>Add Certification</span>
          </button>
        </div>

        {certifications.length > 0 && (
          <div className="mt-4 space-y-3">
            {certifications.map((cert, idx) => (
              <div
                key={idx}
                className="animate-auth-enter flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#F6F7F9]/70 p-3.5 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={cert.certification_name}
                  onChange={(e) => {
                    const next = [...certifications];
                    next[idx] = { ...cert, certification_name: e.target.value };
                    onChangeCertifications(next);
                  }}
                  placeholder="Certification Name (e.g., AWS Solutions Architect)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
                <input
                  type="text"
                  value={cert.issuing_organisation ?? ""}
                  onChange={(e) => {
                    const next = [...certifications];
                    next[idx] = {
                      ...cert,
                      issuing_organisation: e.target.value,
                    };
                    onChangeCertifications(next);
                  }}
                  placeholder="Issuing Org"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] sm:w-52"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChangeCertifications(
                      certifications.filter((_, i) => i !== idx)
                    )
                  }
                  className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 sm:w-auto"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sm:hidden">Remove Certification</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}