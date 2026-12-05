"use client";

import { Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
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
import { publicJobsApi } from "@/lib/api/public-jobs";
import { useAuthStore } from "@/store/auth-store";
import type {
  AiMatchedJobCard,
  PublicEmploymentType,
  PublicExperienceRange,
  PublicJobCard,
  PublicWorkplaceType,
} from "@/types/public-jobs";
import type { PublicJobCard as SharedJobCardType } from "@/types/jobs";
import { MasterFooter } from "@/components/shared/master-footer";

const PAGE_SIZE = 10;

const WORKPLACE_OPTIONS: { label: string; value: PublicWorkplaceType }[] = [
  { label: "On-site", value: "ONSITE" },
  { label: "Hybrid", value: "HYBRID" },
  { label: "Remote", value: "REMOTE" },
];

const EXPERIENCE_OPTIONS: { label: string; value: PublicExperienceRange }[] = [
  { label: "Fresher (0 yrs)", value: "FRESHER" },
  { label: "0 – 1 Years", value: "0_1" },
  { label: "1 – 3 Years", value: "1_3" },
  { label: "3 – 5 Years", value: "3_5" },
  { label: "5 – 10 Years", value: "5_10" },
  { label: "10+ Years", value: "10_PLUS" },
];

const EMPLOYMENT_OPTIONS: { label: string; value: PublicEmploymentType }[] = [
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
] as const;

function toSharedJobCard(
  job: PublicJobCard | AiMatchedJobCard
): SharedJobCardType {
  const matchedJob = job as AiMatchedJobCard;
  return {
    ...job,
    company_logo_url: job.company_logo_url ?? undefined,
    job_location: job.job_location ?? undefined,
    remote_location_restriction: job.remote_location_restriction ?? undefined,
    educational_qualification: job.educational_qualification ?? undefined,
    max_notice_period: job.max_notice_period ?? undefined,
    salary_min_lpa: job.salary_min_lpa ?? undefined,
    salary_max_lpa: job.salary_max_lpa ?? undefined,
    working_days: job.working_days ?? undefined,
    work_shift: job.work_shift ?? undefined,
    published_at: job.published_at ?? undefined,
    ai_match: matchedJob.ai_match
      ? {
          match_score: matchedJob.ai_match.match_score,
          reasons: matchedJob.ai_match.matched_skills ?? [],
          matched_skills: matchedJob.ai_match.matched_skills ?? [],
          missing_skills: matchedJob.ai_match.missing_skills ?? [],
        }
      : undefined,
  };
}

function JobsDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const gateGuest = useGuestAuthGate();

  const platformUser = useAuthStore((s) => s.platformUser);
  const isCandidate = Boolean(platformUser?.global_roles?.includes("CANDIDATE"));

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<"ALL" | "MATCHED">(
    searchParams.get("tab") === "matched" ? "MATCHED" : "ALL"
  );
  const [keyword, setKeyword] = useState(searchParams.get("q") ?? "");
  const [location, setLocation] = useState(
    searchParams.get("location") ?? searchParams.get("city") ?? ""
  );
  const [workplaceType, setWorkplaceType] = useState<PublicWorkplaceType | "">(
    (searchParams.get("workplace_type") as PublicWorkplaceType | null) ?? ""
  );
  const [experienceRange, setExperienceRange] = useState<
    PublicExperienceRange | ""
  >(
    (searchParams.get("experience_range") as PublicExperienceRange | null) ?? ""
  );
  const [employmentType, setEmploymentType] = useState<
    PublicEmploymentType | ""
  >((searchParams.get("employment_type") as PublicEmploymentType | null) ?? "");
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

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileFiltersOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileFiltersOpen]);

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
    queryFn: ({ signal }) =>
      publicJobsApi.browseJobs(
        {
          q: keyword.trim() || undefined,
          location: location.trim() || undefined,
          workplace_type: workplaceType || undefined,
          experience_range: experienceRange || undefined,
          employment_type: employmentType || undefined,
          department: department || undefined,
          min_salary_lpa: minSalaryLpa ? Number(minSalaryLpa) : undefined,
          limit: PAGE_SIZE,
          offset: pageIndex * PAGE_SIZE,
        },
        signal
      ),
    enabled: activeTab === "ALL",
    staleTime: 20_000,
  });

  const matchedJobsQuery = useQuery({
    queryKey: ["candidate-matched-jobs"],
    queryFn: () => publicJobsApi.getAiMatchedJobs(20),
    enabled: activeTab === "MATCHED" && isCandidate,
    staleTime: 25_000,
  });

  const saveMutation = useMutation({
    mutationFn: (jobId: string) => publicJobsApi.toggleSaveJob(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["candidate-matched-jobs"] });
    },
  });

  const handleSaveClick = (job: { id: string }) => {
    gateGuest(() => {
      saveMutation.mutate(job.id);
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

  const renderFilterPanel = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#041E42]">
          <Filter className="h-4 w-4 text-[#B28336]" />
          <span>Filter Results</span>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#9A6F26] hover:text-[#041E42]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset ({activeFilterCount})</span>
          </button>
        )}
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Work Mode
        </h3>
        <div className="mt-2.5 space-y-2">
          {WORKPLACE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700"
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

      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Experience Level
        </h3>
        <select
          value={experienceRange}
          onChange={(e) => {
            const val = (e.target.value || "") as PublicExperienceRange | "";
            setExperienceRange(val);
            setPageIndex(0);
            syncUrlParams({ experience_range: val });
          }}
          className="mt-2 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
        >
          <option value="">All Experience Levels</option>
          {EXPERIENCE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Employment Type
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {EMPLOYMENT_OPTIONS.map((opt) => {
            const active = employmentType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  const nextVal: PublicEmploymentType | "" = active
                    ? ""
                    : opt.value;
                  setEmploymentType(nextVal);
                  setPageIndex(0);
                  syncUrlParams({ employment_type: nextVal });
                }}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#041E42] text-white"
                    : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749] hover:bg-[#FBF7F0]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Minimum Salary (LPA)
        </h3>
        <select
          value={minSalaryLpa}
          onChange={(e) => {
            setMinSalaryLpa(e.target.value);
            setPageIndex(0);
            syncUrlParams({ min_salary_lpa: e.target.value });
          }}
          className="mt-2 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
        >
          <option value="">Any Salary</option>
          <option value="3">₹3+ LPA</option>
          <option value="6">₹6+ LPA</option>
          <option value="10">₹10+ LPA</option>
          <option value="15">₹15+ LPA</option>
          <option value="25">₹25+ LPA</option>
        </select>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Department
        </h3>
        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setPageIndex(0);
            syncUrlParams({ department: e.target.value });
          }}
          className="mt-2 h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] focus:border-[#041E42] focus:bg-white focus:outline-none"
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
            <div className="flex h-10 flex-1 items-center gap-2.5 px-2">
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

            <div className="flex h-10 items-center gap-2 border-t border-slate-200 px-2 md:w-60 md:border-t-0">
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
              className="h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-[#041E42] px-7 text-xs font-semibold text-white transition-[color,background-color,transform] duration-200 hover:bg-[#0A2E5C] active:scale-[0.98] md:rounded-full sm:text-sm"
            >
              Search Jobs
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className={`h-9 cursor-pointer whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-all ${
                  activeTab === "ALL"
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "bg-[#F6F7F9] text-slate-700 hover:bg-slate-200/80"
                }`}
              >
                All Verified Jobs{" "}
                {publicSearchQuery.data
                  ? `(${publicSearchQuery.data.total})`
                  : ""}
              </button>

              <button
                type="button"
                onClick={() =>
                  gateGuest(() => setActiveTab("MATCHED"), "/jobs?tab=matched")
                }
                className={`h-9 cursor-pointer whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-all ${
                  activeTab === "MATCHED"
                    ? "bg-[#C69749] text-[#041E42] shadow-2xs"
                    : "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
                }`}
              >
                Matched to My Profile
              </button>
            </div>

            {activeTab === "ALL" && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#041E42] hover:border-[#C69749] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#B28336]" />
                <span>
                  Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {activeTab === "ALL" && (
            <aside className="hidden lg:col-span-3 lg:block">
              <div className="sticky top-22 rounded-2xl border border-slate-200/95 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)]">
                {renderFilterPanel()}
              </div>
            </aside>
          )}

          <section
            className={
              activeTab === "ALL" ? "lg:col-span-9" : "lg:col-span-12"
            }
          >
            {activeTab === "ALL" ? (
              publicSearchQuery.isLoading ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                    />
                  ))}
                </div>
              ) : publicSearchQuery.data?.items.length ? (
                <div
                  key={`page-${pageIndex}`}
                  className="animate-[fadeSlideUp_220ms_cubic-bezier(0.22,1,0.36,1)_both]"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {publicSearchQuery.data.items.map((job) => (
                      <JobCard
                        key={job.id}
                        job={toSharedJobCard(job)}
                        onSelectJob={openJobPopup}
                        onToggleSave={handleSaveClick}
                        isSaving={saveMutation.isPending}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-2xs">
                      <p className="text-xs font-medium text-slate-600 tabular-nums">
                        Page{" "}
                        <span className="font-semibold text-[#041E42]">
                          {pageIndex + 1}
                        </span>{" "}
                        of{" "}
                        <span className="font-semibold text-[#041E42]">
                          {totalPages}
                        </span>{" "}
                        · Showing up to {PAGE_SIZE} of {totalJobs} jobs
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={pageIndex === 0}
                          onClick={() => {
                            setPageIndex((p) => Math.max(0, p - 1));
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-[#041E42] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          <span>Previous</span>
                        </button>
                        <button
                          type="button"
                          disabled={pageIndex + 1 >= totalPages}
                          onClick={() => {
                            setPageIndex((p) => p + 1);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#041E42] px-3.5 text-xs font-semibold text-white hover:bg-[#0A2E5C] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <span>Next</span>
                          <ChevronRight className="h-3.5 w-3.5 text-[#C69749]" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                  <Briefcase className="mx-auto h-10 w-10 text-slate-300" />
                  <h2 className="mt-3 text-base font-semibold text-[#041E42]">
                    No matching jobs found
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Try broadening your location, removing salary caps, or
                    resetting filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                  >
                    Reset All Filters
                  </button>
                </div>
              )
            ) : matchedJobsQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                  />
                ))}
              </div>
            ) : matchedJobsQuery.data?.items.length ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {matchedJobsQuery.data.items.map((job) => (
                  <JobCard
                    key={job.id}
                    job={toSharedJobCard(job)}
                    onSelectJob={openJobPopup}
                    onToggleSave={handleSaveClick}
                    isSaving={saveMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-[#B28336]" />
                <h2 className="mt-3 text-base font-semibold text-[#041E42]">
                  Complete your profile to see personalized role matches
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Add your skills, experience, and preferred locations on your
                  profile.
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/candidate/profile")}
                  className="mt-4 cursor-pointer rounded-xl bg-[#041E42] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  Update My Profile
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      {mounted &&
        mobileFiltersOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Job Filters"
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 z-[100] flex justify-end bg-[#041E42]/60 pt-[max(3.5rem,env(safe-area-inset-top))] backdrop-blur-xs lg:hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-xs flex-col overflow-hidden bg-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
                <span className="text-sm font-semibold text-[#041E42]">
                  Job Filters
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-8">
                {renderFilterPanel()}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="mt-6 h-10 w-full cursor-pointer rounded-xl bg-[#041E42] text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  Show Results
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <JobDetailModal
        jobId={selectedJobId}
        onClose={closeJobPopup}
        onSelectJob={openJobPopup}
      />
      <MasterFooter />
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