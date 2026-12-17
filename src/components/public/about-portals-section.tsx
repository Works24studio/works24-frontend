"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Briefcase, UserCheck } from "lucide-react";

const PORTAL_CARDS = [
  {
    eyebrow: "FOR JOB SEEKERS",
    title: "For Job Seekers",
    summary:
      "Create a profile, add your CV, and explore roles based on your skills, experience, and preferences. Our AI-powered job matching is designed to help you spot roles that fit your profile and decide where to apply. Searching and applying for jobs is free.",
    ctaLabel: "Browse Jobs",
    href: "/jobs",
    icon: UserCheck,
  },
  {
    eyebrow: "FOR EMPLOYERS & AGENCIES",
    title: "For Employers and Recruitment Agencies",
    summary:
      "Post vacancies, receive applications, and review candidates in one place. Direct employers can hire for their own teams, while recruitment agencies can manage vacancies for multiple clients from a single profile.",
    ctaLabel: "Post a Job",
    href: "/register/employer",
    icon: Briefcase,
  },
] as const;

export function AboutPortalsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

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

  return (
    <section
      ref={sectionRef}
      aria-labelledby="about-portals-heading"
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-2 pb-14 sm:px-6 sm:pt-4 sm:pb-16 lg:px-8"
    >
      <div
        className={`mx-auto max-w-2xl text-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <p className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
          One Connected Platform
        </p>
        <h2
          id="about-portals-heading"
          className="mt-2 text-2xl font-semibold tracking-tight text-[#041E42] sm:text-4xl"
        >
          Built for Every Side of Hiring
        </h2>
      </div>

      {/* Balanced 2-Column Grid matching Works24_About_Us.docx */}
      <div className="mt-9 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:gap-6">
        {PORTAL_CARDS.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              style={{ transitionDelay: `${90 + idx * 80}ms` }}
              className={`group flex h-full flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_6px_24px_-12px_rgba(4,30,66,0.08)] transition-[opacity,transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[#C69749] hover:shadow-[0_16px_36px_-14px_rgba(4,30,66,0.14)] sm:p-8 ${
                visible
                  ? "translate-y-0 opacity-100"
                  : "translate-y-6 opacity-0"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                    {card.eyebrow}
                  </span>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749] transition-transform duration-200 group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-semibold text-[#041E42] sm:text-xl">
                  {card.title}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {card.summary}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <Link
                  href={card.href}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#041E42] transition-colors group-hover:text-[#9A6F26]"
                >
                  <span>{card.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4 text-[#B28336] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}