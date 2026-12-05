"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";

export interface BarDatumItem {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

interface CommandBarChartProps {
  title: string;
  subtitle: string;
  data: BarDatumItem[];
  primaryLabel?: string;
  secondaryLabel?: string;
  isLoading?: boolean;
  rightSlot?: React.ReactNode;
}

export function CommandBarChart({
  title,
  subtitle,
  data,
  primaryLabel = "Primary",
  secondaryLabel = "Resolved",
  isLoading,
  rightSlot,
}: CommandBarChartProps) {
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.value, d.secondaryValue ?? 0])
  );

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
      <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 shrink-0 text-[#B28336]" />
            <h3 className="truncate text-sm font-semibold text-[#041E42] sm:text-base">
              {title}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>

      {isLoading ? (
        <div className="mt-5 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-9 animate-pulse rounded-xl bg-[#F6F7F9]"
            />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="my-8 rounded-2xl bg-[#F6F7F9] p-6 text-center text-xs font-medium text-slate-500">
          No bar metrics available yet.
        </div>
      ) : (
        <div className="mt-5 space-y-3.5">
          {data.map((item) => {
            const widthPct = Math.min(
              100,
              Math.round((item.value / maxVal) * 100)
            );
            const secPct =
              typeof item.secondaryValue === "number"
                ? Math.min(100, Math.round((item.secondaryValue / maxVal) * 100))
                : 0;
            const active = hoveredLabel === item.label;

            return (
              <div
                key={item.label}
                onMouseEnter={() => setHoveredLabel(item.label)}
                onMouseLeave={() => setHoveredLabel(null)}
                className="space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`truncate font-semibold transition-colors ${
                      active ? "text-[#9A6F26]" : "text-[#041E42]"
                    }`}
                  >
                    {item.label}
                  </span>
                  <span className="shrink-0 font-medium text-slate-600 tabular-nums">
                    {primaryLabel}:{" "}
                    <strong className="text-[#041E42]">{item.value}</strong>
                    {typeof item.secondaryValue === "number" && (
                      <>
                        {" "}
                        · {secondaryLabel}:{" "}
                        <strong className="text-emerald-700">
                          {item.secondaryValue}
                        </strong>
                      </>
                    )}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: item.color || "#041E42",
                      }}
                    />
                  </div>
                  {typeof item.secondaryValue === "number" && (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100/80">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ width: `${secPct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}