"use client";

import { useState } from "react";
import {
  Award,
  Briefcase,
  ChevronDown,
  FileText,
  FolderGit2,
  GraduationCap,
  Layers,
  Plus,
  Trash2,
  User,
  Wrench,
} from "lucide-react";
import type {
  CvBuilderDocument,
  CvCertificationItem,
  CvCustomSection,
  CvEducationItem,
  CvExperienceItem,
  CvProjectItem,
} from "@/types/cv-builder";

interface CvEditorPanelProps {
  value: CvBuilderDocument;
  onChange: (next: CvBuilderDocument) => void;
}

type SectionKey =
  | "header"
  | "summary"
  | "experiences"
  | "educations"
  | "skills"
  | "projects"
  | "certifications"
  | "custom";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#041E42] placeholder:text-slate-400 transition-colors focus:border-[#C69749] focus:outline-none focus:ring-2 focus:ring-[#C69749]/20";

const labelClass = "mb-1 block text-xs font-medium text-slate-600";

function bulletsToText(bullets: string[]): string {
  return bullets.join("\n");
}

function textToBullets(raw: string): string[] {
  return raw.split("\n");
}

export function CvEditorPanel({ value, onChange }: CvEditorPanelProps) {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    header: true,
    summary: true,
    experiences: true,
    educations: false,
    skills: false,
    projects: false,
    certifications: false,
    custom: false,
  });

  const [skillsDraft, setSkillsDraft] = useState(value.skills.join(", "));
  const [lastSyncedSkills, setLastSyncedSkills] = useState(
    value.skills.join(", ")
  );

  // Sync skills text input if parent replaces document (e.g., load state or pre-fill)
  const incomingSkillsStr = value.skills.join(", ");
  if (incomingSkillsStr !== lastSyncedSkills) {
    setLastSyncedSkills(incomingSkillsStr);
    setSkillsDraft(incomingSkillsStr);
  }

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateHeader = (field: keyof CvBuilderDocument["header"], val: string) => {
    onChange({
      ...value,
      header: { ...value.header, [field]: val },
    });
  };

  const updateExperience = (idx: number, patch: Partial<CvExperienceItem>) => {
    const next = value.experiences.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    onChange({ ...value, experiences: next });
  };

  const updateEducation = (idx: number, patch: Partial<CvEducationItem>) => {
    const next = value.educations.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    onChange({ ...value, educations: next });
  };

  const updateProject = (idx: number, patch: Partial<CvProjectItem>) => {
    const next = value.projects.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    onChange({ ...value, projects: next });
  };

  const updateCertification = (
    idx: number,
    patch: Partial<CvCertificationItem>
  ) => {
    const next = value.certifications.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    onChange({ ...value, certifications: next });
  };

  const updateCustomSection = (idx: number, patch: Partial<CvCustomSection>) => {
    const next = value.custom_sections.map((item, i) =>
      i === idx ? { ...item, ...patch } : item
    );
    onChange({ ...value, custom_sections: next });
  };

  const renderAccordionHeader = (
    key: SectionKey,
    title: string,
    subtitle: string,
    Icon: typeof User,
    count?: number
  ) => {
    const isOpen = openSections[key];
    return (
      <button
        type="button"
        onClick={() => toggleSection(key)}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-50/80"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42]/5 text-[#041E42]">
            <Icon className="h-4 w-4 text-[#9A6F26]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-sm font-semibold text-[#041E42]">
                {title}
              </h2>
              {typeof count === "number" && count > 0 && (
                <span className="rounded-full bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6F26] ring-1 ring-[#C69749]/40">
                  {count}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#041E42]" : ""
          }`}
        />
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {/* 1. Header & Contact */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "header",
          "Personal & Contact Details",
          "All fields optional — leave blank to omit from CV",
          User
        )}
        {openSections.header && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 p-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>Full Name</label>
              <input
                type="text"
                value={value.header.full_name ?? ""}
                onChange={(e) => updateHeader("full_name", e.target.value)}
                placeholder="Your Name"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Target Role / Headline</label>
              <input
                type="text"
                value={value.header.headline ?? ""}
                onChange={(e) => updateHeader("headline", e.target.value)}
                placeholder="e.g., Senior Financial Analyst | FP&A & Reporting"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>City / Location</label>
              <input
                type="text"
                value={value.header.location ?? ""}
                onChange={(e) => updateHeader("location", e.target.value)}
                placeholder="e.g., Bengaluru, India"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input
                type="text"
                value={value.header.phone ?? ""}
                onChange={(e) => updateHeader("phone", e.target.value)}
                placeholder="e.g., +91 98765 43210"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={value.header.email ?? ""}
                onChange={(e) => updateHeader("email", e.target.value)}
                placeholder="name@email.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>LinkedIn URL</label>
              <input
                type="text"
                value={value.header.linkedin_url ?? ""}
                onChange={(e) => updateHeader("linkedin_url", e.target.value)}
                placeholder="e.g., linkedin.com/in/name"
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Portfolio URL</label>
              <input
                type="text"
                value={value.header.portfolio_url ?? ""}
                onChange={(e) => updateHeader("portfolio_url", e.target.value)}
                placeholder="e.g., github.com/aaravsharma"
                className={inputClass}
              />
            </div>
          </div>
        )}
      </section>

      {/* 2. Professional Summary */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "summary",
          "Professional Summary",
          "2–4 concise lines highlighting your core strengths",
          FileText
        )}
        {openSections.summary && (
          <div className="border-t border-slate-100 p-4">
            <label className={labelClass}>Summary</label>
            <textarea
              rows={4}
              value={value.summary ?? ""}
              onChange={(e) => onChange({ ...value, summary: e.target.value })}
              placeholder="Write a brief overview of your experience, domain expertise, and measurable achievements..."
              className={inputClass}
            />
          </div>
        )}
      </section>

      {/* 3. Work Experience */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "experiences",
          "Work Experience",
          "Roles, dates, and achievement bullets",
          Briefcase,
          value.experiences.length
        )}
        {openSections.experiences && (
          <div className="space-y-3 border-t border-slate-100 p-4">
            {value.experiences.map((exp, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#041E42]">
                    Experience #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        experiences: value.experiences.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Job Title</label>
                    <input
                      type="text"
                      value={exp.job_title ?? ""}
                      onChange={(e) =>
                        updateExperience(idx, { job_title: e.target.value })
                      }
                      placeholder="e.g., Product Manager"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Company</label>
                    <input
                      type="text"
                      value={exp.company ?? ""}
                      onChange={(e) =>
                        updateExperience(idx, { company: e.target.value })
                      }
                      placeholder="e.g., Acme Technologies"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Start Date</label>
                    <input
                      type="text"
                      value={exp.start_date ?? ""}
                      onChange={(e) =>
                        updateExperience(idx, { start_date: e.target.value })
                      }
                      placeholder="e.g., Jun 2022"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>End Date</label>
                    <input
                      type="text"
                      disabled={exp.is_current}
                      value={exp.is_current ? "Present" : (exp.end_date ?? "")}
                      onChange={(e) =>
                        updateExperience(idx, { end_date: e.target.value })
                      }
                      placeholder="e.g., Dec 2024"
                      className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-500`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location</label>
                    <input
                      type="text"
                      value={exp.location ?? ""}
                      onChange={(e) =>
                        updateExperience(idx, { location: e.target.value })
                      }
                      placeholder="e.g., Mumbai / Remote"
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#041E42]">
                      <input
                        type="checkbox"
                        checked={exp.is_current}
                        onChange={(e) =>
                          updateExperience(idx, { is_current: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 accent-[#041E42]"
                      />
                      Currently working here
                    </label>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Key Achievements (one bullet per line)
                  </label>
                  <textarea
                    rows={3}
                    value={bulletsToText(exp.bullets)}
                    onChange={(e) =>
                      updateExperience(idx, {
                        bullets: textToBullets(e.target.value),
                      })
                    }
                    placeholder={
                      "Led a team of 5 analysts to reduce reporting turnaround by 30%\nAutomated monthly KPI dashboards using SQL and Power BI"
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  experiences: [
                    ...value.experiences,
                    {
                      job_title: "",
                      company: "",
                      location: "",
                      start_date: "",
                      end_date: "",
                      is_current: false,
                      bullets: [],
                    },
                  ],
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
            >
              <Plus className="h-4 w-4" />
              Add Work Experience
            </button>
          </div>
        )}
      </section>

      {/* 4. Education */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "educations",
          "Education",
          "Degrees, universities, graduation years & grades",
          GraduationCap,
          value.educations.length
        )}
        {openSections.educations && (
          <div className="space-y-3 border-t border-slate-100 p-4">
            {value.educations.map((edu, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#041E42]">
                    Education #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        educations: value.educations.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Degree / Qualification</label>
                    <input
                      type="text"
                      value={edu.degree ?? ""}
                      onChange={(e) =>
                        updateEducation(idx, { degree: e.target.value })
                      }
                      placeholder="e.g., B.Tech / MBA"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Field of Study</label>
                    <input
                      type="text"
                      value={edu.field_of_study ?? ""}
                      onChange={(e) =>
                        updateEducation(idx, { field_of_study: e.target.value })
                      }
                      placeholder="e.g., Computer Science"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Institution / University</label>
                    <input
                      type="text"
                      value={edu.institution ?? ""}
                      onChange={(e) =>
                        updateEducation(idx, { institution: e.target.value })
                      }
                      placeholder="e.g., Delhi Technological University"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Graduation Year</label>
                    <input
                      type="text"
                      value={edu.graduation_year ?? ""}
                      onChange={(e) =>
                        updateEducation(idx, { graduation_year: e.target.value })
                      }
                      placeholder="e.g., 2023"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Grade / CGPA</label>
                    <input
                      type="text"
                      value={edu.grade ?? ""}
                      onChange={(e) =>
                        updateEducation(idx, { grade: e.target.value })
                      }
                      placeholder="e.g., 8.6 CGPA"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  educations: [
                    ...value.educations,
                    {
                      degree: "",
                      institution: "",
                      field_of_study: "",
                      graduation_year: "",
                      grade: "",
                      location: "",
                    },
                  ],
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
            >
              <Plus className="h-4 w-4" />
              Add Education
            </button>
          </div>
        )}
      </section>

      {/* 5. Skills */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "skills",
          "Skills",
          "Comma-separated plain text for maximum ATS compatibility",
          Wrench,
          value.skills.length
        )}
        {openSections.skills && (
          <div className="border-t border-slate-100 p-4">
            <label className={labelClass}>Skills (separate with commas)</label>
            <textarea
              rows={3}
              value={skillsDraft}
              onChange={(e) => {
                const raw = e.target.value;
                setSkillsDraft(raw);
                const parsed = raw
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                setLastSyncedSkills(parsed.join(", "));
                onChange({ ...value, skills: parsed });
              }}
              placeholder="e.g., Python, SQL, Power BI, Financial Modeling, Stakeholder Management"
              className={inputClass}
            />
          </div>
        )}
      </section>

      {/* 6. Projects */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "projects",
          "Projects",
          "Academic, personal, or client projects",
          FolderGit2,
          value.projects.length
        )}
        {openSections.projects && (
          <div className="space-y-3 border-t border-slate-100 p-4">
            {value.projects.map((proj, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#041E42]">
                    Project #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        projects: value.projects.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Project Name</label>
                    <input
                      type="text"
                      value={proj.name ?? ""}
                      onChange={(e) =>
                        updateProject(idx, { name: e.target.value })
                      }
                      placeholder="e.g., Inventory Demand Forecaster"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Role / Tech Stack</label>
                    <input
                      type="text"
                      value={proj.role_or_tech ?? ""}
                      onChange={(e) =>
                        updateProject(idx, { role_or_tech: e.target.value })
                      }
                      placeholder="e.g., Next.js, FastAPI, PostgreSQL"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Date Range</label>
                    <input
                      type="text"
                      value={proj.date_range ?? ""}
                      onChange={(e) =>
                        updateProject(idx, { date_range: e.target.value })
                      }
                      placeholder="e.g., Jan 2024 - Apr 2024"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Project Link</label>
                    <input
                      type="text"
                      value={proj.url ?? ""}
                      onChange={(e) =>
                        updateProject(idx, { url: e.target.value })
                      }
                      placeholder="e.g., github.com/user/project"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Highlights (one bullet per line)
                  </label>
                  <textarea
                    rows={2}
                    value={bulletsToText(proj.bullets)}
                    onChange={(e) =>
                      updateProject(idx, {
                        bullets: textToBullets(e.target.value),
                      })
                    }
                    placeholder="Built an automated pipeline processing 50k+ daily records"
                    className={inputClass}
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  projects: [
                    ...value.projects,
                    {
                      name: "",
                      role_or_tech: "",
                      date_range: "",
                      url: "",
                      bullets: [],
                    },
                  ],
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
            >
              <Plus className="h-4 w-4" />
              Add Project
            </button>
          </div>
        )}
      </section>

      {/* 7. Certifications */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "certifications",
          "Certifications",
          "Licenses, courses & verified credentials",
          Award,
          value.certifications.length
        )}
        {openSections.certifications && (
          <div className="space-y-3 border-t border-slate-100 p-4">
            {value.certifications.map((cert, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#041E42]">
                    Certification #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        certifications: value.certifications.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Certification Name</label>
                    <input
                      type="text"
                      value={cert.name ?? ""}
                      onChange={(e) =>
                        updateCertification(idx, { name: e.target.value })
                      }
                      placeholder="e.g., AWS Solutions Architect"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Issuing Organisation</label>
                    <input
                      type="text"
                      value={cert.issuer ?? ""}
                      onChange={(e) =>
                        updateCertification(idx, { issuer: e.target.value })
                      }
                      placeholder="e.g., Amazon Web Services"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Year</label>
                    <input
                      type="text"
                      value={cert.year ?? ""}
                      onChange={(e) =>
                        updateCertification(idx, { year: e.target.value })
                      }
                      placeholder="e.g., 2024"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Credential URL</label>
                    <input
                      type="text"
                      value={cert.credential_url ?? ""}
                      onChange={(e) =>
                        updateCertification(idx, {
                          credential_url: e.target.value,
                        })
                      }
                      placeholder="Optional verification link"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  certifications: [
                    ...value.certifications,
                    { name: "", issuer: "", year: "", credential_url: "" },
                  ],
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
            >
              <Plus className="h-4 w-4" />
              Add Certification
            </button>
          </div>
        )}
      </section>

      {/* 8. Custom Sections */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {renderAccordionHeader(
          "custom",
          "Additional / Custom Sections",
          "Achievements, Languages, Publications, or Volunteering",
          Layers,
          value.custom_sections.length
        )}
        {openSections.custom && (
          <div className="space-y-3 border-t border-slate-100 p-4">
            {value.custom_sections.map((sec, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#041E42]">
                    Custom Section #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...value,
                        custom_sections: value.custom_sections.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>

                <div>
                  <label className={labelClass}>Section Title</label>
                  <input
                    type="text"
                    value={sec.title ?? ""}
                    onChange={(e) =>
                      updateCustomSection(idx, { title: e.target.value })
                    }
                    placeholder="e.g., Languages or Achievements"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    Items (one bullet per line)
                  </label>
                  <textarea
                    rows={3}
                    value={bulletsToText(sec.items)}
                    onChange={(e) =>
                      updateCustomSection(idx, {
                        items: textToBullets(e.target.value),
                      })
                    }
                    placeholder={"English (Fluent), Hindi (Native)\nWinner — National FinTech Case Study 2023"}
                    className={inputClass}
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  custom_sections: [
                    ...value.custom_sections,
                    { title: "", items: [] },
                  ],
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
            >
              <Plus className="h-4 w-4" />
              Add Custom Section
            </button>
          </div>
        )}
      </section>
    </div>
  );
}