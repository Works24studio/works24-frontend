"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Building2,
  ChevronRight,
  MapPin,
  Search,
  TrendingUp,
  WandSparkles,
  X,
} from "lucide-react";
import { ToolFeatureCycleCard } from "@/components/public/tool-cycle-feature-card";
import { INDIA_STATE_DIRECTORY } from "@/lib/constants/india-locations";
import { publicJobsApi } from "@/lib/api/public-jobs";
import { useAuthStore } from "@/store/auth-store";
import type { PublicJobCard } from "@/types/public-jobs";

const EXPERIENCE_PRESETS = [
  { label: "Fresher", value: "FRESHER" },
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
  "Operations Manager",
  "Financial Analyst",
  "Sales Executive",
  "HR & Recruiter",
  "Software Engineer",
  "Customer Support Lead",
] as const;

const LOCATION_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  bombay: "Mumbai",
  calcutta: "Kolkata",
  madras: "Chennai",
  poona: "Pune",
  cochin: "Kochi",
  trivandrum: "Thiruvananthapuram",
  mysore: "Mysuru",
  baroda: "Vadodara",
  vizag: "Visakhapatnam",
  allahabad: "Prayagraj",
};

export function PublicSearchHero() {
  const router = useRouter();
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const platformUser = useAuthStore((s) => s.platformUser);

  const [mounted, setMounted] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [experience, setExperience] = useState("");
  const [location, setLocation] = useState("");
  const [selectedState, setSelectedState] = useState("");

  const [activeDropdown, setActiveDropdown] = useState<
    "keyword" | "location" | null
  >(null);
  const [liveMatches, setLiveMatches] = useState<PublicJobCard[]>([]);
  const [liveTotalCount, setLiveTotalCount] = useState<number>(0);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isLoggedIn = mounted && Boolean(platformUser);

  const buildSearchUrl = (overrides?: {
    q?: string;
    experience_range?: string;
    location?: string;
    state?: string;
  }) => {
    const qVal = (overrides?.q ?? keyword).trim();
    const expVal = overrides?.experience_range ?? experience;
    const locVal = (overrides?.location ?? location).trim();
    const stateVal = (overrides?.state ?? selectedState).trim();

    const query = new URLSearchParams();
    if (qVal) query.set("q", qVal);
    if (expVal) query.set("experience_range", expVal);
    if (locVal) {
      if (locVal.toLowerCase() === "remote") {
        query.set("workplace_type", "REMOTE");
      } else if (stateVal && locVal.toLowerCase() === stateVal.toLowerCase()) {
        query.set("state", stateVal);
      } else {
        query.set("location", locVal);
      }
    } else if (stateVal) {
      query.set("state", stateVal);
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

  useEffect(() => {
    const trimmedQ = keyword.trim();
    const trimmedLoc = location.trim();

    if (activeDropdown !== "keyword") return;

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
    }, 200);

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

  const locationSearchMatches = useMemo(() => {
    const raw = location.trim().toLowerCase();
    if (!raw) return [];

    const aliasTarget = Object.entries(LOCATION_ALIASES).find(([alias]) =>
      alias.startsWith(raw)
    )?.[1];

    const results: Array<{ label: string; sublabel: string; isState: boolean }> =
      [];
    const seen = new Set<string>();

    const pushUnique = (label: string, sublabel: string, isState: boolean) => {
      const key = `${label.toLowerCase()}|${isState}`;
      if (seen.has(key)) return;
      seen.add(key);
      results.push({ label, sublabel, isState });
    };

    if ("remote".includes(raw) || "work from home".includes(raw)) {
      pushUnique("Remote", "Work from anywhere", false);
    }

    for (const group of INDIA_STATE_DIRECTORY) {
      if (group.state.toLowerCase().includes(raw)) {
        pushUnique(group.state, "State · All cities", true);
      }
      for (const city of group.cities) {
        if (
          city.toLowerCase().includes(raw) ||
          (aliasTarget && city.toLowerCase() === aliasTarget.toLowerCase())
        ) {
          pushUnique(city, group.state, false);
        }
      }
    }

    return results.slice(0, 10);
  }, [location]);

  const selectCity = (city: string) => {
    setLocation(city);
    setSelectedState("");
    setActiveDropdown(null);
    router.push(buildSearchUrl({ location: city, state: "" }));
  };

  const selectWholeState = (stateName: string) => {
    setLocation(stateName);
    setSelectedState(stateName);
    setActiveDropdown(null);
    router.push(buildSearchUrl({ location: stateName, state: stateName }));
  };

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
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-10 pb-16 text-center sm:px-6 sm:pt-14 lg:px-8">
        <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-[#041E42] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.12]">
          Work That <span className="text-[#C69749]">Fits You</span>
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base lg:text-lg">
          Find verified jobs across India, see which ones match your skills, and
          track your applications.
        </p>

        {/* Search Bar + Auto-Suggest Popovers */}
        <div
          ref={searchContainerRef}
          className="relative mt-7 w-full max-w-4xl text-left"
        >
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Job search"
            className="w-full rounded-2xl border border-slate-200/95 bg-white p-2.5 shadow-[0_12px_36px_-10px_rgba(4,30,66,0.10)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:border-[#C69749] focus-within:shadow-[0_18px_48px_-12px_rgba(4,30,66,0.16)] md:flex md:items-center md:rounded-full md:py-2 md:pr-2 md:pl-6"
          >
            {/* Keyword Input */}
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
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword("")}
                  aria-label="Clear keyword"
                  className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-[#041E42]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="hidden h-6 w-px shrink-0 bg-slate-200 md:block" />

            {/* Experience Select */}
            <div className="flex h-11 min-w-0 items-center gap-2 border-t border-slate-100 px-3 md:h-10 md:w-44 md:shrink-0 md:border-t-0 md:py-1">
              <Briefcase className="h-4 w-4 shrink-0 text-slate-400" />
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                aria-label="Experience level"
                className="w-full min-w-0 cursor-pointer bg-transparent text-sm text-slate-600 transition-colors duration-150 focus:text-[#041E42] focus:outline-none"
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

            {/* Location Input (Opens suggestion list ONLY when user types) */}
            <div className="flex h-11 min-w-0 items-center gap-2 border-t border-slate-100 px-3 md:h-10 md:w-56 md:shrink-0 md:border-t-0 md:py-1">
              <MapPin className="h-4 w-4 shrink-0 text-[#B28336]" />
              <input
                type="text"
                value={location}
                onFocus={() => {
                  if (location.trim().length > 0) {
                    setActiveDropdown("location");
                  } else {
                    setActiveDropdown(null);
                  }
                }}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setLocation(nextVal);
                  setSelectedState("");
                  setActiveDropdown(
                    nextVal.trim().length > 0 ? "location" : null
                  );
                }}
                placeholder="State, City, or Remote"
                aria-label="State, City, or Remote"
                autoComplete="off"
                className="w-full min-w-0 bg-transparent text-sm text-[#041E42] placeholder:text-slate-400 focus:outline-none"
              />
              {location && (
                <button
                  type="button"
                  onClick={() => {
                    setLocation("");
                    setSelectedState("");
                    setActiveDropdown(null);
                  }}
                  aria-label="Clear location"
                  className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-[#041E42]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="mt-2 h-11 w-full shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-[#041E42] px-7 text-sm font-semibold text-white transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#0A2E5C] hover:shadow-md active:scale-[0.98] md:mt-0 md:h-10 md:w-auto md:rounded-full"
            >
              Find Jobs
            </button>
          </form>

          {/* Keyword Compact List Popover */}
          {activeDropdown === "keyword" && (
            <div
              role="listbox"
              aria-label="Matching jobs and suggestions"
              className="animate-[fadeSlideUp_160ms_cubic-bezier(0.22,1,0.36,1)_both] absolute top-full left-0 z-40 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_40px_-12px_rgba(4,30,66,0.18)] md:w-[500px]"
            >
              <div className="max-h-72 overflow-y-auto overscroll-contain scroll-smooth p-2.5 [scrollbar-width:thin]">
                <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  <TrendingUp className="h-3 w-3 text-[#B28336]" />
                  <span>
                    {keyword.trim() ? "Suggested Roles" : "Popular Roles"}
                  </span>
                </div>

                <ul className="mt-0.5 space-y-0.5">
                  {filteredSuggestions.map((tag) => (
                    <li key={tag}>
                      <button
                        type="button"
                        onClick={() => {
                          setKeyword(tag);
                          setActiveDropdown(null);
                          router.push(buildSearchUrl({ q: tag }));
                        }}
                        className="group flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[#041E42] transition-all duration-150 ease-out hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Search className="h-3 w-3 shrink-0 text-slate-400 transition-colors duration-150 group-hover:text-[#B28336]" />
                          <span className="truncate">{tag}</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#B28336] opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-2 border-t border-slate-100 pt-2">
                  <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    <span>
                      {keyword.trim() || location.trim() || experience
                        ? `Matching Openings (${liveTotalCount})`
                        : "Latest Openings"}
                    </span>
                    {isSearchingLive && (
                      <span className="text-[10px] font-semibold text-[#9A6F26]">
                        Searching...
                      </span>
                    )}
                  </div>

                  {liveMatches.length > 0 ? (
                    <ul className="mt-0.5 space-y-0.5">
                      {liveMatches.map((job) => (
                        <li key={job.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveDropdown(null);
                              router.push(`/jobs?job=${job.id}`);
                            }}
                            className="group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors duration-150 hover:bg-[#F6F7F9]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-[#041E42] transition-colors duration-150 group-hover:text-[#9A6F26]">
                                {job.job_title}
                              </p>
                              <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
                                <Building2 className="h-3 w-3 shrink-0 text-[#B28336]" />
                                <span className="truncate">
                                  {job.hiring_organisation_display}
                                </span>
                                <span>·</span>
                                <span className="truncate">
                                  {job.job_location || "India"}
                                </span>
                              </p>
                            </div>
                            <span className="shrink-0 whitespace-nowrap rounded-md border border-[#C69749]/60 bg-[#FBF7F0] px-2 py-0.5 text-[10px] font-semibold text-[#9A6F26] tabular-nums">
                              {formatPayPill(job)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    !isSearchingLive && (
                      <p className="px-2 py-1.5 text-[11px] text-slate-500">
                        Press <strong className="text-[#041E42]">Find Jobs</strong>{" "}
                        to browse all open positions.
                      </p>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Location Auto-Suggest Small List (Only shown while typing) */}
          {activeDropdown === "location" && location.trim().length > 0 && (
            <div
              role="listbox"
              aria-label="Location suggestions"
              className="animate-[fadeSlideUp_150ms_cubic-bezier(0.22,1,0.36,1)_both] absolute top-full right-0 z-40 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200/95 bg-white shadow-[0_18px_40px_-12px_rgba(4,30,66,0.18)] md:w-[320px]"
            >
              <ul className="max-h-56 divide-y divide-slate-100/70 overflow-y-auto overscroll-contain scroll-smooth p-1.5 [scrollbar-width:thin]">
                {locationSearchMatches.length > 0 ? (
                  locationSearchMatches.map((m) => (
                    <li key={`${m.label}-${m.sublabel}`}>
                      <button
                        type="button"
                        onClick={() =>
                          m.isState
                            ? selectWholeState(m.label)
                            : selectCity(m.label)
                        }
                        className="group flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left transition-all duration-150 ease-out hover:bg-[#FBF7F0] hover:pl-3"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors duration-150 group-hover:text-[#B28336]" />
                          <span className="truncate text-xs font-medium text-[#041E42] transition-colors duration-150 group-hover:text-[#9A6F26]">
                            {m.label}
                          </span>
                        </span>
                        <span className="shrink-0 pl-2 text-[10px] text-slate-400">
                          {m.sublabel}
                        </span>
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="px-2.5 py-2 text-xs text-slate-500">
                    Press <strong className="text-[#041E42]">Find Jobs</strong>{" "}
                    to search &ldquo;{location.trim()}&rdquo;.
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Primary & Secondary Action Buttons (Auto-hidden when logged in) */}
        {!isLoggedIn && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push(buildSearchUrl())}
              className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-5 text-xs font-semibold text-white shadow-[0_3px_0_0_#021126] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] hover:shadow-md active:translate-y-0 sm:text-sm"
            >
              <span>Browse All Jobs</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </button>

            <button
              type="button"
              onClick={() => router.push("/jobs?tab=matched")}
              className="group/aimatch inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-[#7E182B]/80 bg-gradient-to-r from-[#580D1A] via-[#480914] to-[#37050E] px-5 text-xs font-semibold text-white shadow-[0_3px_0_0_#2A030A] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#E5B869] hover:from-[#6A1020] hover:via-[#540B18] hover:to-[#3E0610] hover:shadow-[0_6px_18px_-4px_rgba(88,13,26,0.45)] active:translate-y-0 sm:text-sm"
            >
              <WandSparkles className="h-4 w-4 shrink-0 text-[#E5B869] animate-[wandFloat_2.6s_ease-in-out_infinite] motion-reduce:animate-none transition-transform duration-200 group-hover/aimatch:scale-115" />
              <span>AI Match Jobs</span>
            </button>
          </div>
        )}

        {/* Quick Work-Mode & Role Pills */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {QUICK_FILTERS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => router.push(`/jobs?${item.params}`)}
              className="inline-flex h-8 cursor-pointer items-center whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* 4-Card Feature Strip */}
        <div className="mt-10 w-full">
          <ToolFeatureCycleCard />
        </div>
      </div>
    </section>
  );
}