"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";

const LEGACY_POINTS = [
  "Unverified listings and outdated openings that waste applicant time.",
  "Paid profile boosts or hidden fees pushed onto job seekers.",
  "Applications disappearing with zero status visibility after submission.",
  "Vague job descriptions with missing pay bands or work mode details.",
] as const;

const WORKS24_POINTS = [
  "Every company and recruitment agency is checked before jobs go live.",
  "100% free job applications for candidates, always.",
  "Live stage updates from applied and reviewed to shortlist and interview.",
  "Clear salary bands, city or remote tags, and upfront skill fit checks.",
] as const;

export function WhyWorks24Section() {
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
      aria-labelledby="why-works24-heading"
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-2 pb-14 sm:px-6 sm:pt-4 sm:pb-16 lg:px-8"
    >
      {/* Centered Section Header */}
      <div
        className={`mx-auto max-w-2xl text-center transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <p className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
          The Hiring Gap
        </p>
        <h2
          id="why-works24-heading"
          className="mt-2 text-2xl font-semibold tracking-tight text-[#041E42] sm:text-4xl"
        >
          Why We Built Works24
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Job hunting and hiring should not rely on guesswork. Here is how we
          replaced common portal friction with a clearer standard.
        </p>
      </div>

      {/* Equal-Height 2-Column Comparison Grid */}
      <div className="mt-9 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:gap-6">
        {/* Left Column: Traditional Job Portals */}
        <div
          style={{ transitionDelay: "80ms" }}
          className={`flex h-full flex-col justify-between rounded-3xl border border-slate-200/90 bg-white/85 p-6 transition-[opacity,transform,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] hover:border-slate-300 sm:p-8 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <div>
            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Traditional Job Portals
            </span>

            <h3 className="mt-4 text-lg font-semibold text-slate-800 sm:text-xl">
              Noise, Delays &amp; Blind Spots
            </h3>

            <ul className="mt-5 space-y-3.5">
              {LEGACY_POINTS.map((point, idx) => (
                <li
                  key={point}
                  style={{ transitionDelay: `${160 + idx * 65}ms` }}
                  className={`flex items-start gap-3 text-sm leading-relaxed text-slate-600 transition-[opacity,transform] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    visible
                      ? "translate-x-0 opacity-100"
                      : "-translate-x-3 opacity-0"
                  }`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-slate-600">
                    <X className="h-3 w-3" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Column: The Works24 Standard */}
        <div
          style={{ transitionDelay: "140ms" }}
          className={`flex h-full flex-col justify-between rounded-3xl border border-[#C69749] bg-white p-6 shadow-[0_14px_34px_-14px_rgba(4,30,66,0.13)] transition-[opacity,transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] hover:-translate-y-1 hover:shadow-[0_18px_40px_-14px_rgba(4,30,66,0.18)] sm:p-8 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <div>
            <span className="inline-flex rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-3 py-1 text-xs font-semibold text-[#9A6F26]">
              The Works24 Standard
            </span>

            <h3 className="mt-4 text-lg font-semibold text-[#041E42] sm:text-xl">
              Verified Roles &amp; Clear Progress
            </h3>

            <ul className="mt-5 space-y-3.5">
              {WORKS24_POINTS.map((point, idx) => (
                <li
                  key={point}
                  style={{ transitionDelay: `${220 + idx * 65}ms` }}
                  className={`flex items-start gap-3 text-sm leading-relaxed text-[#041E42] transition-[opacity,transform] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    visible
                      ? "translate-x-0 opacity-100"
                      : "translate-x-3 opacity-0"
                  }`}
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#041E42] text-[#C69749]">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}