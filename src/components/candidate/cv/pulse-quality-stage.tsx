"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Lock,
  RefreshCw,
} from "lucide-react";
import type {
  CvQualityScoreResponse,
  PulseCheckStatus,
} from "@/types/cv-tools";

const CHECK_BADGE: Record<PulseCheckStatus, string> = {
  PASS: "border-emerald-200 bg-emerald-50 text-emerald-800",
  WARNING: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  CRITICAL: "border-red-200 bg-red-50 text-red-700",
};

function PulseQualitySkeleton() {
  return (
    <section className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6">
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-24 w-24 shrink-0 animate-pulse rounded-full bg-slate-200" />
          <div className="space-y-2">
            <div className="h-4 w-28 animate-pulse rounded-full bg-[#FBF7F0]" />
            <div className="h-6 w-56 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-72 animate-pulse rounded-md bg-slate-100" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-36 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-10 w-24 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-[#F6F7F9]"
          />
        ))}
      </div>
    </section>
  );
}

interface PulseQualityStageProps {
  unlocked: boolean;
  quality?: CvQualityScoreResponse;
  isLoading: boolean;
  isDownloadingPdf: boolean;
  onForceReparse: () => void;
  onDownloadPdf: () => void;
}

export function PulseQualityStage({
  unlocked,
  quality,
  isLoading,
  isDownloadingPdf,
  onForceReparse,
  onDownloadPdf,
}: PulseQualityStageProps) {
  const [expandedPillar, setExpandedPillar] = useState<string | null>(
    "content_impact"
  );
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopyBullet = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  if (isLoading && !quality) {
    return <PulseQualitySkeleton />;
  }

  if (!unlocked) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-5 opacity-80 transition-all duration-300 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-400">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400">
              Step 2 · Unlocks after your resume is reviewed
            </p>
            <h2 className="text-base font-semibold text-slate-600">
              Resume Score, Clarity Tips &amp; Stronger Bullet Lines
            </h2>
          </div>
        </div>
      </section>
    );
  }

  const score100 = quality?.overall_score_100 ?? 0;
  const score10 = quality?.quality_score ?? 0;
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference -
    (Math.min(100, Math.max(0, score100)) / 100) * ringCircumference;

  return (
    <section
      style={{ perspective: "1200px" }}
      className="animate-auth-enter space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_0_0_rgba(4,30,66,0.07)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]/80 hover:shadow-[0_16px_32px_-12px_rgba(4,30,66,0.15)] sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="7"
              />
              <circle
                cx="48"
                cy="48"
                r={ringRadius}
                fill="none"
                stroke="#C69749"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-xl font-semibold leading-none text-[#041E42]">
                {score100}
              </p>
              <p className="mt-1 text-xs font-medium text-[#9A6F26]">
                {score10}/10
              </p>
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#041E42] text-xs font-semibold text-[#C69749]">
                2
              </span>
              <span className="text-xs font-medium tracking-wider text-[#9A6F26] uppercase">
                Step 2 · Resume Score &amp; Feedback
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-[#041E42] sm:text-xl">
              {quality?.tailored_for_job_title
                ? `Resume Fit & Score for ${quality.tailored_for_job_title}`
                : "How Recruiters & Screening Tools Read Your Resume"}
            </h2>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              {quality?.headline_feedback}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-0.5 font-medium text-[#041E42]">
                Readability: {quality?.ats_parse_rate ?? 0}% clear
              </span>
              {quality?.peer_benchmark && (
                <span className="rounded-lg border border-[#C69749]/60 bg-[#FBF7F0] px-2.5 py-0.5 font-medium text-[#9A6F26]">
                  {quality.peer_benchmark}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Formatted PDF Download + Re-Check Actions */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-center">
          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={onDownloadPdf}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:text-sm"
          >
            <Download className="h-4 w-4 text-[#C69749]" />
            <span>
              {isDownloadingPdf ? "Preparing PDF..." : "Download PDF Report"}
            </span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={onForceReparse}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium text-[#9A6F26] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0 sm:text-sm"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            <span>Scan Again</span>
          </button>
        </div>
      </div>

      {/* Category Breakdown Grid */}
      {quality?.pillars && quality.pillars.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {quality.pillars.map((pillar, idx) => {
            const isOpen = expandedPillar === pillar.pillar_id;
            return (
              <div
                key={pillar.pillar_id}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="animate-auth-enter rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-white hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedPillar(isOpen ? null : pillar.pillar_id)
                  }
                  className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
                      {pillar.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {pillar.score} of {pillar.max_score} points ·{" "}
                      {pillar.checks.length} items checked
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-lg border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-xs font-semibold text-[#9A6F26]">
                      {pillar.percentage}%
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </button>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    style={{ width: `${pillar.percentage}%` }}
                    className="h-full rounded-full bg-[#041E42] transition-all duration-500"
                  />
                </div>

                {isOpen && (
                  <div className="animate-auth-enter mt-3.5 space-y-2 border-t border-slate-200/80 pt-3">
                    {pillar.checks.map((chk) => (
                      <div
                        key={chk.check_id}
                        className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs sm:text-[13px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#041E42]">
                            {chk.label}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                              CHECK_BADGE[chk.status]
                            }`}
                          >
                            {chk.score}/{chk.max_score}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{chk.finding}</p>
                        {chk.recommendation && chk.status !== "PASS" && (
                          <p className="mt-1 font-medium text-[#9A6F26]">
                            Suggestion: {chk.recommendation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Stronger Bullet Line Suggestions */}
      {quality?.bullet_rewrites && quality.bullet_rewrites.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 sm:p-5">
          <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
            Stronger Ways to Write Your Experience Bullets
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Copy any improved line below and paste it into your resume or profile.
          </p>

          <div className="mt-3.5 space-y-3">
            {quality.bullet_rewrites.map((rw, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white p-4 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] hover:shadow-xs sm:text-sm"
              >
                <p className="text-slate-500 line-through">
                  {rw.original_bullet}
                </p>
                <div className="mt-2 flex items-start justify-between gap-3">
                  <p className="font-medium text-[#041E42]">
                    {rw.improved_bullet}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyBullet(rw.improved_bullet, idx)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#C69749] bg-white px-2.5 py-1 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
                  >
                    {copiedIdx === idx ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{rw.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}