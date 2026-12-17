"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Lock,
  RefreshCw,
  X,
} from "lucide-react";
import type {
  CvQualityScoreResponse,
  PulseCheckStatus,
  PulsePillarItem,
} from "@/types/cv-tools";

const CHECK_BADGE: Record<PulseCheckStatus, string> = {
  PASS: "border-emerald-200 bg-emerald-50 text-emerald-800",
  WARNING: "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]",
  CRITICAL: "border-red-200 bg-red-50 text-red-700",
};

const CHECK_STATUS_LABEL: Record<PulseCheckStatus, string> = {
  PASS: "Passed",
  WARNING: "Needs Attention",
  CRITICAL: "Critical",
};

function PulseQualitySkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading resume score and breakdown"
      className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_0_0_rgba(4,30,66,0.05)] sm:p-6"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-24 w-24 shrink-0 animate-pulse rounded-full bg-slate-200/80" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 animate-pulse rounded-full bg-slate-200" />
              <div className="h-3.5 w-36 animate-pulse rounded-full bg-[#FBF7F0]" />
            </div>
            <div className="h-6 w-full max-w-xs animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-full max-w-md animate-pulse rounded-md bg-slate-100" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:shrink-0">
          <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200 lg:w-44" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-slate-100 lg:w-28" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="space-y-3 rounded-2xl border border-slate-200/80 bg-[#F6F7F9]/70 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-28 animate-pulse rounded bg-slate-200/70" />
              </div>
              <div className="h-6 w-12 animate-pulse rounded-lg bg-[#FBF7F0]" />
            </div>
            <div className="h-2 w-full animate-pulse rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
    </section>
  );
}

interface PillarDetailModalProps {
  pillars: PulsePillarItem[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

function PillarDetailModal({
  pillars,
  activeIndex,
  onSelectIndex,
  onClose,
}: PillarDetailModalProps) {
  const pillar = pillars[activeIndex];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && activeIndex < pillars.length - 1) {
        onSelectIndex(activeIndex + 1);
      }
      if (e.key === "ArrowLeft" && activeIndex > 0) {
        onSelectIndex(activeIndex - 1);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeIndex, pillars.length, onClose, onSelectIndex]);

  if (!pillar) return null;

  const safePct = Math.min(100, Math.max(0, pillar.percentage ?? 0));
  const passCount = pillar.checks.filter((c) => c.status === "PASS").length;
  const issueCount = pillar.checks.length - passCount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pillar-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#041E42]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-auth-enter flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl shadow-[#041E42]/25 sm:rounded-2xl"
      >
        <div className="border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#E8D5B5] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
                  Category {activeIndex + 1} of {pillars.length}
                </span>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {pillar.score} / {pillar.max_score} points ({safePct}%)
                </span>
              </div>
              <h3
                id="pillar-modal-title"
                className="mt-1.5 text-lg font-semibold text-[#041E42] sm:text-xl"
              >
                {pillar.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close category breakdown"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-600 transition-colors hover:border-[#C69749] hover:bg-[#FBF7F0] hover:text-[#041E42]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/90">
              <div
                style={{ width: `${safePct}%` }}
                className="h-full rounded-full bg-[#041E42] transition-[width] duration-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-800">
                {passCount} Passed
              </span>
              {issueCount > 0 && (
                <span className="rounded-md border border-[#C69749] bg-[#FBF7F0] px-2 py-0.5 font-medium text-[#9A6F26]">
                  {issueCount} {issueCount === 1 ? "Improvement" : "Improvements"}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F6F7F9]/60 p-5 sm:p-6">
          {pillar.checks.map((chk) => (
            <div
              key={chk.check_id}
              className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#041E42]">
                  {chk.label}
                </p>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${
                    CHECK_BADGE[chk.status]
                  }`}
                >
                  {CHECK_STATUS_LABEL[chk.status]} · {chk.score}/{chk.max_score}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                {chk.finding}
              </p>

              {chk.recommendation && chk.status !== "PASS" && (
                <div className="mt-2.5 rounded-xl border border-[#E8D5B5] bg-[#FBF7F0] px-3 py-2 text-xs leading-relaxed font-medium text-[#9A6F26] sm:text-[13px]">
                  Suggestion: {chk.recommendation}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-5 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onSelectIndex(activeIndex - 1)}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 py-1.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>

          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            {pillars.map((p, idx) => (
              <button
                key={p.pillar_id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                aria-label={`Jump to ${p.title}`}
                className={`h-2 cursor-pointer rounded-full transition-all duration-200 ${
                  idx === activeIndex
                    ? "w-6 bg-[#041E42]"
                    : "w-2 bg-slate-300 hover:bg-[#C69749]"
                }`}
              />
            ))}
          </div>

          {activeIndex < pillars.length - 1 ? (
            <button
              type="button"
              onClick={() => onSelectIndex(activeIndex + 1)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
            >
              <span>Next Category</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#041E42] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
            >
              <span>Done Reviewing</span>
            </button>
          )}
        </div>
      </div>
    </div>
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
  const [activePillarIndex, setActivePillarIndex] = useState<number | null>(
    null
  );
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [showExtractedPreview, setShowExtractedPreview] = useState(false);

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

  // Unreadable extraction fallback with extracted-text preview
  if (quality && quality.is_readable === false) {
    return (
      <section className="rounded-2xl border border-amber-300 bg-amber-50/70 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                We couldn&apos;t read enough of your CV to score it
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 sm:text-sm">
                This usually happens with scanned PDFs, image-only resumes, or
                complex layouts. Export your CV as a text-selectable PDF or DOCX
                (or rebuild it in <strong>Design Your CV</strong>) and try again.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onForceReparse}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-3.5 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#FBF7F0]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Scan Again</span>
          </button>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowExtractedPreview((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#041E42] underline-offset-2 hover:underline"
          >
            <FileText className="h-3.5 w-3.5 text-[#9A6F26]" />
            <span>
              {showExtractedPreview
                ? "Hide extracted text preview"
                : "Preview extracted text"}
            </span>
          </button>

          {showExtractedPreview && (
            <pre className="mt-2.5 max-h-56 overflow-y-auto rounded-xl border border-amber-200 bg-white p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-700">
              {quality.raw_text_preview?.trim()
                ? quality.raw_text_preview
                : "(No readable text could be extracted from this file.)"}
            </pre>
          )}
        </div>
      </section>
    );
  }

  if (!unlocked) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-5 opacity-85 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-400">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">
              Step 2 · Unlocks after your resume is reviewed
            </p>
            <h2 className="text-base font-semibold text-slate-600">
              Works24 CV Quality Score (100 Points) &amp; Bullet Suggestions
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
    <>
      <section
        className={`animate-auth-enter space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_0_0_rgba(4,30,66,0.07)] transition-[border-color,box-shadow,opacity] duration-300 hover:border-[#C69749]/80 sm:p-6 ${
          isLoading ? "opacity-80" : "opacity-100"
        }`}
      >
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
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
                  className="transition-[stroke-dashoffset] duration-700"
                />
              </svg>
              <div className="absolute text-center tabular-nums">
                <p className="text-xl font-semibold leading-none text-[#041E42]">
                  {score100}
                </p>
                <p className="mt-1 text-xs font-medium text-[#9A6F26]">
                  {score10}/10
                </p>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#041E42] text-xs font-semibold text-[#C69749]">
                  2
                </span>
                <span className="truncate text-xs font-medium tracking-wider text-[#9A6F26] uppercase">
                  Step 2 · Works24 CV Quality Score
                </span>
              </div>
              <h2 className="mt-1 text-lg font-semibold text-[#041E42] sm:text-xl">
                {quality?.tailored_for_job_title
                  ? `Resume Fit & Score for ${quality.tailored_for_job_title}`
                  : "How Recruiters & Screening Tools Read Your Resume"}
              </h2>
              {quality?.headline_feedback && (
                <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {quality.headline_feedback}
                </p>
              )}
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="rounded-lg border border-slate-200 bg-[#F6F7F9] px-2.5 py-0.5 font-medium text-[#041E42] tabular-nums">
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

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-center">
            <button
              type="button"
              disabled={isDownloadingPdf}
              onClick={onDownloadPdf}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium whitespace-nowrap text-white shadow-[0_3px_0_0_#021126] transition-colors hover:bg-[#0A2E5C] disabled:opacity-60 sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0 text-[#C69749]" />
              <span>
                {isDownloadingPdf ? "Preparing PDF..." : "Download Report (PDF)"}
              </span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={onForceReparse}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-white px-4 py-2 text-xs font-medium whitespace-nowrap text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] hover:text-[#041E42] disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${isLoading ? "animate-spin" : ""}`}
              />
              <span>{isLoading ? "Scanning..." : "Scan Again"}</span>
            </button>
          </div>
        </div>

        {quality?.pillars && quality.pillars.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                Select any of the 5 categories below to inspect checks &amp; tips
              </p>
              <button
                type="button"
                onClick={() => setActivePillarIndex(0)}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#9A6F26] hover:text-[#041E42]"
              >
                <span>Start Review</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {quality.pillars.map((pillar, idx) => {
                const safePct = Math.min(100, Math.max(0, pillar.percentage ?? 0));
                const attentionCount = pillar.checks.filter(
                  (c) => c.status !== "PASS"
                ).length;

                return (
                  <button
                    key={pillar.pillar_id}
                    type="button"
                    onClick={() => setActivePillarIndex(idx)}
                    className="group flex w-full cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#C69749] hover:bg-white hover:shadow-md"
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#041E42] group-hover:text-[#9A6F26] sm:text-base">
                          {pillar.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {pillar.score} of {pillar.max_score} pts ·{" "}
                          {attentionCount === 0
                            ? "Passed"
                            : `${attentionCount} to review`}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-lg border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-xs font-semibold text-[#9A6F26] tabular-nums">
                          {safePct}%
                        </span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 group-hover:border-[#C69749] group-hover:bg-[#041E42] group-hover:text-[#C69749]">
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/90">
                      <div
                        style={{ width: `${safePct}%` }}
                        className="h-full rounded-full bg-[#041E42] transition-[width] duration-500"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {quality?.bullet_rewrites && quality.bullet_rewrites.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-[#F6F7F9]/60 p-4 sm:p-5">
            <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
              Suggested Edits for Your Experience
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Copy a suggestion you can verify and paste it into your CV or profile.
            </p>

            <div className="mt-3.5 space-y-3">
              {quality.bullet_rewrites.map((rw, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-4 text-xs transition-colors hover:border-[#C69749] sm:text-sm"
                >
                  <p className="text-slate-500 line-through">
                    {rw.original_bullet}
                  </p>
                  <div className="mt-2 flex items-start justify-between gap-3">
                    <p className="min-w-0 flex-1 font-medium text-[#041E42]">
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

      {activePillarIndex !== null && quality?.pillars && (
        <PillarDetailModal
          pillars={quality.pillars}
          activeIndex={activePillarIndex}
          onSelectIndex={setActivePillarIndex}
          onClose={() => setActivePillarIndex(null)}
        />
      )}
    </>
  );
}