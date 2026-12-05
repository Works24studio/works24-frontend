"use client";

import { FolderGit2, Lock, Plus, Trash2 } from "lucide-react";
import type {
  CandidateExperienceItem,
  CandidateProjectItem,
  ExperienceMode,
} from "@/types/candidate";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const YEARS = Array.from({ length: 45 }, (_, i) => new Date().getFullYear() - i);

interface ProfileExperienceSectionProps {
  experienceMode: ExperienceMode;
  experiences: CandidateExperienceItem[];
  onChangeExperiences: (items: CandidateExperienceItem[]) => void;
  projects: CandidateProjectItem[];
  onChangeProjects: (items: CandidateProjectItem[]) => void;
}

export function ProfileExperienceSection({
  experienceMode,
  experiences,
  onChangeExperiences,
  projects,
  onChangeProjects,
}: ProfileExperienceSectionProps) {
  const addExperience = () => {
    onChangeExperiences([
      ...experiences,
      {
        company_name: "",
        job_title: "",
        employment_type:
          experienceMode === "FRESHER" ? "INTERNSHIP" : "FULL_TIME",
        start_month: 1,
        start_year: new Date().getFullYear(),
        end_month: null,
        end_year: null,
        is_current: true,
        description: "",
        salary_amount: null,
        salary_frequency: "PER_YEAR",
      },
    ]);
  };

  const updateExp = (idx: number, patch: Partial<CandidateExperienceItem>) => {
    const next = [...experiences];
    next[idx] = { ...next[idx], ...patch };
    if (patch.is_current) {
      next[idx].end_month = null;
      next[idx].end_year = null;
    }
    onChangeExperiences(next);
  };

  const removeExp = (idx: number) => {
    onChangeExperiences(experiences.filter((_, i) => i !== idx));
  };

  const addProject = () => {
    onChangeProjects([
      ...projects,
      {
        project_name: "",
        organisation_name: "",
        start_month: 1,
        start_year: new Date().getFullYear(),
        end_month: null,
        end_year: null,
        is_ongoing: false,
        description: "",
        project_url: "",
      },
    ]);
  };

  const updateProject = (idx: number, patch: Partial<CandidateProjectItem>) => {
    const next = [...projects];
    next[idx] = { ...next[idx], ...patch };
    onChangeProjects(next);
  };

  const removeProject = (idx: number) => {
    onChangeProjects(projects.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6">
      <section
        id="work_experience"
        className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
              2.{" "}
              {experienceMode === "FRESHER"
                ? "Internships & Experience"
                : "Work Experience *"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {experienceMode === "FRESHER"
                ? "Add any internships or part-time roles you have completed"
                : "Overlapping dates are automatically merged so tenure is counted accurately"}
            </p>
          </div>

          <button
            type="button"
            onClick={addExperience}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#C69749]" />
            <span>
              {experienceMode === "FRESHER" ? "Add Internship" : "Add Role"}
            </span>
          </button>
        </div>

        {experiences.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-[#F6F7F9]/60 p-6 text-center text-xs text-slate-500 sm:text-sm">
            {experienceMode === "EXPERIENCED"
              ? "Click 'Add Role' above to add your work experience."
              : "No internships added yet — add an internship above or a project below."}
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {experiences.map((exp, idx) => (
              <div
                key={idx}
                className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/70 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#041E42] px-2.5 py-1 text-xs font-medium text-white">
                    Role #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeExp(idx)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Job Title *
                    </label>
                    <input
                      type="text"
                      value={exp.job_title}
                      onChange={(e) =>
                        updateExp(idx, { job_title: e.target.value })
                      }
                      placeholder="e.g., Backend Engineer"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      value={exp.company_name}
                      onChange={(e) =>
                        updateExp(idx, { company_name: e.target.value })
                      }
                      placeholder="e.g., FinCore Technologies"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Employment Type
                    </label>
                    <select
                      value={exp.employment_type}
                      onChange={(e) =>
                        updateExp(idx, { employment_type: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] focus:border-[#041E42] focus:outline-none"
                    >
                      <option value="FULL_TIME">Full-Time</option>
                      <option value="PART_TIME">Part-Time</option>
                      <option value="CONTRACT">Contract</option>
                      <option value="FREELANCE">Freelance</option>
                      <option value="INTERNSHIP">Internship</option>
                      <option value="APPRENTICESHIP">Apprenticeship</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Start Month *
                    </label>
                    <select
                      value={exp.start_month}
                      onChange={(e) =>
                        updateExp(idx, { start_month: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      {MONTHS.map((m, i) => (
                        <option key={m} value={i + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Start Year *
                    </label>
                    <select
                      value={exp.start_year}
                      onChange={(e) =>
                        updateExp(idx, { start_year: Number(e.target.value) })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  {!exp.is_current && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          End Month *
                        </label>
                        <select
                          value={exp.end_month ?? 12}
                          onChange={(e) =>
                            updateExp(idx, {
                              end_month: Number(e.target.value),
                            })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                        >
                          {MONTHS.map((m, i) => (
                            <option key={m} value={i + 1}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          End Year *
                        </label>
                        <select
                          value={exp.end_year ?? new Date().getFullYear()}
                          onChange={(e) =>
                            updateExp(idx, { end_year: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                        >
                          {YEARS.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>

                <label className="mt-3.5 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#041E42] sm:text-sm">
                  <input
                    type="checkbox"
                    checked={exp.is_current}
                    onChange={(e) =>
                      updateExp(idx, { is_current: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#041E42]"
                  />
                  <span>I currently work here</span>
                </label>

                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <label className="text-xs font-medium text-slate-700">
                        {exp.is_current
                          ? "Current Salary (INR)"
                          : "Previous Salary (INR)"}
                      </label>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Lock className="h-3 w-3 text-[#B28336]" />
                        Private
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={exp.salary_amount ?? ""}
                      onChange={(e) =>
                        updateExp(idx, {
                          salary_amount: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      placeholder="e.g., 1200000"
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Pay Frequency
                    </label>
                    <select
                      value={exp.salary_frequency ?? "PER_YEAR"}
                      onChange={(e) =>
                        updateExp(idx, {
                          salary_frequency: e.target.value as
                            | "PER_MONTH"
                            | "PER_YEAR",
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                    >
                      <option value="PER_YEAR">Per Year (Annual)</option>
                      <option value="PER_MONTH">Per Month</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Key Responsibilities &amp; Measurable Impact
                  </label>
                  <textarea
                    rows={2}
                    value={exp.description ?? ""}
                    onChange={(e) =>
                      updateExp(idx, { description: e.target.value })
                    }
                    placeholder="e.g., Reduced API p95 latency by 38% and led a 4-engineer squad..."
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-[#041E42]"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Projects Section */}
      <section
        id="projects_internships"
        className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <FolderGit2 className="mt-0.5 h-5 w-5 shrink-0 text-[#B28336] sm:mt-0" />
            <div>
              <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
                Projects &amp; Hands-On Work
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                Showcase live builds, capstone projects, or open-source work
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={addProject}
            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] sm:w-auto sm:text-sm"
          >
            <Plus className="h-4 w-4 text-[#B28336]" />
            <span>Add Project</span>
          </button>
        </div>

        {projects.length > 0 && (
          <div className="mt-4 space-y-4">
            {projects.map((proj, idx) => (
              <div
                key={idx}
                className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#041E42] px-2.5 py-1 text-xs font-medium text-white">
                    Project #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeProject(idx)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    value={proj.project_name}
                    onChange={(e) =>
                      updateProject(idx, { project_name: e.target.value })
                    }
                    placeholder="Project Name *"
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                  <input
                    type="url"
                    value={proj.project_url ?? ""}
                    onChange={(e) =>
                      updateProject(idx, { project_url: e.target.value })
                    }
                    placeholder="Live / GitHub URL (optional)"
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={proj.description ?? ""}
                  onChange={(e) =>
                    updateProject(idx, { description: e.target.value })
                  }
                  placeholder="Describe tech stack, problem solved, and measurable results..."
                  className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-[#041E42]"
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}