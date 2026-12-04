"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface CvProcessingBannerProps {
  isActive: boolean;
  mode: "UPLOAD" | "REANALYZE" | "SYNC";
}

const STEPS_BY_MODE: Record<CvProcessingBannerProps["mode"], string[]> = {
  UPLOAD: [
    "Uploading resume securely to private vault...",
    "Extracting roles, education, skills & dates...",
    "Scoring CV Quality (0–10) & running 100-Point Profile Sync...",
  ],
  REANALYZE: [
    "Fetching your active resume...",
    "Evaluating structure, impact metrics & date consistency...",
    "Refreshing 100-Point Profile Match diff...",
  ],
  SYNC: [
    "Applying selected updates to your Works24 profile...",
    "Recalculating merged work tenure & profile completeness...",
  ],
};

export function CvProcessingBanner({ isActive, mode }: CvProcessingBannerProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = STEPS_BY_MODE[mode];

  useEffect(() => {
    if (!isActive) {
      setStepIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 1500);
    return () => clearInterval(interval);
  }, [isActive, steps.length]);

  if (!isActive) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-2xl border border-[#E8D5B5] bg-[#041E42] p-5 text-white shadow-xl transition-all duration-300"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C69749] text-[#041E42]">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C69749]">
            
            <span>Works24 CV Engine Running</span>
          </p>
          <p className="mt-0.5 text-sm font-bold text-white">
            {steps[stepIndex]}
          </p>
        </div>
      </div>

      {/* Step Progress Track */}
      <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5">
        {steps.map((label, idx) => {
          const done = idx < stepIndex;
          const current = idx === stepIndex;
          return (
            <div
              key={label}
              className={`flex items-center gap-2.5 text-xs transition-opacity duration-200 ${
                done
                  ? "text-emerald-300"
                  : current
                    ? "font-bold text-white"
                    : "text-white/40"
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : current ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#C69749]" />
              ) : (
                <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30" />
              )}
              <span>{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}