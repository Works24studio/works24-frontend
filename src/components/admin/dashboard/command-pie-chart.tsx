"use client";

import { useState } from "react";
import { PieChart as PieChartIcon } from "lucide-react";

export interface PieSliceItem {
  label: string;
  value: number;
  color: string;
}

interface CommandPieChartProps {
  title: string;
  subtitle: string;
  slices: PieSliceItem[];
  centerLabel: string;
  isLoading?: boolean;
  rightSlot?: React.ReactNode;
}

export function CommandPieChart({
  title,
  subtitle,
  slices,
  centerLabel,
  isLoading,
  rightSlot,
}: CommandPieChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const total = slices.reduce((acc, s) => acc + Math.max(0, s.value), 0);
  const activeSlice =
    selectedIdx !== null && slices[selectedIdx] ? slices[selectedIdx] : null;
  const activePercent =
    activeSlice && total > 0
      ? Math.round((Math.max(0, activeSlice.value) / total) * 100)
      : null;

  const radius = 58;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  const toggleSlice = (idx: number) => {
    setSelectedIdx((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-shadow duration-200 hover:shadow-sm sm:p-5">
      <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <PieChartIcon className="h-3.5 w-3.5" />
            </span>
            <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
              {title}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>

        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>

      {isLoading ? (
        <div className="my-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <div className="h-40 w-40 shrink-0 animate-pulse rounded-full bg-[#F6F7F9]" />
          <div className="w-full flex-1 space-y-2.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-7 animate-pulse rounded-xl bg-[#F6F7F9]"
              />
            ))}
          </div>
        </div>
      ) : total === 0 ? (
        <div className="my-8 rounded-2xl border border-dashed border-slate-200 bg-[#F6F7F9] p-6 text-center text-xs font-medium text-slate-500">
          No distribution records available for this view.
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
          {/* Interactive Donut SVG */}
          <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 160 160"
              className="h-full w-full -rotate-90 overflow-visible"
              role="img"
              aria-label={title}
            >
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />

              {slices.map((slice, idx) => {
                const safeVal = Math.max(0, slice.value);
                const pct = total > 0 ? (safeVal / total) * 100 : 0;
                const dashLen = (pct / 100) * circumference;
                const dashOffset = -(cumulativePercent / 100) * circumference;
                cumulativePercent += pct;

                const isSelected = selectedIdx === idx;
                const isDimmed = selectedIdx !== null && !isSelected;

                return (
                  <circle
                    key={slice.label}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                    strokeDasharray={`${dashLen} ${Math.max(
                      0,
                      circumference - dashLen
                    )}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                    opacity={isDimmed ? 0.4 : 1}
                    tabIndex={0}
                    role="button"
                    aria-label={`${slice.label}: ${safeVal} (${Math.round(
                      pct
                    )}%)`}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onMouseLeave={() => setSelectedIdx(null)}
                    onClick={() => toggleSlice(idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleSlice(idx);
                      }
                    }}
                    className="cursor-pointer outline-none transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                );
              })}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
              <span className="text-xl font-semibold text-[#041E42] tabular-nums">
                {activeSlice ? activeSlice.value : total}
              </span>
              <span className="max-w-24 truncate text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                {activeSlice ? activeSlice.label : centerLabel}
              </span>
              {activePercent !== null && (
                <span className="mt-0.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-2 py-0.5 text-[10px] font-semibold text-[#9A6F26] tabular-nums">
                  {activePercent}%
                </span>
              )}
            </div>
          </div>

          {/* Synchronized Legend */}
          <div className="w-full min-w-0 flex-1 space-y-1.5">
            {slices.map((slice, idx) => {
              const safeVal = Math.max(0, slice.value);
              const pct = total > 0 ? Math.round((safeVal / total) * 100) : 0;
              const isSelected = selectedIdx === idx;

              return (
                <button
                  key={slice.label}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onMouseLeave={() => setSelectedIdx(null)}
                  onClick={() => toggleSlice(idx)}
                  className={`flex min-h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs transition-all duration-150 ${
                    isSelected
                      ? "bg-[#041E42] text-white shadow-2xs"
                      : "bg-[#F6F7F9] text-[#041E42] hover:bg-slate-100"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate font-medium">{slice.label}</span>
                  </span>
                  <span
                    className={`shrink-0 font-semibold tabular-nums ${
                      isSelected ? "text-[#C69749]" : "text-slate-700"
                    }`}
                  >
                    {safeVal}{" "}
                    <span
                      className={`text-[10px] ${
                        isSelected ? "text-slate-300" : "text-slate-400"
                      }`}
                    >
                      ({pct}%)
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}