"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type {
  AvailabilityType,
  CandidateFormOptions,
  WorkMode,
} from "@/types/candidate";

interface ProfilePreferencesSectionProps {
  preferredJobRoles: string[];
  onChangePreferredJobRoles: (roles: string[]) => void;
  preferredIndustries: string[];
  onChangePreferredIndustries: (inds: string[]) => void;
  workMode: string;
  onChangeWorkMode: (mode: WorkMode | "") => void;
  preferredWorkLocations: string[];
  onChangePreferredWorkLocations: (locs: string[]) => void;
  expectedCtcMin: string;
  onChangeExpectedCtcMin: (val: string) => void;
  expectedCtcMax: string;
  onChangeExpectedCtcMax: (val: string) => void;
  availabilityType: string;
  onChangeAvailabilityType: (val: AvailabilityType | "") => void;
  noticePeriodDays: string;
  onChangeNoticePeriodDays: (val: string) => void;
  availableFromDate: string;
  onChangeAvailableFromDate: (val: string) => void;
  formOptions?: CandidateFormOptions;
}

export function ProfilePreferencesSection({
  preferredJobRoles,
  onChangePreferredJobRoles,
  preferredIndustries,
  onChangePreferredIndustries,
  workMode,
  onChangeWorkMode,
  preferredWorkLocations,
  onChangePreferredWorkLocations,
  expectedCtcMin,
  onChangeExpectedCtcMin,
  expectedCtcMax,
  onChangeExpectedCtcMax,
  availabilityType,
  onChangeAvailabilityType,
  noticePeriodDays,
  onChangeNoticePeriodDays,
  availableFromDate,
  onChangeAvailableFromDate,
  formOptions,
}: ProfilePreferencesSectionProps) {
  const [roleInput, setRoleInput] = useState("");
  const [locInput, setLocInput] = useState("");

  const addRole = () => {
    const val = roleInput.trim();
    if (val && !preferredJobRoles.includes(val)) {
      onChangePreferredJobRoles([...preferredJobRoles, val]);
    }
    setRoleInput("");
  };

  const addLocation = () => {
    const val = locInput.trim();
    if (val && !preferredWorkLocations.includes(val)) {
      onChangePreferredWorkLocations([...preferredWorkLocations, val]);
    }
    setLocInput("");
  };

  const toggleIndustry = (ind: string) => {
    if (preferredIndustries.includes(ind)) {
      onChangePreferredIndustries(
        preferredIndustries.filter((x) => x !== ind)
      );
    } else {
      onChangePreferredIndustries([...preferredIndustries, ind]);
    }
  };

  return (
    <section
      id="job_preferences"
      className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
          5. Job Preferences &amp; Availability *
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Powers personalized job matching and recruiter search filters
        </p>
      </div>

      {/* Preferred Roles */}
      <div className="mt-4">
        <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
          Preferred Job Roles *
        </label>
        <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addRole();
              }
            }}
            placeholder="e.g., Backend Engineer, Product Manager"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] sm:text-[15px]"
          />
          <button
            type="button"
            onClick={addRole}
            className="min-h-11 w-full cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
          >
            Add Role
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {preferredJobRoles.map((role) => (
            <span
              key={role}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#041E42] px-3 py-1.5 text-xs font-medium text-white sm:text-sm"
            >
              <span>{role}</span>
              <button
                type="button"
                onClick={() =>
                  onChangePreferredJobRoles(
                    preferredJobRoles.filter((r) => r !== role)
                  )
                }
                className="cursor-pointer text-white/80 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* Work Mode & Locations */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Preferred Work Mode
          </label>
          <select
            value={workMode}
            onChange={(e) => onChangeWorkMode(e.target.value as WorkMode | "")}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] sm:text-[15px]"
          >
            <option value="">Select work mode</option>
            <option value="ON_SITE">On-site</option>
            <option value="HYBRID">Hybrid</option>
            <option value="REMOTE">Remote</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Preferred Work Locations{" "}
            {workMode !== "REMOTE" ? "*" : "(Optional for Remote)"}
          </label>
          <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={locInput}
              onChange={(e) => setLocInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLocation();
                }
              }}
              placeholder="e.g., Bengaluru, Delhi NCR"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42] sm:text-[15px]"
            />
            <button
              type="button"
              onClick={addLocation}
              className="min-h-11 w-full cursor-pointer rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
            >
              Add City
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {preferredWorkLocations.map((loc) => (
              <span
                key={loc}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3 py-1 text-xs font-medium text-[#9A6F26] sm:text-sm"
              >
                <span>{loc}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangePreferredWorkLocations(
                      preferredWorkLocations.filter((l) => l !== loc)
                    )
                  }
                  className="cursor-pointer text-[#9A6F26] hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Compensation & Notice Period */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Expected Annual Pay Min (INR)
          </label>
          <input
            type="number"
            min={0}
            value={expectedCtcMin}
            onChange={(e) => onChangeExpectedCtcMin(e.target.value)}
            placeholder="e.g., 1400000"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Expected Annual Pay Max (INR)
          </label>
          <input
            type="number"
            min={0}
            value={expectedCtcMax}
            onChange={(e) => onChangeExpectedCtcMax(e.target.value)}
            placeholder="e.g., 2000000"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Availability / Notice Period
          </label>
          <select
            value={availabilityType}
            onChange={(e) =>
              onChangeAvailabilityType(e.target.value as AvailabilityType | "")
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
          >
            <option value="">Select availability</option>
            <option value="IMMEDIATE">Immediate Joiner</option>
            <option value="NOTICE_PERIOD">Serving / Have Notice Period</option>
            <option value="SPECIFIC_DATE">Available From Specific Date</option>
          </select>
        </div>
      </div>

      {availabilityType === "NOTICE_PERIOD" && (
        <div className="mt-3.5 sm:max-w-xs">
          <label className="block text-xs font-medium text-slate-700">
            Notice Period (Days)
          </label>
          <input
            type="number"
            min={0}
            max={365}
            value={noticePeriodDays}
            onChange={(e) => onChangeNoticePeriodDays(e.target.value)}
            placeholder="e.g., 30"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
          />
        </div>
      )}

      {availabilityType === "SPECIFIC_DATE" && (
        <div className="mt-3.5 sm:max-w-xs">
          <label className="block text-xs font-medium text-slate-700">
            Available From Date
          </label>
          <input
            type="date"
            value={availableFromDate}
            onChange={(e) => onChangeAvailableFromDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
          />
        </div>
      )}

      {/* Preferred Industries */}
      <div className="mt-5">
        <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
          Preferred Industries
        </label>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(formOptions?.preferred_industries ?? []).map((ind) => {
            const active = preferredIndustries.includes(ind);
            return (
              <button
                key={ind}
                type="button"
                onClick={() => toggleIndustry(ind)}
                className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:text-[#041E42]"
                }`}
              >
                {ind}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}