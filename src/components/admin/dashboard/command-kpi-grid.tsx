"use client";

import Link from "next/link";
import {
  Activity,
  Briefcase,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileDown,
  FileText,
  IndianRupee,
  Network,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";

export interface BusinessOverviewCard {
  id: string;
  label: string;
  value: string | number;
  sublabel: string;
  href: string;
  icon:
    | "candidates"
    | "employers"
    | "consultancies"
    | "jobs"
    | "applications"
    | "hiring"
    | "subscribers"
    | "revenue"
    | "downloads"
    | "ai_matches"
    | "approvals"
    | "active_users";
}

interface CommandKpiGridProps {
  metrics: BusinessOverviewCard[];
  isLoading?: boolean;
}

export function CommandKpiGrid({ metrics, isLoading }: CommandKpiGridProps) {
  const renderIcon = (icon: BusinessOverviewCard["icon"]) => {
    const cls = "h-4 w-4 text-[#B28336] group-hover:text-[#C69749]";
    switch (icon) {
      case "candidates":
        return <Users className={cls} />;
      case "employers":
        return <Building2 className={cls} />;
      case "consultancies":
        return <Network className={cls} />;
      case "jobs":
        return <Briefcase className={cls} />;
      case "applications":
        return <FileText className={cls} />;
      case "hiring":
        return <UserCheck className={cls} />;
      case "subscribers":
        return <CreditCard className={cls} />;
      case "revenue":
        return <IndianRupee className={cls} />;
      case "downloads":
        return <FileDown className={cls} />;
      case "ai_matches":
        return <Sparkles className={cls} />;
      case "approvals":
        return <ClipboardCheck className={cls} />;
      case "active_users":
        return <Activity className={cls} />;
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 12 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          />
        ))}
      </div>
    );
  }

  return (
    <section
      aria-label="Business Overview"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {metrics.map((m) => (
        <Link
          key={m.id}
          href={m.href}
          className="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C69749] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-slate-500">
              {m.label}
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FBF7F0] transition-colors group-hover:bg-[#041E42]">
              {renderIcon(m.icon)}
            </span>
          </div>

          <div className="mt-3 min-w-0">
            <p className="truncate text-2xl font-semibold text-[#041E42] tabular-nums sm:text-[26px]">
              {m.value}
            </p>
            <p className="mt-1 truncate text-xs text-slate-500">{m.sublabel}</p>
          </div>
        </Link>
      ))}
    </section>
  );
}