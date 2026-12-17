"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, CheckCircle2 } from "lucide-react";

const CORE_POINTS = [
  "Relevant roles instead of endless, mismatched listings",
  "Clearer view of what each applicant brings to the role",
  "One connected space for candidates, employers, and agencies",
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
      className="relative z-10 mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
    >
      <div
        className={`overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_12px_32px_-16px_rgba(4,30,66,0.12)] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
        }`}
      >
        {/* Main 2-Column Aligned Content */}
        <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
          {/* Left: Story & Copy */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
              Our Story
            </p>
            <h2
              id="why-works24-heading"
              className="mt-2 text-2xl font-semibold tracking-tight text-[#041E42] sm:text-3xl lg:text-[2.15rem] lg:leading-tight"
            >
              Why We Built Works24
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Job seekers can spend hours sorting through listings that
              don&apos;t fit, and recruiters face a similar challenge when
              reviewing applications. We built Works24 to make it easier for
              candidates to find relevant opportunities and for hiring teams to
              see what each applicant brings to the role.
            </p>
          </div>

          {/* Right: Structured Takeaway Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#C69749]/40 bg-[#FBF7F0]/70 p-5 sm:p-6">
              <p className="text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
                Built For Clarity
              </p>
              <ul className="mt-3.5 space-y-3">
                {CORE_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm leading-snug font-medium text-[#041E42]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B28336]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Operating Entity Bar */}
        <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 bg-slate-50/75 px-6 py-4 sm:flex-row sm:items-center sm:px-8 lg:px-10">
          <div className="flex items-start gap-2.5 text-xs text-slate-600 sm:items-center sm:text-sm">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B28336] sm:mt-0" />
            <span>
              Works24 is operated by{" "}
              <a
                href="https://www.vamcapital.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#041E42] underline-offset-4 hover:text-[#9A6F26] hover:underline"
              >
                VAM Capital Advisors Private Limited
              </a>
              , a recruitment and staffing company.
            </span>
          </div>

          <Link
            href="/jobs"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9A6F26] transition-colors hover:text-[#041E42] sm:text-sm"
          >
            <span>Browse Jobs</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}