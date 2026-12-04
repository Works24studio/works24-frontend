"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { JobCard } from "@/components/shared/job-card";
import { JobDetailModal } from "@/components/shared/job-detail-modal";
import { useGuestAuthGate } from "@/components/shared/route-guards";
import { candidateJobActionsApi, publicJobsApi } from "@/lib/api/jobs";
import { useAuthStore } from "@/store/auth-store";
import type { PublicJobCard } from "@/types/jobs";
import { MasterFooter } from "@/components/shared/master-footer";

const PAGE_SIZE = 20;

const WORKPLACE_OPTIONS = [
  { label: "On-site", value: "ONSITE" },
  { label: "Hybrid", value: "HYBRID" },
  { label: "Remote", value: "REMOTE" },
];

const EXPERIENCE_OPTIONS = [
  { label: "Fresher (0 yrs)", value: "FRESHER" },
  { label: "0 – 1 Years", value: "0_1" },
  { label: "1 – 3 Years", value: "1_3" },
  { label: "3 – 5 Years", value: "3_5" },
  { label: "5 – 10 Years", value: "5_10" },
  { label: "10+ Years", value: "10_PLUS" },
];

const EMPLOYMENT_OPTIONS = [
  { label: "Full-Time", value: "FULL_TIME" },
  { label: "Part-Time", value: "PART_TIME" },
  { label: "Contract", value: "CONTRACT" },
  { label: "Internship", value: "INTERNSHIP" },
];

const DEPARTMENT_OPTIONS = [
  "IT",
  "Sales",
  "HR",
  "Finance",
  "Operations",
  "Marketing",
  "Manufacturing",
  "Other",
];

function JobsDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const gateGuest = useGuestAuthGate();

  const platformUser = useAuthStore((s) => s.platformUser);
  const isCandidate = Boolean(platformUser?.global_roles?.includes("CANDIDATE"));

  const [activeTab, setActiveTab] = useState<"ALL" | "MATCHED">(
    searchParams.get("tab") === "matched" ? "MATCHED" : "ALL"
  );
  const [keyword, setKeyword] = useState(searchParams.get("q") ?? "");
  const [location, setLocation] = useState(
    searchParams.get("location") ?? searchParams.get("city") ?? ""
  );
  const [workplaceType, setWorkplaceType] = useState(
    searchParams.get("workplace_type") ?? ""
  );
  const [experienceRange, setExperienceRange] = useState(
    searchParams.get("experience_range") ?? ""
  );
  const [employmentType, setEmploymentType] = useState(
    searchParams.get("employment_type") ?? ""
  );
  const [department, setDepartment] = useState(
    searchParams.get("department") ?? ""
  );
  const [minSalaryLpa, setMinSalaryLpa] = useState(
    searchParams.get("min_salary_lpa") ?? searchParams.get("min_ctc_lpa") ?? ""
  );
  const [pageIndex, setPageIndex] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    searchParams.get("job")
  );

  const syncUrlParams = (overrides?: Record<string, string>) => {
    const state: Record<string, string> = {
      q: keyword.trim(),
      location: location.trim(),
      workplace_type: workplaceType,
      experience_range: experienceRange,
      employment_type: employmentType,
      department,
      min_salary_lpa: minSalaryLpa,
      ...(selectedJobId ? { job: selectedJobId } : {}),
      ...overrides,
    };
    const next = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => {
      if (v) next.set(k, v);
    });
    const qs = next.toString();
    router.replace(qs ? `/jobs?${qs}` : "/jobs", { scroll: false });
  };

  const openJobPopup = (jobId: string) => {
    setSelectedJobId(jobId);
    const next = new URLSearchParams(window.location.search);
    next.set("job", jobId);
    window.history.replaceState(null, "", `/jobs?${next.toString()}`);
  };

  const closeJobPopup = () => {
    setSelectedJobId(null);
    const next = new URLSearchParams(window.location.search);
    next.delete("job");
    const qs = next.toString();
    window.history.replaceState(null, "", qs ? `/jobs?${qs}` : "/jobs");
  };

  // Query 1: Public Faceted Search
  const publicSearchQuery = useQuery({
    queryKey: [
      "public-jobs",
      keyword,
      location,
      workplaceType,
      experienceRange,
      employmentType,
      department,
      minSalaryLpa,
      pageIndex,
    ],
    queryFn: () =>
      publicJobsApi.searchJobs({
        q: keyword.trim() || undefined,
        location: location.trim() || undefined,
        workplace_type: workplaceType || undefined,
        experience_range: experienceRange || undefined,
        employment_type: employmentType || undefined,
        department: department || undefined,
        min_salary_lpa: minSalaryLpa ? Number(minSalaryLpa) : undefined,
        limit: PAGE_SIZE,
        offset: pageIndex * PAGE_SIZE,
      }),
    enabled: activeTab === "ALL",
  });

  // Query 2: Logged-In Candidate Profile-Matched Jobs
  const matchedJobsQuery = useQuery({
    queryKey: ["candidate-ai-match-jobs"],
    queryFn: () => candidateJobActionsApi.getAiMatchedJobs(25),
    enabled: activeTab === "MATCHED" && isCandidate,
  });

  const saveMutation = useMutation({
    mutationFn: (job: PublicJobCard) =>
      candidateJobActionsApi.toggleSaveJob(job.id, Boolean(job.is_saved)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-ai-match-jobs"] });
    },
  });

  const handleSaveClick = (job: PublicJobCard) => {
    gateGuest(() => {
      saveMutation.mutate(job);
    });
  };

  const resetAllFilters = () => {
    setKeyword("");
    setLocation("");
    setWorkplaceType("");
    setExperienceRange("");
    setEmploymentType("");
    setDepartment("");
    setMinSalaryLpa("");
    setPageIndex(0);
    router.replace("/jobs", { scroll: false });
  };

  const activeFilterCount = [
    workplaceType,
    experienceRange,
    employmentType,
    department,
    minSalaryLpa,
  ].filter(Boolean).length;

  const totalJobs = publicSearchQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalJobs / PAGE_SIZE));

  const FilterPanel = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#041E42]">
          <Filter className="h-4 w-4 text-[#C69749]" />
          <span>Filter Results</span>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#C69749] hover:text-[#B28336]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Work Mode */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Work Mode
        </h3>
        <div className="mt-2.5 space-y-2">
          {WORKPLACE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700"
            >
              <input
                type="radio"
                name="workplaceType"
                checked={workplaceType === opt.value}
                onChange={() => {
                  setWorkplaceType(opt.value);
                  setPageIndex(0);
                  syncUrlParams({ workplace_type: opt.value });
                }}
                className="h-4 w-4 accent-[#041E42]"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Experience Band */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Experience Level
        </h3>
        <select
          value={experienceRange}
          onChange={(e) => {
            setExperienceRange(e.target.value);
            setPageIndex(0);
            syncUrlParams({ experience_range: e.target.value });
          }}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#041E42] focus:border-[#041E42] focus:outline-none"
        >
          <option value="">All Experience Levels</option>
          {EXPERIENCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Employment Type */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Employment Type
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {EMPLOYMENT_OPTIONS.map((opt) => {
            const active = employmentType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  const nextVal = active ? "" : opt.value;
                  setEmploymentType(nextVal);
                  setPageIndex(0);
                  syncUrlParams({ employment_type: nextVal });
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#041E42] text-white"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#041E42]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimum Salary (LPA) */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Minimum Salary (LPA)
        </h3>
        <select
          value={minSalaryLpa}
          onChange={(e) => {
            setMinSalaryLpa(e.target.value);
            setPageIndex(0);
            syncUrlParams({ min_salary_lpa: e.target.value });
          }}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#041E42] focus:border-[#041E42] focus:outline-none"
        >
          <option value="">Any Salary</option>
          <option value="3">₹3+ LPA</option>
          <option value="6">₹6+ LPA</option>
          <option value="10">₹10+ LPA</option>
          <option value="15">₹15+ LPA</option>
          <option value="25">₹25+ LPA</option>
        </select>
      </div>

      {/* Department */}
      <div className="border-t border-slate-100 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Department
        </h3>
        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setPageIndex(0);
            syncUrlParams({ department: e.target.value });
          }}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#041E42] focus:border-[#041E42] focus:outline-none"
        >
          <option value="">All Departments</option>
          {DEPARTMENT_OPTIONS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#041E42]">
      <Navbar />

      {/* Top Search Engine Bar */}
      <section className="border-b border-slate-200 bg-white py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveTab("ALL");
              setPageIndex(0);
              syncUrlParams();
            }}
            className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-[#F6F7F9] p-2 md:flex-row md:items-center md:rounded-full md:pl-5"
          >
            <div className="flex flex-1 items-center gap-2.5 px-2 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Skills, job titles, or companies"
                className="w-full bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="hidden h-6 w-px bg-slate-300 md:block" />

            <div className="flex items-center gap-2 border-t border-slate-200 px-2 py-1.5 md:w-60 md:border-t-0">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City (e.g. Bengaluru, Noida)"
                className="w-full bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-[#041E42] px-7 py-2.5 text-xs font-bold text-white transition hover:bg-[#0A2E5C] md:rounded-full sm:text-sm"
            >
              Search Jobs
            </button>
          </form>

          {/* Feed Tabs + Mobile Filter Trigger */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeTab === "ALL"
                    ? "bg-[#041E42] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                All Verified Jobs{" "}
                {publicSearchQuery.data ? `(${publicSearchQuery.data.total})` : ""}
              </button>

              <button
                type="button"
                onClick={() =>
                  gateGuest(() => setActiveTab("MATCHED"), "/jobs?tab=matched")
                }
                className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeTab === "MATCHED"
                    ? "bg-[#C69749] text-[#041E42]"
                    : "border border-[#E8D5B5] bg-[#FBF7F0] text-[#041E42] hover:border-[#C69749]"
                }`}
              >
                Matched to My Profile
              </button>
            </div>

            {activeTab === "ALL" && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#041E42] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Two-Column Results Layout */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Desktop Filter Sidebar */}
          {activeTab === "ALL" && (
            <aside className="hidden lg:col-span-3 lg:block">
              <div className="rounded-2xl border border-slate-200/95 bg-white p-5 shadow-2xs">
                <FilterPanel />
              </div>
            </aside>
          )}

          {/* Job Cards Feed */}
          <section className={activeTab === "ALL" ? "lg:col-span-9" : "lg:col-span-12"}>
            {activeTab === "ALL" ? (
              publicSearchQuery.isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                    />
                  ))}
                </div>
              ) : publicSearchQuery.data?.items.length ? (
                <>
                  <div className="space-y-4">
                    {publicSearchQuery.data.items.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        onSelectJob={openJobPopup}
                        onToggleSave={handleSaveClick}
                        isSaving={saveMutation.isPending}
                      />
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="mt-7 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
                      <p className="text-xs font-semibold text-slate-600">
                        Page <span className="font-bold text-[#041E42]">{pageIndex + 1}</span> of{" "}
                        <span className="font-bold text-[#041E42]">{totalPages}</span> ({totalJobs}{" "}
                        jobs)
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={pageIndex === 0}
                          onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-[#041E42] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={pageIndex + 1 >= totalPages}
                          onClick={() => setPageIndex((p) => p + 1)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#041E42] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Next
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                  <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
                  <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
                    No matching jobs found
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Try broadening your location, removing salary caps, or resetting filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A2E5C]"
                  >
                    Reset All Filters
                  </button>
                </div>
              )
            ) : matchedJobsQuery.isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                  />
                ))}
              </div>
            ) : matchedJobsQuery.data?.items.length ? (
              <div className="space-y-4">
                {matchedJobsQuery.data.items.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    onSelectJob={openJobPopup}
                    onToggleSave={handleSaveClick}
                    isSaving={saveMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-[#C69749]" />
                <h2 className="mt-3 text-base font-extrabold text-[#041E42]">
                  Complete your profile to unlock personalized role matches
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add your skills, experience, and preferred locations on your Job Seeker profile.
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/candidate/profile")}
                  className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A2E5C]"
                >
                  Update My Profile
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs lg:hidden">
          <div className="h-full w-full max-w-xs overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-sm font-extrabold text-[#041E42]">Job Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full rounded-xl bg-[#041E42] py-2.5 text-xs font-bold text-white"
            >
              Show Results
            </button>
          </div>
        </div>
      )}

      {/* Smooth Desktop Drawer / Mobile Bottom Sheet Job Pop-up */}
      <JobDetailModal
        jobId={selectedJobId}
        onClose={closeJobPopup}
        onSelectJob={openJobPopup}
      />
      <MasterFooter/>
    </div>
  );
}

export default function JobsDirectoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7F9]" />}>
      <JobsDirectoryContent />
    </Suspense>
  );
}