"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2 } from "lucide-react";

interface AboutHeroProps {
  isLoading?: boolean;
}

export function AboutHero({ isLoading = false }: AboutHeroProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  if (isLoading) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading About Works24"
        className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 pt-12 pb-12 text-center sm:px-6 sm:pt-16 sm:pb-16 lg:px-8"
      >
        <div className="h-8 w-64 animate-pulse rounded-full bg-slate-200/75" />
        <div className="mt-5 h-12 w-3/4 max-w-xl animate-pulse rounded-2xl bg-slate-200/75" />
        <div className="mt-4 h-16 w-full max-w-2xl animate-pulse rounded-2xl bg-slate-200/60" />
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <div className="h-11 w-40 animate-pulse rounded-xl bg-slate-200/80" />
          <div className="h-11 w-40 animate-pulse rounded-xl bg-slate-200/65" />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="about-hero-heading"
      className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-4 pt-10 pb-12 text-center sm:px-6 sm:pt-14 sm:pb-14 lg:px-8 lg:pt-16 lg:pb-16"
    >
      {/* Eyebrow Badge */}
      <div
        className={`flex flex-wrap items-center justify-center gap-2 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
        }`}
      >
        <a
          href="https://www.vamcapital.in"
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex max-w-full items-center gap-2 rounded-full border border-[#C69749]/60 bg-white px-4 py-1.5 text-xs font-semibold text-[#041E42] shadow-[0_2px_0_0_rgba(198,151,73,0.3)] transition-[border-color,background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-[#FBF7F0] sm:text-sm"
        >
          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
          <span className="truncate">
            About Works24 · VAM Capital Advisors Private Limited
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9A6F26] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>

      {/* Main Headline */}
      <h1
        id="about-hero-heading"
        style={{ transitionDelay: "60ms" }}
        className={`mt-5 max-w-3xl text-3xl font-semibold tracking-tight text-[#041E42] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.12] ${
          mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        Find Jobs That{" "}
        <span className="text-[#C69749]">Fit Your Profile</span>
      </h1>

      {/* Exact Intro Copy from Works24_About_Us.docx */}
      <p
        style={{ transitionDelay: "120ms" }}
        className={`mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-lg ${
          mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        Works24 is a job platform for people looking for their next role and
        organisations looking for their next hire. We bring job seekers, direct
        employers, and recruitment agencies together in one place.
      </p>

      {/* Primary & Secondary Action Buttons */}
      <div
        style={{ transitionDelay: "180ms" }}
        className={`mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-3.5 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <Link
          href="/jobs"
          className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-6 text-sm font-semibold text-white shadow-[0_4px_0_0_#021126] transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 active:shadow-[0_1px_0_0_#021126]"
        >
          <span>Browse Jobs</span>
          <ArrowRight className="h-4 w-4 text-[#C69749]" />
        </Link>

        <Link
          href="/register/employer"
          className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-xl border border-[#C69749] bg-white px-6 text-sm font-semibold text-[#9A6F26] shadow-[0_3px_0_0_rgba(198,151,73,0.45)] transition-[border-color,background-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0.5 active:shadow-[0_1px_0_0_rgba(198,151,73,0.35)]"
        >
          Post a Job
        </Link>
      </div>
    </section>
  );
}