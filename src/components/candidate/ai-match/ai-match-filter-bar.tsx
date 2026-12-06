"use client";

import { LayoutGrid, Search, Table2, X } from "lucide-react";

export type FitTierFilter = "ALL" | "TOP_80" | "STRONG_60" | "STRETCH";
export type WorkplaceFilter = "ALL" | "REMOTE" | "HYBRID" | "ONSITE";
export type MatchSortKey = "match_score" | "newest";
export type MatchViewMode = "cards" | "table";

interface AiMatchFilterBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  fitTier: FitTierFilter;
  onFitTierChange: (tier: FitTierFilter) => void;
  workplaceFilter: WorkplaceFilter;
  onWorkplaceFilterChange: (mode: WorkplaceFilter) => void;
  hideApplied: boolean;
  onHideAppliedChange: (hide: boolean) => void;
  sortBy: MatchSortKey;
  onSortByChange: (sort: MatchSortKey) => void;
  viewMode: MatchViewMode;
  onViewModeChange: (mode: MatchViewMode) => void;
  tierCounts: Record<FitTierFilter, number>;
}

const FIT_TIERS: Array<{ key: FitTierFilter; label: string }> = [
  { key: "ALL", label: "All Matches" },
  { key: "TOP_80", label: "Top Fit (80%+)" },
  { key: "STRONG_60", label: "Strong Fit (60–79%)" },
  { key: "STRETCH", label: "Stretch (<60%)" },
];

export function AiMatchFilterBar({
  searchQuery,
  onSearchChange,
  fitTier,
  onFitTierChange,
  workplaceFilter,
  onWorkplaceFilterChange,
  hideApplied,
  onHideAppliedChange,
  sortBy,
  onSortByChange,
  viewMode,
  onViewModeChange,
  tierCounts,
}: AiMatchFilterBarProps) {
  return (
    <section className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
      {/* Row 1: Search, Work Mode, Hide Applied, Sort & View Switcher */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-1 lg:items-center">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter matched role, city, or skill..."
              className="h-10 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pr-9 pl-10 text-xs text-[#041E42] placeholder:text-slate-400 transition-colors focus:border-[#C69749] focus:bg-white focus:outline-none sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:text-[#041E42]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Workplace Mode */}
          <select
            aria-label="Filter by workplace type"
            value={workplaceFilter}
            onChange={(e) =>
              onWorkplaceFilterChange(e.target.value as WorkplaceFilter)
            }
            className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#C69749] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="ALL">All Work Modes</option>
            <option value="REMOTE">Remote Only</option>
            <option value="HYBRID">Hybrid</option>
            <option value="ONSITE">On-site</option>
          </select>

          {/* Hide Already Applied Toggle */}
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3.5 text-xs font-medium text-[#041E42] transition-colors hover:border-[#C69749]">
            <input
              type="checkbox"
              checked={hideApplied}
              onChange={(e) => onHideAppliedChange(e.target.checked)}
              className="h-4 w-4 accent-[#041E42]"
            />
            <span className="whitespace-nowrap">Hide already applied</span>
          </label>
        </div>

        {/* Right Controls: Sort + Cards/Tabular Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end xl:shrink-0">
          <select
            aria-label="Sort matched jobs"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as MatchSortKey)}
            className="h-10 rounded-xl border border-slate-300 bg-[#F6F7F9] px-3 text-xs font-medium text-[#041E42] transition-colors focus:border-[#C69749] focus:bg-white focus:outline-none sm:text-sm"
          >
            <option value="match_score">Highest Match %</option>
            <option value="newest">Most Recent</option>
          </select>

          <div className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-[#F6F7F9] p-1">
            <button
              type="button"
              onClick={() => onViewModeChange("cards")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all duration-150 ${
                viewMode === "cards"
                  ? "bg-[#041E42] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#041E42]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#C69749]" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-all duration-150 ${
                viewMode === "table"
                  ? "bg-[#041E42] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#041E42]"
              }`}
            >
              <Table2 className="h-3.5 w-3.5 text-[#C69749]" />
              <span>Tabular</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Fit Tier Filter Pills */}
      <div className="flex gap-2 overflow-x-auto border-t border-slate-100 pt-3 pb-0.5">
        {FIT_TIERS.map((tier) => {
          const active = fitTier === tier.key;
          const count = tierCounts[tier.key] ?? 0;
          return (
            <button
              key={tier.key}
              type="button"
              onClick={() => onFitTierChange(tier.key)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                active
                  ? "bg-[#041E42] text-white shadow-2xs"
                  : "border border-slate-200 bg-[#F6F7F9] text-slate-700 hover:border-[#C69749]"
              }`}
            >
              <span>{tier.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active
                    ? "bg-white/15 text-[#C69749]"
                    : "bg-white text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}