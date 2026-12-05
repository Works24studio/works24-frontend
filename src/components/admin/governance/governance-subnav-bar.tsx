"use client";

import {
  BarChart3,
  Briefcase,
  Building2,
  SearchCheck,
  ShieldCheck,
} from "lucide-react";
import type { GovernanceSubScreenKey } from "@/types/admin-governance";

export interface GovernanceSubScreenTab {
  key: GovernanceSubScreenKey;
  label: string;
  shortLabel: string;
  badge?: number;
}

interface GovernanceSubnavBarProps {
  tabs: GovernanceSubScreenTab[];
  activeTab: GovernanceSubScreenKey;
  onSelect: (tab: GovernanceSubScreenKey) => void;
}

function renderTabIcon(key: GovernanceSubScreenKey, active: boolean) {
  const cls = `h-4 w-4 shrink-0 transition-colors duration-200 ${
    active ? "text-[#C69749]" : "text-slate-500"
  }`;
  switch (key) {
    case "organizations":
      return <Building2 className={cls} />;
    case "company-jobs":
      return <Briefcase className={cls} />;
    case "job-moderation":
      return <ShieldCheck className={cls} />;
    case "resdex":
      return <SearchCheck className={cls} />;
    case "analytics":
      return <BarChart3 className={cls} />;
  }
}

export function GovernanceSubnavBar({
  tabs,
  activeTab,
  onSelect,
}: GovernanceSubnavBarProps) {
  return (
    <div className="sticky top-18 z-20 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs">
      <div
        role="tablist"
        aria-label="Employer and Job Governance Screens"
        className="flex snap-x snap-mandatory gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(tab.key)}
              className={`flex shrink-0 snap-start cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-sm ${
                isActive
                  ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                  : "text-slate-700 hover:bg-[#F6F7F9] hover:text-[#041E42]"
              }`}
            >
              {renderTabIcon(tab.key, isActive)}
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>

              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums transition-colors ${
                    isActive
                      ? "bg-[#C69749] text-[#041E42]"
                      : "bg-slate-100 text-[#041E42]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}