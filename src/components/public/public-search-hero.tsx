"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building2,
  ChevronRight,
  MapPin,
  Search,
  TrendingUp,
} from "lucide-react";
import { ToolFeatureCycleCard } from "@/components/public/tool-cycle-feature-card";
import { publicJobsApi } from "@/lib/api/public-jobs";
import type { PublicJobCard } from "@/types/public-jobs";

const EXPERIENCE_PRESETS = [
  { label: "Fresher (0 yrs)", value: "FRESHER" },
  { label: "0 – 1 Years", value: "0_1" },
  { label: "1 – 3 Years", value: "1_3" },
  { label: "3 – 5 Years", value: "3_5" },
  { label: "5 – 10 Years", value: "5_10" },
  { label: "10+ Years", value: "10_PLUS" },
] as const;

const QUICK_FILTERS = [
  { label: "Remote", params: "workplace_type=REMOTE" },
  { label: "Full-Time", params: "employment_type=FULL_TIME" },
  { label: "Contract", params: "employment_type=CONTRACT" },
  { label: "Internship", params: "employment_type=INTERNSHIP" },
  { label: "On-site", params: "workplace_type=ONSITE" },
  { label: "Hybrid", params: "workplace_type=HYBRID" },
] as const;

const POPULAR_ROLES = [
  "Full Stack Developer",
  "React & TypeScript",
  "Python Developer",
  "Data Analyst",
  "Product Manager",
  "HR & Recruiter",
] as const;

const POPULAR_CITIES = [
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Remote",
] as const;

export function PublicSearchHero() {
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  const [keyword, setKeyword] = useState("");
  const [experience, setExperience] = useState("");
  const [location, setLocation] = useState("");

  const [activeDropdown, setActiveDropdown] = useState<
    "keyword" | "location" | null
  >(null);
  const [liveMatches, setLiveMatches] = useState<PublicJobCard[]>([]);
  const [liveTotalCount, setLiveTotalCount] = useState<number>(0);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const buildSearchUrl = (overrides?: {
    q?: string;
    experience_range?: string;
    location?: string;
  }) => {
    const qVal = (overrides?.q ?? keyword).trim();
    const expVal = overrides?.experience_range ?? experience;
    const locVal = (overrides?.location ?? location).trim();

    const query = new URLSearchParams();
    if (qVal) query.set("q", qVal);
    if (expVal) query.set("experience_range", expVal);
    if (locVal) {
      if (locVal.toLowerCase() === "remote") {
        query.set("workplace_type", "REMOTE");
      } else {
        query.set("location", locVal);
      }
    }
    const qs = query.toString();
    return qs ? `/jobs?${qs}` : "/jobs";
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveDropdown(null);
    router.push(buildSearchUrl());
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setActiveDropdown(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveDropdown(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Wire live job search preview to /public/jobs
  useEffect(() => {
    const trimmedQ = keyword.trim();
    const trimmedLoc = location.trim();

    if (!activeDropdown && !trimmedQ && !trimmedLoc && !experience) {
      setLiveMatches([]);
      setLiveTotalCount(0);
      setIsSearchingLive(false);
      return;
    }

    if (!activeDropdown) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearchingLive(true);
      try {
        const res = await publicJobsApi.browseJobs(
          {
            q: trimmedQ || undefined,
            location:
              trimmedLoc && trimmedLoc.toLowerCase() !== "remote"
                ? trimmedLoc
                : undefined,
            workplace_type:
              trimmedLoc.toLowerCase() === "remote" ? "REMOTE" : undefined,
            experience_range:
              (experience as
                | "FRESHER"
                | "0_1"
                | "1_3"
                | "3_5"
                | "5_10"
                | "10_PLUS"
                | undefined) || undefined,
            limit: 5,
            offset: 0,
          },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setLiveMatches(res.items ?? []);
          setLiveTotalCount(res.total ?? 0);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLiveMatches([]);
          setLiveTotalCount(0);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingLive(false);
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeDropdown, keyword, location, experience]);

  const filteredSuggestions = POPULAR_ROLES.filter((item) =>
    keyword.trim()
      ? item.toLowerCase().includes(keyword.trim().toLowerCase())
      : true
  );

  const filteredCities = POPULAR_CITIES.filter((city) =>
    location.trim()
      ? city.toLowerCase().includes(location.trim().toLowerCase())
      : true
  );

  const formatPayPill = (job: PublicJobCard) => {
    if (job.salary_min_lpa != null && job.salary_max_lpa != null) {
      return `₹${job.salary_min_lpa}–${job.salary_max_lpa} LPA`;
    }
    if (job.salary_min_lpa != null) {
      return `From ₹${job.salary_min_lpa} LPA`;
    }
    return job.workplace_type.replaceAll("_", " ");
  };

  return (
    <section className="relative z-10 w-full">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-16 lg:px-8">
        {/* Top Guarantee Pill */}


        {/* Main Hero Headline */}
        <h1 className="mt-5 max-w-3xl text-3xl font-semibold tracking-tight text-[#041E42] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.12]">
          Work That <span className="text-[#C69749]">Fits You</span>
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base lg:text-lg">
          Find verified openings across India, check if your skills match before
          you apply, and follow every application step by step.
        </p>

        {/* Search Bar + Wired Live Jobs Dropdown */}
        <div
          ref={searchContainerRef}
          className="relative mt-7 w-full max-w-4xl text-left"
        >
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Job search"
            className="w-full rounded-2xl border border-slate-200/95 bg-white p-2.5 shadow-[0_12px_36px_-10px_rgba(4,30,66,0.10)] transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:border-[#C69749] focus-within:shadow-[0_16px_44px_-10px_rgba(4,30,66,0.14)] md:flex md:items-center md:rounded-full md:py-2 md:pr-2 md:pl-6"
          >
            {/* Role / Skill / Company */}
            <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 px-3 md:h-10 md:py-1">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onFocus={() => setActiveDropdown("keyword")}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setActiveDropdown("keyword");
                }}
                placeholder="Job title, skill, or company..."
                aria-label="Job title, skill, or company"
                className="w-full min-w-0 bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="hidden h-6 w-px shrink-0 bg-slate-200 md:block" />

            {/* Experience */}
            <div className="flex h-11 min-w-0 items-center gap-2 border-t border-slate-100 px-3 md:h-10 md:w-48 md:shrink-0 md:border-t-0 md:py-1">
              <Briefcase className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                aria-label="Experience level"
                className="w-full min-w-0 cursor-pointer bg-transparent text-sm text-slate-600 focus:text-[#041E42] focus:outline-none"
              >
                <option value="">Any experience</option>
                {EXPERIENCE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden h-6 w-px shrink-0 bg-slate-200 md:block" />

            {/* City / Remote */}
            <div className="flex h-11 min-w-0 items-center gap-2 border-t border-slate-100 px-3 md:h-10 md:w-52 md:shrink-0 md:border-t-0 md:py-1">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={location}
                onFocus={() => setActiveDropdown("location")}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setActiveDropdown("location");
                }}
                placeholder="City or Remote"
                aria-label="City or Remote"
                className="w-full min-w-0 bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-2 h-11 w-full shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-[#041E42] px-7 text-sm font-semibold text-white transition-[color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#0A2E5C] active:scale-[0.98] md:mt-0 md:h-10 md:w-auto md:rounded-full"
            >
              Find Jobs
            </button>
          </form>

          {/* Live Search Results & Suggestions Dropdown */}
          {activeDropdown && (
            <div
              role="listbox"
              aria-label="Matching jobs and suggestions"
              className="animate-[fadeSlideUp_180ms_cubic-bezier(0.22,1,0.36,1)_both] absolute inset-x-0 top-full z-40 mt-2 max-h-[25rem] overflow-y-auto rounded-2xl border border-slate-200/95 bg-white p-3.5 shadow-[0_20px_48px_-12px_rgba(4,30,66,0.20)] sm:p-4"
            >
              {activeDropdown === "keyword" ? (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <TrendingUp className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>
                        {keyword.trim()
                          ? "Suggested Roles & Skills"
                          : "Popular Roles & Skills"}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {filteredSuggestions.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setKeyword(tag);
                            setActiveDropdown(null);
                            router.push(buildSearchUrl({ q: tag }));
                          }}
                          className="cursor-pointer rounded-full border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-medium text-[#041E42] transition hover:border-[#C69749] hover:bg-[#FBF7F0]"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Published Jobs from Backend */}
                  <div className="border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <span>
                        {keyword.trim() || location.trim() || experience
                          ? `Matching Openings (${liveTotalCount})`
                          : "Latest Verified Openings"}
                      </span>
                      {isSearchingLive && (
                        <span className="text-[10px] font-semibold text-[#9A6F26]">
                          Searching...
                        </span>
                      )}
                    </div>

                    {liveMatches.length > 0 ? (
                      <div className="mt-2 divide-y divide-slate-100">
                        {liveMatches.map((job) => (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => {
                              setActiveDropdown(null);
                              router.push(`/jobs?job=${job.id}`);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left transition hover:bg-[#F6F7F9] sm:rounded-xl sm:px-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#041E42] sm:text-sm">
                                {job.job_title}
                              </p>
                              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-slate-500">
                                <Building2 className="h-3 w-3 shrink-0 text-[#B28336]" />
                                <span className="truncate">
                                  {job.hiring_organisation_display}
                                </span>
                                <span>/</span>
                                <span className="truncate">
                                  {job.job_location || "India"}
                                </span>
                              </p>
                            </div>
                            <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#C69749] bg-[#FBF7F0] px-2.5 py-1 text-[11px] font-semibold text-[#9A6F26] tabular-nums">
                              {formatPayPill(job)}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      !isSearchingLive && (
                        <p className="mt-2 text-xs text-slate-500">
                          No instant matches yet — click{" "}
                          <strong className="text-[#041E42]">Find Jobs</strong>{" "}
                          to browse all open positions.
                        </p>
                      )
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <MapPin className="h-3.5 w-3.5 text-[#B28336]" />
                      <span>Popular Cities &amp; Remote</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {filteredCities.map((city) => (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            setLocation(city);
                            setActiveDropdown(null);
                            router.push(buildSearchUrl({ location: city }));
                          }}
                          className="cursor-pointer rounded-full border border-slate-200 bg-[#F6F7F9] px-3 py-1.5 text-xs font-medium text-[#041E42] transition hover:border-[#C69749] hover:bg-[#FBF7F0]"
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>

                  {liveMatches.length > 0 && (
                    <div className="border-t border-slate-100 pt-3">
                      <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                        Open Roles in {location.trim() || "Top Cities"} (
                        {liveTotalCount})
                      </p>
                      <div className="mt-2 divide-y divide-slate-100">
                        {liveMatches.map((job) => (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => {
                              setActiveDropdown(null);
                              router.push(`/jobs?job=${job.id}`);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 py-2 text-left transition hover:bg-[#F6F7F9] sm:rounded-xl sm:px-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#041E42]">
                                {job.job_title}
                              </p>
                              <p className="truncate text-[11px] text-slate-500">
                                {job.hiring_organisation_display}
                              </p>
                            </div>
                            <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#C69749] bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6F26] tabular-nums">
                              {formatPayPill(job)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="truncate text-[11px] text-slate-400">
                  Filter by salary, work mode, and department on the jobs page
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown(null);
                    router.push(buildSearchUrl());
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap font-semibold text-[#041E42] hover:text-[#9A6F26]"
                >
                  <span>View all jobs</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Primary & Secondary Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => router.push(buildSearchUrl())}
            className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-5 text-xs font-semibold text-white transition-[color,background-color,transform] duration-200 hover:bg-[#0A2E5C] active:scale-[0.98] sm:text-sm"
          >
            <span>Explore Verified Jobs</span>
            <ArrowRight className="h-4 w-4 text-[#C69749]" />
          </button>

          <button
            type="button"
            onClick={() => router.push("/jobs?tab=matched")}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-[#041E42] transition-[color,background-color,border-color,transform] duration-200 hover:border-[#C69749] hover:bg-[#FBF7F0] active:scale-[0.98] sm:text-sm"
          >
            <span>Jobs Matched to Me</span>
          </button>
        </div>

        {/* Quick Work-Mode & Role Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {QUICK_FILTERS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => router.push(`/jobs?${item.params}`)}
              className="inline-flex h-8 cursor-pointer items-center whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 4-Card Feature Strip Only */}
        <div className="mt-10 w-full">
          <ToolFeatureCycleCard />
        </div>
      </div>
    </section>
  );
}