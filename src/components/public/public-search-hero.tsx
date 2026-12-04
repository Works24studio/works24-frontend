"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  TimerIcon,
  TrendingUp,
} from "lucide-react";
import { ToolFeatureCycleCard } from "@/components/public/tool-cycle-feature-card";
import { WhyUsMotionPanel } from "@/components/public/why-us-motion-panel";
import { publicJobsApi } from "@/lib/api/public-jobs";
import type { PublicJobCard } from "@/types/public-jobs";

const EXPERIENCE_PRESETS = [
  { label: "Fresher (0 yrs)", value: "FRESHER" },
  { label: "0 – 1 Years", value: "0_1" },
  { label: "1 – 3 Years", value: "1_3" },
  { label: "3 – 5 Years", value: "3_5" },
  { label: "5 – 10 Years", value: "5_10" },
  { label: "10+ Years", value: "10_PLUS" },
];

const QUICK_FILTERS = [
  { label: "Remote", params: "workplace_type=REMOTE" },
  { label: "Enterprise", params: "employment_type=FULL_TIME" },
  { label: "Freelance", params: "employment_type=CONTRACT" },
  { label: "Quick Gigs", params: "employment_type=INTERNSHIP" },
  { label: "Local Jobs", params: "workplace_type=ONSITE" },
  { label: "Hybrid", params: "workplace_type=HYBRID" },
];

const TRENDING_ROLES_AND_SKILLS = [
  "Full Stack Developer",
  "React & TypeScript",
  "Python FastAPI",
  "Data Analyst",
  "Product Manager",
  "HR & Talent Partner",
];

const POPULAR_CITIES = [
  "Bengaluru",
  "Delhi NCR",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Remote",
];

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
    if (locVal) query.set("location", locVal);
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

  useEffect(() => {
    const trimmedQ = keyword.trim();
    const trimmedLoc = location.trim();

    if (!activeDropdown || (!trimmedQ && !trimmedLoc)) {
      setLiveMatches([]);
      setIsSearchingLive(false);
      return;
    }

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
        }
      } catch {
        if (!controller.signal.aborted) {
          setLiveMatches([]);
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

  const filteredSuggestions = TRENDING_ROLES_AND_SKILLS.filter((item) =>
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
      {/* Static Left & Right Cards Inside Hero Section (Move Naturally With Page Scroll, Never Overlap Footer) */}
      <div className="hidden xl:absolute xl:top-1/2 xl:left-5 xl:z-20 xl:block xl:w-72 xl:-translate-y-1/2">
        <ToolFeatureCycleCard />
      </div>

      <div className="hidden xl:absolute xl:top-1/2 xl:right-5 xl:z-20 xl:block xl:w-72 xl:-translate-y-1/2">
        <WhyUsMotionPanel />
      </div>

      {/* Main Centered Hero: Title + Subtitle + Search Bar Directly Below + Quick Pills */}
      <div className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-4xl flex-col items-center justify-center px-4 pt-6 pb-16 text-center sm:px-6 xl:px-4">
        <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-[#041E42] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.12]">
          Go Where<span className="text-[#C69749]"> You Fit</span> !
        </h1>

        <p className="mt-3 max-w-xl text-sm font-medium text-slate-600 sm:mt-3.5 sm:text-base lg:text-lg">
          Full-time careers &amp; direct roles across India
        </p>

        {/* Search Bar + Instant Suggestion & Live Results Dropdown */}
        <div
          ref={searchContainerRef}
          className="relative mt-6 w-full max-w-4xl text-left sm:mt-7"
        >
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Job search"
            className="w-full rounded-2xl border border-slate-200/95 bg-white p-2.5 shadow-[0_12px_36px_-10px_rgba(4,30,66,0.12)] transition-all duration-250 focus-within:border-[#C69749] focus-within:shadow-[0_16px_44px_-10px_rgba(4,30,66,0.16)] md:flex md:items-center md:rounded-full md:py-2 md:pr-2 md:pl-6"
          >
            {/* Keyword Input */}
            <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 md:py-1.5">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onFocus={() => setActiveDropdown("keyword")}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setActiveDropdown("keyword");
                }}
                placeholder="Enter skills / designations / companies"
                aria-label="Enter skills, designations, or companies"
                className="w-full min-w-0 bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="hidden h-7 w-px shrink-0 bg-slate-200 md:block" />

            {/* Experience Select */}
            <div className="flex min-w-0 items-center gap-2 border-t border-slate-100 px-3 py-2.5 md:w-48 md:shrink-0 md:border-t-0 md:py-1.5">
              <Briefcase className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={experience}
                onFocus={() => setActiveDropdown(null)}
                onChange={(e) => setExperience(e.target.value)}
                aria-label="Select experience"
                className="w-full min-w-0 cursor-pointer bg-transparent text-sm text-slate-600 focus:text-[#041E42] focus:outline-none"
              >
                <option value="">Select experience</option>
                {EXPERIENCE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden h-7 w-px shrink-0 bg-slate-200 md:block" />

            {/* Location Input */}
            <div className="flex min-w-0 items-center gap-2 border-t border-slate-100 px-3 py-2.5 md:w-44 md:shrink-0 md:border-t-0 md:py-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                type="text"
                value={location}
                onFocus={() => setActiveDropdown("location")}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setActiveDropdown("location");
                }}
                placeholder="Enter location"
                aria-label="Enter location"
                className="w-full min-w-0 bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="mt-2 w-full shrink-0 cursor-pointer rounded-xl bg-[#041E42] px-7 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#0A2E5C] active:scale-[0.99] md:mt-0 md:w-auto md:rounded-full"
            >
              Search
            </button>
          </form>

          {/* Search Dropdown Menu */}
          {activeDropdown && (
            <div
              role="listbox"
              aria-label="Search suggestions and matching jobs"
              className="absolute inset-x-0 top-full z-40 mt-2 max-h-[24rem] overflow-y-auto rounded-2xl border border-slate-200/95 bg-white p-3.5 shadow-[0_20px_48px_-12px_rgba(4,30,66,0.20)] transition-all duration-150 sm:p-4"
            >
              {activeDropdown === "keyword" ? (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                      <TrendingUp className="h-3.5 w-3.5 text-[#C69749]" />
                      <span>
                        {keyword.trim()
                          ? "Matching Roles & Skills"
                          : "Trending Roles & Skills"}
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
                          className="cursor-pointer rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#041E42] transition hover:border-[#C69749] hover:bg-[#FBF7F0]"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(keyword.trim() || location.trim()) && (
                    <div className="border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                        <span className="inline-flex items-center gap-1.5">
                          <TimerIcon className="h-3.5 w-3.5 text-[#C69749]" />
                          <span>Live Published Openings</span>
                        </span>
                        {isSearchingLive && (
                          <span className="text-[10px] font-bold text-[#9A6F26]">
                            Updating...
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
                                router.push(`/jobs/${job.id}`);
                              }}
                              className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left transition hover:bg-[#F8FAFC] sm:rounded-xl sm:px-2"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-extrabold text-[#041E42] sm:text-sm">
                                  {job.job_title}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-slate-500">
                                  <Building2 className="h-3 w-3 shrink-0 text-[#C69749]" />
                                  <span className="truncate">
                                    {job.hiring_organisation_display}
                                  </span>
                                  <span>•</span>
                                  <span className="truncate">
                                    {job.job_location || "India"}
                                  </span>
                                </p>
                              </div>
                              <span className="shrink-0 rounded-lg bg-[#FBF7F0] px-2.5 py-1 text-[11px] font-extrabold text-[#041E42]">
                                {formatPayPill(job)}
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        !isSearchingLive && (
                          <p className="mt-2 text-xs text-slate-500">
                            Press Search or click below to view all jobs matching{" "}
                            <strong className="text-[#041E42]">
                              &ldquo;{keyword.trim() || location.trim()}&rdquo;
                            </strong>
                            .
                          </p>
                        )
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                    <MapPin className="h-3.5 w-3.5 text-[#C69749]" />
                    <span>Popular Locations &amp; Modes</span>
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
                        className="cursor-pointer rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#041E42] transition hover:border-[#C69749] hover:bg-[#FBF7F0]"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-[11px] text-slate-400">
                  Tip: Select a suggestion or hit Search for full filters
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDropdown(null);
                    router.push(buildSearchUrl());
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 font-extrabold text-[#041E42] hover:text-[#9A6F26]"
                >
                  <span>Explore all jobs</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:mt-7 sm:gap-2.5">
          {QUICK_FILTERS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => router.push(`/jobs?${item.params}`)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/95 bg-white px-4 py-2 text-xs font-semibold text-[#041E42] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-[#FBF7F0] sm:py-2.5"
            >
              <span>{item.label}</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
          ))}
        </div>

        {/* Mobile & Tablet Stacked Cards Below Quick Pills */}
        <div className="mt-8 grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-2 xl:hidden">
          <ToolFeatureCycleCard />
          <WhyUsMotionPanel />
        </div>
      </div>
    </section>
  );
}