"use client";

import { Lock, ShieldCheck } from "lucide-react";
import type {
  CandidateFormOptions,
  EmploymentStatus,
  ExperienceMode,
} from "@/types/candidate";

interface ProfileBasicSectionProps {
  experienceMode: ExperienceMode;
  onChangeExperienceMode: (mode: ExperienceMode) => void;
  currentEmploymentStatus: string;
  onChangeEmploymentStatus: (status: EmploymentStatus | "") => void;
  fullName: string;
  onChangeFullName: (val: string) => void;
  currentCity: string;
  onChangeCurrentCity: (val: string) => void;
  headline: string;
  onChangeHeadline: (val: string) => void;
  aboutMe: string;
  onChangeAboutMe: (val: string) => void;
  dateOfBirth: string;
  onChangeDateOfBirth: (val: string) => void;
  linkedinUrl: string;
  onChangeLinkedinUrl: (val: string) => void;
  portfolioGithubUrl: string;
  onChangePortfolioGithubUrl: (val: string) => void;
  email: string;
  phone?: string | null;
  totalExperienceLabel: string;
  formOptions?: CandidateFormOptions;
}

const EMPLOYMENT_STATUS_LABELS: Record<string, string> = {
  WORKING: "Currently Working",
  NOT_CURRENTLY_WORKING: "Not Currently Working",
  STUDYING: "Currently Studying",
  SELF_EMPLOYED: "Self-Employed / Freelance",
};

export function ProfileBasicSection({
  experienceMode,
  onChangeExperienceMode,
  currentEmploymentStatus,
  onChangeEmploymentStatus,
  fullName,
  onChangeFullName,
  currentCity,
  onChangeCurrentCity,
  headline,
  onChangeHeadline,
  aboutMe,
  onChangeAboutMe,
  dateOfBirth,
  onChangeDateOfBirth,
  linkedinUrl,
  onChangeLinkedinUrl,
  portfolioGithubUrl,
  onChangePortfolioGithubUrl,
  email,
  phone,
  totalExperienceLabel,
  formOptions,
}: ProfileBasicSectionProps) {
  return (
    <section
      id="basic_details"
      className="scroll-mt-24 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-200 sm:p-6"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-2.5 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
            1. Career Stage &amp; Basic Details
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Fields marked * are required to publish your active profile
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-extrabold text-[#C69749]">
          Tenure: {totalExperienceLabel}
        </span>
      </div>

      {/* Fresher vs Experienced Solid Segmented Switch */}
      <div className="mt-5">
        <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
          Experience Level *
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:max-w-md">
          {(["FRESHER", "EXPERIENCED"] as ExperienceMode[]).map((mode) => {
            const active = experienceMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeExperienceMode(mode)}
                className={`cursor-pointer rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all duration-200 sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-sm"
                    : "bg-slate-200/80 text-slate-800 hover:bg-slate-300/80"
                }`}
              >
                {mode === "FRESHER" ? "Fresher" : "Experienced"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Core Identity Inputs */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-bold text-slate-700">
            Full Name *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => onChangeFullName(e.target.value)}
            placeholder="e.g., Arjun Mehta"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">
            Current City *
          </label>
          <input
            type="text"
            value={currentCity}
            onChange={(e) => onChangeCurrentCity(e.target.value)}
            placeholder="e.g., Noida, Bengaluru, Mumbai"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">
            Current Employment Status
          </label>
          <select
            value={currentEmploymentStatus}
            onChange={(e) =>
              onChangeEmploymentStatus(e.target.value as EmploymentStatus | "")
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none"
          >
            <option value="">Select current status</option>
            {(
              formOptions?.current_employment_statuses ?? [
                "WORKING",
                "NOT_CURRENTLY_WORKING",
                "STUDYING",
                "SELF_EMPLOYED",
              ]
            ).map((st) => (
              <option key={st} value={st}>
                {EMPLOYMENT_STATUS_LABELS[st] ?? st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-xs font-bold text-slate-700">
              Date of Birth
            </label>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
              <Lock className="h-3 w-3 shrink-0 text-[#C69749]" />
              <span>Private by default</span>
            </span>
          </div>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => onChangeDateOfBirth(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none"
          />
        </div>
      </div>

      {/* Verified Contact Strip */}
      <div className="mt-4 flex flex-col gap-1.5 rounded-xl bg-[#F6F7F9] px-4 py-3 text-xs font-semibold text-slate-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
        <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-700">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Verified Contact:</span>
        </span>
        <span className="break-all font-mono text-[#041E42]">{email}</span>
        {phone && <span className="font-mono text-slate-600">• {phone}</span>}
      </div>

      {/* Headline & Summary */}
      <div className="mt-4 space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700">
            Profile Headline
          </label>
          <input
            type="text"
            value={headline}
            onChange={(e) => onChangeHeadline(e.target.value)}
            placeholder="e.g., Senior Backend Engineer | FastAPI, PostgreSQL & Cloud Architecture"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">
            About Me Summary
          </label>
          <textarea
            rows={3}
            value={aboutMe}
            onChange={(e) => onChangeAboutMe(e.target.value)}
            placeholder="Summarize your core strengths, key domains, and career goals..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none"
          />
        </div>
      </div>

      {/* Professional Links */}
      <div
        id="links_certifications"
        className="mt-4 grid grid-cols-1 gap-4 scroll-mt-24 sm:grid-cols-2"
      >
        <div>
          <label className="block text-xs font-bold text-slate-700">
            LinkedIn Profile URL
          </label>
          <input
            type="url"
            value={linkedinUrl}
            onChange={(e) => onChangeLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/your-handle"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700">
            GitHub / Portfolio URL
          </label>
          <input
            type="url"
            value={portfolioGithubUrl}
            onChange={(e) => onChangePortfolioGithubUrl(e.target.value)}
            placeholder="https://github.com/your-username"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition focus:border-[#041E42] focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}