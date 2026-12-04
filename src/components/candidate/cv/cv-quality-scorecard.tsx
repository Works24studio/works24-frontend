"use client";

import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Sparkles, FileUser } from "lucide-react";
import type { CvQualityScoreResponse } from "@/types/candidate";

interface CvQualityScorecardProps {
  quality?: CvQualityScoreResponse;
  isLoading: boolean;
  isRechecking?: boolean;
  onRecheck: () => void;
}

export function CvQualityScorecard({
  quality,
  isLoading,
  isRechecking = false,
  onRecheck,
}: CvQualityScorecardProps) {
  if (isLoading) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#041E42]">
              Calculating CV Quality Score (0–10)...
            </p>
            <p className="text-xs text-slate-500">
              Checking completeness, clarity, quantified achievements &amp; dates
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      </section>
    );
  }

  if (!quality) return null;

  const pillars = quality.breakdown
    ? [
        {
          label: "Completeness",
          score: quality.breakdown.completeness.score,
          max: quality.breakdown.completeness.max,
        },
        {
          label: "Clarity & Structure",
          score: quality.breakdown.clarity_and_structure.score,
          max: quality.breakdown.clarity_and_structure.max,
        },
        {
          label: "Measurable Achievements",
          score: quality.breakdown.examples_and_achievements.score,
          max: quality.breakdown.examples_and_achievements.max,
        },
        {
          label: "Consistent Dates & Details",
          score: quality.breakdown.consistent_dates_and_details.score,
          max: quality.breakdown.consistent_dates_and_details.max,
        },
      ]
    : [];

  return (
    <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs transition-all duration-300 sm:p-6">
      <div className="flex flex-col gap-3.5 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
            <FileUser className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
              CV Quality Score
            </h2>
            <p className="text-xs text-slate-500">
              Evaluated across structure, measurable impact, and date consistency
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2.5 sm:justify-end">
          <div className="rounded-xl bg-[#041E42] px-4 py-2 text-center text-white">
            <span className="text-base font-extrabold text-[#C69749] sm:text-lg">
              {quality.is_readable
                ? quality.display_score ?? `${quality.quality_score}/10`
                : "0/10"}
            </span>
          </div>

          <button
            type="button"
            disabled={isRechecking}
            onClick={onRecheck}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#C69749] px-4 py-2.5 text-xs font-extrabold text-[#041E42] shadow-2xs transition hover:bg-[#B28336] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRechecking ? "animate-spin" : ""}`} />
            <span>{isRechecking ? "Analyzing..." : "Re-Analyze"}</span>
          </button>
        </div>
      </div>

      {/* Headline Feedback Banner */}
      <div
        className={`mt-4 rounded-xl px-4 py-3 text-xs font-bold sm:text-sm ${
          quality.is_readable
            ? "border border-[#E8D5B5] bg-[#FBF7F0] text-[#041E42]"
            : "border border-red-200 bg-red-50 text-red-700"
        }`}
      >
        {quality.headline_feedback}
      </div>

      {/* 4 Dimension Bars */}
      {pillars.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
          {pillars.map((p) => {
            const pct = Math.min(100, Math.round((p.score / p.max) * 100));
            return (
              <div
                key={p.label}
                className="rounded-xl border border-slate-200/80 bg-[#F6F7F9]/80 p-3.5"
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-[#041E42]">
                  <span>{p.label}</span>
                  <span>
                    {p.score} / {p.max}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#041E42] transition-all duration-500 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Actionable Tips & Strengths */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {quality.improvement_tips.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>Actionable Improvements</span>
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs font-medium text-amber-950">
              {quality.improvement_tips.map((tip, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {tip}
                </li>
              ))}
            </ul>
          </div>
        )}

        {quality.strengths.length > 0 && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>What Works Well</span>
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs font-medium text-emerald-950">
              {quality.strengths.map((st, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {st}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}