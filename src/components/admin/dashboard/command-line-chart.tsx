"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";

export interface LineSeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
}

interface CommandLineChartProps {
  title: string;
  subtitle: string;
  points: LineSeriesPoint[];
  primaryLabel?: string;
  secondaryLabel?: string;
  isLoading?: boolean;
  rightSlot?: React.ReactNode;
}

export function CommandLineChart({
  title,
  subtitle,
  points,
  primaryLabel = "Audit Events",
  secondaryLabel = "Governance / Ticket Signals",
  isLoading,
  rightSlot,
}: CommandLineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 560;
  const height = 190;
  const padX = 28;
  const padY = 22;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const allVals = points.flatMap((p) => [p.primary, p.secondary ?? 0]);
  const maxY = Math.max(5, ...allVals);

  const getCoords = (idx: number, val: number) => {
    const x =
      points.length <= 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * plotW;
    const y = padY + plotH - (Math.max(0, val) / maxY) * plotH;
    return { x, y };
  };

  const primaryCoords = points.map((p, i) => getCoords(i, p.primary));
  const secondaryCoords = points.map((p, i) =>
    getCoords(i, p.secondary ?? 0)
  );

  const primaryPath = primaryCoords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    primaryCoords.length > 0
      ? `${primaryPath} L ${primaryCoords[primaryCoords.length - 1].x.toFixed(1)} ${(
          padY + plotH
        ).toFixed(1)} L ${primaryCoords[0].x.toFixed(1)} ${(padY + plotH).toFixed(
          1
        )} Z`
      : "";

  const secondaryPath = secondaryCoords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const activePoint =
    hoverIdx !== null && points[hoverIdx]
      ? points[hoverIdx]
      : points[points.length - 1];

  return (
    <div className="rounded-3xl border border-white/85 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 shrink-0 text-[#C69749]" />
            <h3 className="truncate text-sm font-extrabold text-[#041E42] sm:text-base">
              {title}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rightSlot}
        </div>
      </div>

      {/* Live Readout Strip */}
      {!isLoading && activePoint && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F6F7F9] px-3.5 py-2 text-xs">
          <span className="font-extrabold text-[#041E42]">
            Bucket: {activePoint.label}
          </span>
          <div className="flex flex-wrap items-center gap-3 font-bold">
            <span className="inline-flex items-center gap-1.5 text-[#041E42]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#041E42]" />
              {primaryLabel}: <strong>{activePoint.primary}</strong>
            </span>
            {typeof activePoint.secondary === "number" && (
              <span className="inline-flex items-center gap-1.5 text-[#9A6F26]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C69749]" />
                {secondaryLabel}: <strong>{activePoint.secondary}</strong>
              </span>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="mt-4 h-48 w-full animate-pulse rounded-2xl bg-slate-100" />
      ) : points.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-[#F6F7F9] p-8 text-center text-xs font-bold text-slate-500">
          No trend time-series points available.
        </div>
      ) : (
        <div className="mt-4">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-44 w-full overflow-visible sm:h-52"
            role="img"
            aria-label={title}
          >
            <defs>
              <linearGradient id="works24NavyArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#041E42" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#041E42" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padY + plotH * (1 - ratio);
              return (
                <line
                  key={ratio}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={ratio === 0 ? undefined : "3 3"}
                  strokeWidth="1"
                />
              );
            })}

            {/* Area Fill + Primary Line */}
            {areaPath && <path d={areaPath} fill="url(#works24NavyArea)" />}
            {primaryPath && (
              <path
                d={primaryPath}
                fill="none"
                stroke="#041E42"
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Secondary Gold Line */}
            {secondaryPath && (
              <path
                d={secondaryPath}
                fill="none"
                stroke="#C69749"
                strokeWidth="2.25"
                strokeDasharray="5 3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data Points & Hover Targets */}
            {primaryCoords.map((pt, idx) => {
              const isSelected =
                hoverIdx === idx ||
                (hoverIdx === null && idx === primaryCoords.length - 1);
              return (
                <g
                  key={points[idx].label}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setHoverIdx(idx)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 5.5 : 3.5}
                    fill={isSelected ? "#C69749" : "#041E42"}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={height - 4}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-bold"
                  >
                    {points[idx].label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}