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
      className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
    >
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
            1. Basic Details
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Fill in the fields marked * to publish your profile.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 py-1.5 text-xs font-medium text-[#9A6F26] sm:text-sm">
          Tenure: {totalExperienceLabel}
        </span>
      </div>

      {/* Career Stage Switcher */}
      <div className="mt-5">
        <label className="block text-xs font-medium tracking-wider text-slate-600 uppercase">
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
                className={`min-h-11 cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-200 ${
                  active
                    ? "bg-[#041E42] text-white"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:text-[#041E42]"
                }`}
              >
                {mode === "FRESHER" ? "Fresher" : "Experienced"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Identity Grid */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Full Name *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => onChangeFullName(e.target.value)}
            placeholder="e.g., Your Full Name"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15 sm:text-[15px]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Current City *
          </label>
          <input
            type="text"
            value={currentCity}
            onChange={(e) => onChangeCurrentCity(e.target.value)}
            placeholder="e.g., Delhi NCR, Mumbai, Bengaluru, Pune"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none focus:ring-2 focus:ring-[#041E42]/15 sm:text-[15px]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Work Status
          </label>
          <select
            value={currentEmploymentStatus}
            onChange={(e) =>
              onChangeEmploymentStatus(e.target.value as EmploymentStatus | "")
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none sm:text-[15px]"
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
            <label className="text-xs font-medium text-slate-700 sm:text-[13px]">
              Date of Birth
            </label>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Lock className="h-3 w-3 shrink-0 text-[#B28336]" />
              <span>Private by default</span>
            </span>
          </div>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => onChangeDateOfBirth(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none sm:text-[15px]"
          />
        </div>
      </div>

      {/* Verified Contact Strip */}
      <div className="mt-4 flex flex-col gap-1.5 rounded-xl border border-slate-200/80 bg-[#F6F7F9] px-4 py-3 text-xs text-slate-700 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:text-sm">
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Verified Email &amp; Phone:</span>
        </span>
        <span className="break-all font-mono text-[#041E42]">{email}</span>
        {phone && <span className="font-mono text-slate-600">· {phone}</span>}
      </div>

      {/* MoM #3: Universal Cross-Industry Profile Headline & Summary */}
      <div className="mt-4 space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
              Professional Headline
            </label>
            <span className="text-[11px] text-slate-500">
              Your primary role, specialization &amp; core strengths
            </span>
          </div>
          <input
            type="text"
            value={headline}
            onChange={(e) => onChangeHeadline(e.target.value)}
            placeholder="e.g., Operations Manager | Supply Chain & Process Excellence · Chartered Accountant · Clinical Specialist"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none sm:text-[15px]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            About Me
          </label>
          <textarea
            rows={3}
            value={aboutMe}
            onChange={(e) => onChangeAboutMe(e.target.value)}
            placeholder="Summarize your professional background, key achievements, domain expertise, and career goals..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none sm:text-[15px]"
          />
        </div>
      </div>

      {/* Universal Links */}
      <div
        id="links_certifications"
        className="mt-4 grid grid-cols-1 gap-4 scroll-mt-24 sm:grid-cols-2"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            LinkedIn Profile URL
          </label>
          <input
            type="url"
            value={linkedinUrl}
            onChange={(e) => onChangeLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/your-profile"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none sm:text-[15px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Portfolio / Work Samples URL
          </label>
          <input
            type="url"
            value={portfolioGithubUrl}
            onChange={(e) => onChangePortfolioGithubUrl(e.target.value)}
            placeholder="https://yourportfolio.com or publication link"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] transition-colors focus:border-[#041E42] focus:outline-none sm:text-[15px]"
          />
        </div>
      </div>
    </section>
  );
}