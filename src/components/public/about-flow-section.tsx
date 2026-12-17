"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";

interface FlowMilestone {
  step: string;
  label: string;
  title: string;
  description: string;
  previewBadge: string;
  previewTitle: string;
  previewMeta: string;
  checklist: string[];
}

const FLOW_MILESTONES: FlowMilestone[] = [
  {
    step: "01",
    label: "Company Check",
    title: "Every Employer Is Checked First",
    description:
      "We verify every company and hiring agency before they can post a job on Works24.",
    previewBadge: "Verified Employer",
    previewTitle: "Company & Agency Details Confirmed",
    previewMeta: "Business registration and work email verified",
    checklist: [
      "Direct companies and agencies are clearly marked",
      "Confidential client hiring is shown upfront",
      "No fake or unverified job posts",
    ],
  },
  {
    step: "02",
    label: "Clear Job Details",
    title: "Pay, City & Work Mode Shown Upfront",
    description:
      "Every job listing shows the salary range, work location or remote option, and skills needed before you apply.",
    previewBadge: "Clear Job Details",
    previewTitle: "Senior Backend Engineer · Bengaluru / Hybrid",
    previewMeta: "₹18 – 24 LPA · Full-Time · 3 – 5 Years",
    checklist: [
      "Salary range and work mode shown clearly",
      "Simple role and experience tags",
      "Always free for job seekers to apply",
    ],
  },
  {
    step: "03",
    label: "Skill Fit Check",
    title: "Check Your Fit Before Applying",
    description:
      "Compare your resume with your profile and see which skills match the job before you submit.",
    previewBadge: "Resume & Skill Sync",
    previewTitle: "6 of 7 Required Skills Matched",
    previewMeta: "Matched: Python, FastAPI, PostgreSQL, Docker, Redis, Git",
    checklist: [
      "Compare your resume and profile side by side",
      "See matched and missing skills in seconds",
      "Apply only to roles that fit your background",
    ],
  },
  {
    step: "04",
    label: "Live Status Updates",
    title: "Track Every Step of Your Application",
    description:
      "Never wonder what happened after applying. Follow your progress as employers review, shortlist, and schedule interviews.",
    previewBadge: "Live Application Tracking",
    previewTitle: "Applied → Under Review → Shortlisted → Interview",
    previewMeta: "Updated directly by the hiring team",
    checklist: [
      "See live status updates on your dashboard",
      "Get alerts when matching jobs are posted",
      "Clear updates at every hiring stage",
    ],
  },
];

export function AboutFlowSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const flowAreaRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [visible, setVisible] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [manualLock, setManualLock] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleScroll = () => {
      if (motionQuery.matches || manualLock) return;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

      rafRef.current = requestAnimationFrame(() => {
        const area = flowAreaRef.current;
        if (!area) return;

        const rect = area.getBoundingClientRect();
        const vh = Math.max(1, window.innerHeight);

        const start = vh * 0.72;
        const end = vh * 0.22;
        const raw = (start - rect.top) / Math.max(1, start - end);
        const clamped = Math.max(0, Math.min(0.999, raw));
        const nextStep = Math.floor(clamped * FLOW_MILESTONES.length);

        setActiveStep(nextStep);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [manualLock]);

  const current = FLOW_MILESTONES[activeStep] ?? FLOW_MILESTONES[0];
  const progressPercent = ((activeStep + 1) / FLOW_MILESTONES.length) * 100;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="about-flow-heading"
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-4 pb-16 sm:px-6 sm:pt-6 sm:pb-24 lg:px-8"
    >
      {/* Centered Header */}
      <div
        className={`mx-auto max-w-2xl text-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <p className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
          How It Works
        </p>
        <h2
          id="about-flow-heading"
          className="mt-2 text-2xl font-semibold tracking-tight text-[#041E42] sm:text-4xl"
        >
          From Job to Interview
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Scroll down or pick any step to see how Works24 keeps hiring simple
          and clear.
        </p>
      </div>

      {/* Scroll-Linked Interactive Split Flow */}
      <div
        ref={flowAreaRef}
        style={{ transitionDelay: "100ms" }}
        className={`mt-10 grid grid-cols-1 items-stretch gap-8 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:grid-cols-12 lg:gap-10 ${
          visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        {/* Left Column (5 cols): Milestone Track */}
        <div className="relative flex flex-col justify-center lg:col-span-5">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute top-3 bottom-3 left-3.5 w-0.5 bg-slate-200"
            >
              <div
                style={{ height: `${progressPercent}%` }}
                className="w-full bg-[#C69749] transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </div>

            <div className="space-y-2">
              {FLOW_MILESTONES.map((item, idx) => {
                const isActive = idx === activeStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      setManualLock(true);
                      setActiveStep(idx);
                    }}
                    aria-pressed={isActive}
                    className={`group relative flex w-full cursor-pointer items-start gap-4 rounded-2xl py-3.5 pr-4 pl-10 text-left transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? "bg-white shadow-[0_8px_24px_-12px_rgba(4,30,66,0.14)]"
                        : "hover:bg-white/60"
                    }`}
                  >
                    <span
                      className={`absolute top-4.5 left-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 transition-colors duration-200 ${
                        isActive
                          ? "border-[#041E42] bg-[#C69749]"
                          : idx < activeStep
                            ? "border-[#C69749] bg-[#C69749]"
                            : "border-slate-300 bg-[#F6F7F9]"
                      }`}
                    />

                    <div className="min-w-0">
                      <span
                        className={`text-[11px] font-semibold tracking-wider uppercase tabular-nums ${
                          isActive ? "text-[#9A6F26]" : "text-slate-400"
                        }`}
                      >
                        Step {item.step}
                      </span>
                      <h3
                        className={`mt-0.5 text-base font-semibold transition-colors ${
                          isActive
                            ? "text-[#041E42]"
                            : "text-slate-600 group-hover:text-[#041E42]"
                        }`}
                      >
                        {item.label}
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Live Stage Preview */}
        <div className="flex min-w-0 lg:col-span-7">
          <div
            key={current.step}
            className="animate-[fadeSlideUp_260ms_cubic-bezier(0.22,1,0.36,1)_both] flex h-full w-full flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_16px_40px_-16px_rgba(4,30,66,0.12)] sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-3 py-1 text-xs font-semibold text-[#9A6F26]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>{current.previewBadge}</span>
                </span>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  {current.step} / 0{FLOW_MILESTONES.length}
                </span>
              </div>

              <h3 className="mt-5 text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
                {current.title}
              </h3>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                {current.description}
              </p>

              <div className="mt-5 rounded-2xl border border-slate-200/80 bg-[#F6F7F9] p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
                    <FileCheck2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#041E42]">
                      {current.previewTitle}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {current.previewMeta}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
              {current.checklist.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-xs font-medium text-[#041E42] sm:text-sm"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B28336]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Equal-Height, Balanced Dual CTA Cards with Centered Buttons */}
      <div
        style={{ transitionDelay: "160ms" }}
        className={`mt-14 grid grid-cols-1 items-stretch gap-5 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:grid-cols-2 lg:gap-6 ${
          visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        {/* Card 1: Job Seekers */}
        <div className="flex h-full flex-col items-center justify-between rounded-3xl border border-[#C69749]/70 bg-white p-6 text-center shadow-[0_12px_32px_-16px_rgba(4,30,66,0.12)] transition-[transform,box-shadow] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_18px_40px_-16px_rgba(4,30,66,0.16)] sm:p-8">
          <div className="flex max-w-md flex-col items-center">
            <span className="inline-flex rounded-full border border-[#C69749]/50 bg-[#FBF7F0] px-3.5 py-1 text-xs font-semibold text-[#9A6F26]">
              For Job Seekers
            </span>
            <h3 className="mt-4 text-xl font-semibold tracking-tight text-[#041E42] sm:text-2xl">
              Ready to find work that fits?
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Apply directly to verified companies, check your skill fit upfront,
              and track every step for free.
            </p>
          </div>

          <div className="mt-auto flex w-full justify-center pt-7">
            <Link
              href="/jobs"
              className="inline-flex h-11 w-full max-w-xs items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-7 text-sm font-semibold text-white shadow-[0_4px_0_0_#021126] transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 active:shadow-[0_1px_0_0_#021126] sm:w-auto sm:min-w-[200px]"
            >
              <span>Browse Jobs</span>
              <ArrowRight className="h-4 w-4 text-[#C69749]" />
            </Link>
          </div>
        </div>

        {/* Card 2: Employers & Agencies */}
        <div className="flex h-full flex-col items-center justify-between rounded-3xl border border-[#041E42] bg-[#041E42] p-6 text-center text-white shadow-[0_14px_36px_-16px_rgba(4,30,66,0.28)] transition-[transform,box-shadow] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_20px_44px_-16px_rgba(4,30,66,0.34)] sm:p-8">
          <div className="flex max-w-md flex-col items-center">
            <span className="inline-flex rounded-full border border-[#C69749]/40 bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#C69749]">
              For Employers &amp; Agencies
            </span>
            <h3 className="mt-4 text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Ready to hire with confidence?
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              Post verified roles, manage client mandates, and review matched
              applicants in one clean pipeline.
            </p>
          </div>

          <div className="mt-auto flex w-full justify-center pt-7">
            <Link
              href="/register/employer"
              className="inline-flex h-11 w-full max-w-xs items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#C69749] px-7 text-sm font-semibold text-[#041E42] shadow-[0_4px_0_0_#8E6727] transition-[background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#D4A657] active:translate-y-0.5 active:shadow-[0_1px_0_0_#8E6727] sm:w-auto sm:min-w-[200px]"
            >
              <span>Post a Job</span>
              <ArrowRight className="h-4 w-4 text-[#041E42]" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}