"use client";

import {
  BarChart3,
  Briefcase,
  Building2,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { GovernanceSubScreenKey } from "@/types/admin-governance";

export interface GovernanceSubScreenTab {
  key: GovernanceSubScreenKey;
  label: string;
  shortLabel: string;
  badge?: number;
}

interface GlassSubnavBarProps {
  tabs: GovernanceSubScreenTab[];
  activeTab: GovernanceSubScreenKey;
  onSelect: (tab: GovernanceSubScreenKey) => void;
}

function renderTabIcon(key: GovernanceSubScreenKey, active: boolean) {
  const cls = `h-4 w-4 shrink-0 transition-transform duration-250 ${
    active ? "scale-105 text-[#C69749]" : "text-slate-500"
  }`;
  switch (key) {
    case "organizations":
      return <Building2 className={cls} />;
    case "company-jobs":
      return <Briefcase className={cls} />;
    case "job-moderation":
      return <ShieldCheck className={cls} />;
    case "resdex":
      return <Users className={cls} />;
    case "analytics":
      return <BarChart3 className={cls} />;
  }
}

export function GlassSubnavBar({
  tabs,
  activeTab,
  onSelect,
}: GlassSubnavBarProps) {
  return (
    <div className="sticky top-18 z-20 rounded-2xl border border-white/80 bg-white/80 p-1.5 shadow-md shadow-slate-900/5 backdrop-blur-xl">
      <div
        role="tablist"
        aria-label="Command Centre Sub-Screens"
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
              className={`group relative flex shrink-0 snap-start cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-extrabold transition-all duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)] ${
                isActive
                  ? "bg-[#041E42] text-white shadow-md shadow-[#041E42]/20"
                  : "text-slate-700 hover:bg-white/90 hover:text-[#041E42]"
              }`}
            >
              {renderTabIcon(tab.key, isActive)}
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>

              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                    isActive
                      ? "bg-[#C69749] text-[#041E42]"
                      : "bg-[#041E42]/10 text-[#041E42]"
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