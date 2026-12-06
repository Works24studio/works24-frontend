"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BrainCircuit,
  Info,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";

interface AiMatchHeaderKpisProps {
  totalMatched: number;
  topFitCount: number;
  averageScore: number;
  fullSkillMatchCount: number;
  isScanning: boolean;
  onRescan: () => void;
}

const SCORE_GRADES = [
  {
    range: "80 – 100 / 100",
    label: "Top Match",
    desc: "Strong alignment across your skills, experience, and location.",
    badgeClass: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
    dotClass: "bg-[#C69749]",
  },
  {
    range: "60 – 79 / 100",
    label: "Strong Match",
    desc: "Great core fit with a few optional skills you can highlight.",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-600",
  },
  {
    range: "Below 60 / 100",
    label: "Growth Match",
    desc: "Worth exploring—check the skill gap guide before applying.",
    badgeClass: "border-slate-300 bg-slate-100 text-[#041E42]",
    dotClass: "bg-[#041E42]",
  },
];

function getScoreBadgeTheme(avg: number) {
  if (avg >= 80) {
    return {
      pill: "border-[#C69749] bg-[#041E42] text-[#C69749]",
      infoBtn: "bg-[#0A2E5C] text-white hover:bg-[#C69749] hover:text-[#041E42]",
      dot: "bg-[#C69749]",
    };
  }
  if (avg >= 60) {
    return {
      pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
      infoBtn:
        "bg-emerald-100/80 text-emerald-900 hover:bg-emerald-600 hover:text-white",
      dot: "bg-emerald-600",
    };
  }
  return {
    pill: "border-[#C69749]/70 bg-[#FBF7F0] text-[#041E42]",
    infoBtn:
      "bg-[#F3E9D6] text-[#9A6F26] hover:bg-[#041E42] hover:text-[#C69749]",
    dot: "bg-[#9A6F26]",
  };
}

export function AiMatchHeaderKpis({
  averageScore,
  isScanning,
  onRescan,
}: AiMatchHeaderKpisProps) {
  const [scoringInfoOpen, setScoringInfoOpen] = useState(false);

  const clampedAvg = Math.min(100, Math.max(0, Math.round(averageScore)));
  const scoreTheme = getScoreBadgeTheme(clampedAvg);

  return (
    <section className="relative rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_4px_0_0_rgba(4,30,66,0.06)] sm:p-6">
      {/* Subtle Animated AI Scan Beam when Recalibrating */}
      {isScanning && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 overflow-hidden rounded-t-2xl bg-[#FBF7F0]"
        >
          <div className="h-full w-1/3 animate-[pulse_1.1s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-[#041E42] via-[#C69749] to-[#041E42]" />
        </div>
      )}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-medium text-[#9A6F26]">
              <BrainCircuit
                className={`h-3.5 w-3.5 ${
                  isScanning ? "animate-spin text-[#041E42]" : "text-[#9A6F26]"
                }`}
              />
              <span>
                {isScanning
                  ? "Scanning..."
                  : "W24 Ai · Live"}
              </span>
            </span>

            {/* Clean Scoring Pill + 'i' Info Popover (Total Out of 100 Only) */}
            <div
              className="relative inline-flex items-center"
              onMouseEnter={() => setScoringInfoOpen(true)}
              onMouseLeave={() => setScoringInfoOpen(false)}
            >
              <button
                type="button"
                onClick={() => setScoringInfoOpen((prev) => !prev)}
                aria-label="View overall match score out of 100"
                aria-expanded={scoringInfoOpen}
                className={`inline-flex cursor-pointer items-center overflow-hidden rounded-full border text-xs font-medium transition-all duration-200 ${scoreTheme.pill}`}
              >
                <span className="inline-flex items-center gap-1.5 py-0.5 pr-2 pl-2.5">
                  <span className={`h-2 w-2 rounded-full ${scoreTheme.dot}`} />
                  <span>Scoring</span>
                  <span className="font-semibold tabular-nums">
                    · {clampedAvg}/100
                  </span>
                </span>
                <span
                  className={`inline-flex items-center px-2 py-1 transition-colors ${scoreTheme.infoBtn}`}
                >
                  <Info className="h-3.5 w-3.5" />
                </span>
              </button>

              {scoringInfoOpen && (
                <div
                  role="tooltip"
                  className="animate-auth-enter absolute top-full left-0 z-40 mt-2 w-72 rounded-2xl border border-[#E8D5B5] bg-white p-4 text-xs shadow-xl shadow-[#041E42]/15 sm:w-80"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="font-semibold text-[#041E42]">
                      Overall Match Score
                    </span>
                    <span className="rounded-full bg-[#041E42] px-2.5 py-0.5 text-xs font-semibold text-[#C69749] tabular-nums">
                      {clampedAvg} / 100
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {SCORE_GRADES.map((g) => (
                      <div
                        key={g.label}
                        className="flex items-start justify-between gap-2.5 rounded-xl border border-slate-100 bg-[#F6F7F9]/70 p-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${g.dotClass}`}
                          />
                          <div>
                            <p className="font-semibold text-[#041E42]">
                              {g.label}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                              {g.desc}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap tabular-nums ${g.badgeClass}`}
                        >
                          {g.range}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            AI Match Jobs
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
            Roles ranked automatically against your verified skills, career tenure, preferred locations, and compensation expectations.
          </p>
        </div>

        {/* Right Action Strip */}
        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
          <button
            type="button"
            disabled={isScanning}
            onClick={onRescan}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-medium text-[#041E42] transition-all duration-150 hover:bg-[#C69749] hover:text-white disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#9A6F26] ${isScanning ? "animate-spin" : ""}`}
            />
            <span>{isScanning ? "Matching..." : "Refresh AI Match"}</span>
          </button>

          <Link
            href="/candidate/profile#preferences"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] sm:text-sm"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#C69749]" />
            <span>Tune Preferences</span>
          </Link>
        </div>
      </div>
    </section>
  );
}