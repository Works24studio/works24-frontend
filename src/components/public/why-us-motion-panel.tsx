"use client";

import { Building2, CheckCircle2, ShieldCheck } from "lucide-react";

const PILLARS = [
  {
    eyebrow: "VERIFIED EMPLOYERS",
    title: "Direct & Vetted Hiring",
    detail: "Every company and agency is checked before roles go live.",
    icon: ShieldCheck,
  },
  {
    eyebrow: "CLEAR MANDATES",
    title: "Honest Role & Pay Details",
    detail: "See work mode, location, and hiring type upfront.",
    icon: Building2,
  },
  {
    eyebrow: "FAST APPLICATIONS",
    title: "Track Every Stage",
    detail: "Follow applications from submission to interview.",
    icon: CheckCircle2,
  },
];

export function WhyUsMotionPanel() {
  return (
    <section
      aria-label="Why Works24"
      className="grid w-full grid-cols-1 gap-3.5 md:grid-cols-3"
    >
      {PILLARS.map((pillar, idx) => {
        const Icon = pillar.icon;
        return (
          <div
            key={pillar.title}
            style={{ animationDelay: `${idx * 90}ms` }}
            className="animate-[fadeSlideUp_260ms_cubic-bezier(0.22,1,0.36,1)_both] rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-2xs transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                {pillar.eyebrow}
              </span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F6F7F9] text-[#041E42]">
                <Icon className="h-4 w-4 text-[#B28336]" />
              </span>
            </div>

            <h3 className="mt-2 text-sm font-semibold text-[#041E42] sm:text-base">
              {pillar.title}
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {pillar.detail}
            </p>
          </div>
        );
      })}
    </section>
  );
}