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
  roleInput?: string;
  onChangeRoleInput?: (val: string) => void;
  locInput?: string;
  onChangeLocInput?: (val: string) => void;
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
  roleInput: controlledRoleInput,
  onChangeRoleInput,
  locInput: controlledLocInput,
  onChangeLocInput,
}: ProfilePreferencesSectionProps) {
  const [internalRoleInput, setInternalRoleInput] = useState("");
  const [internalLocInput, setInternalLocInput] = useState("");

  const roleInput = controlledRoleInput ?? internalRoleInput;
  const setRoleInput = onChangeRoleInput ?? setInternalRoleInput;
  const locInput = controlledLocInput ?? internalLocInput;
  const setLocInput = onChangeLocInput ?? setInternalLocInput;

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

  const hasPendingRole = roleInput.trim().length > 0;
  const hasPendingCity = locInput.trim().length > 0;

  return (
    <section
      id="job_preferences"
      className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-colors sm:p-7"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-semibold text-[#041E42] sm:text-xl">
          5. Job Preferences *
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          Tell us what kind of job you want and when you can start.
        </p>
      </div>

      {/* Preferred Roles */}
      <div className="mt-4">
        <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
          Add Job Title *
        </label>
        <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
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
            className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42] sm:text-[15px]"
          />
          <button
            type="button"
            onClick={addRole}
            className={`inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-5 text-xs font-semibold text-white transition-all sm:w-auto sm:text-sm ${
              hasPendingRole
                ? "bg-[#041E42] ring-2 ring-[#C69749] ring-offset-1 hover:bg-[#0A2E5C]"
                : "bg-[#041E42] hover:bg-[#0A2E5C]"
            }`}
          >
            Add Role
          </button>
        </div>

        {hasPendingRole && (
          <p className="mt-2 text-xs font-medium text-[#9A6F26]">
            Tip: Click <strong>Add Role</strong> (or press{" "}
            <kbd className="rounded border border-[#C69749]/50 bg-[#FBF7F0] px-1.5 py-0.5 font-mono text-[10px]">
              Enter
            </kbd>
            ) to save &ldquo;{roleInput.trim()}&rdquo; to your job titles.
          </p>
        )}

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
            Work Mode
          </label>
          <select
            value={workMode}
            onChange={(e) => onChangeWorkMode(e.target.value as WorkMode | "")}
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42] sm:text-[15px]"
          >
            <option value="">Select work mode</option>
            <option value="ON_SITE">On-site</option>
            <option value="HYBRID">Hybrid</option>
            <option value="REMOTE">Remote</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Preferred Cities{" "}
            {workMode !== "REMOTE" ? "*" : "(Optional for Remote)"}
          </label>
          <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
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
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42] sm:text-[15px]"
            />
            <button
              type="button"
              onClick={addLocation}
              className={`inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-5 text-xs font-semibold text-white transition-all sm:w-auto sm:text-sm ${
                hasPendingCity
                  ? "bg-[#041E42] ring-2 ring-[#C69749] ring-offset-1 hover:bg-[#0A2E5C]"
                  : "bg-[#041E42] hover:bg-[#0A2E5C]"
              }`}
            >
              Add City
            </button>
          </div>

          {hasPendingCity && (
            <p className="mt-2 text-xs font-medium text-[#9A6F26]">
              Tip: Click <strong>Add City</strong> (or press{" "}
              <kbd className="rounded border border-[#C69749]/50 bg-[#FBF7F0] px-1.5 py-0.5 font-mono text-[10px]">
                Enter
              </kbd>
              ) to include &ldquo;{locInput.trim()}&rdquo;.
            </p>
          )}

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
            Minimum Annual Salary (₹)
          </label>
          <input
            type="number"
            min={0}
            value={expectedCtcMin}
            onChange={(e) => onChangeExpectedCtcMin(e.target.value)}
            placeholder="e.g., 1400000"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            Maximum Annual Salary (₹)
          </label>
          <input
            type="number"
            min={0}
            value={expectedCtcMax}
            onChange={(e) => onChangeExpectedCtcMax(e.target.value)}
            placeholder="e.g., 2000000"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 sm:text-[13px]">
            When Can You Start?
          </label>
          <select
            value={availabilityType}
            onChange={(e) =>
              onChangeAvailabilityType(e.target.value as AvailabilityType | "")
            }
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42]"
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
            className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42]"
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
            className="mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#041E42]"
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
                className={`inline-flex h-9 cursor-pointer items-center rounded-xl px-3.5 text-xs font-medium transition-colors sm:text-sm ${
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