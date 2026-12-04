"use client";

import { Building2, CheckCircle2, ShieldCheck, Zap } from "lucide-react";

const PILLARS = [
  {
    label: "Verified Hiring Orgs",
    detail: "Direct employers & vetted agencies",
    icon: ShieldCheck,
  },
  {
    label: "Transparent Mandates",
    detail: "Clear agency & confidentiality tags",
    icon: Building2,
  },
  {
    label: "Fast 1-Click Apply",
    detail: "Track every application stage",
    icon: Zap,
  },
];

export function WhyUsMotionPanel() {
  return (
    <aside
      aria-label="Why Works24"
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#041E42]/15 bg-gradient-to-br from-[#041E42] via-[#072957] to-[#041E42] p-4 text-left text-white shadow-[0_14px_34px_-12px_rgba(4,30,66,0.35)] sm:p-5"
    >
      {/* Subtle Animated Ambient Orb & Orbit Graphic */}
      <div suppressHydrationWarning aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-[#C69749]/20 blur-2xl motion-safe:animate-pulse" />
        <svg
          viewBox="0 0 180 180"
          className="absolute -right-8 -bottom-8 h-36 w-36 opacity-25 motion-safe:animate-[spin_28s_linear_infinite]"
        >
          <circle
            cx="90"
            cy="90"
            r="72"
            fill="none"
            stroke="#C69749"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <circle cx="90" cy="18" r="4.5" fill="#C69749" />
          <circle cx="162" cy="90" r="3.5" fill="#FFFFFF" />
        </svg>
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-[#C69749] uppercase ring-1 ring-white/15">
            <CheckCircle2 className="h-3 w-3" />
            <span>Why Us?</span>
          </span>
          
        </div>

        <h2 className="mt-3 text-sm font-extrabold tracking-tight text-white sm:text-base">
          Built for clarity &amp; real hiring speed
        </h2>

        <div className="mt-3 space-y-2">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.label}
                style={{ animationDelay: `${idx * 120}ms` }}
                className="flex items-start gap-2.5 rounded-2xl bg-white/8 px-3 py-2 ring-1 ring-white/10 transition-transform duration-300 hover:translate-x-0.5 motion-safe:animate-[fadeIn_400ms_ease-out_both]"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#C69749]/20 text-[#C69749]">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-white">
                    {pillar.label}
                  </p>
                  <p className="truncate text-[11px] text-slate-300">
                    {pillar.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative z-10 mt-3.5 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-slate-300">
        <span className="font-semibold">Real roles</span>
        <span className="font-extrabold text-[#C69749]">Works24</span>
      </div>
    </aside>
  );
}