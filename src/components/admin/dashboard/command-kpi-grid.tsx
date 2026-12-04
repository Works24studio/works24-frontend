"use client";

import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Headphones,
  ShieldCheck,
  Users,
} from "lucide-react";

export interface CommandKpiMetric {
  id: string;
  label: string;
  value: string | number;
  sublabel: string;
  href: string;
  accentClass: string;
  icon: "users" | "support" | "sla" | "cv" | "resolved" | "audit";
}

interface CommandKpiGridProps {
  metrics: CommandKpiMetric[];
  isLoading?: boolean;
}

export function CommandKpiGrid({ metrics, isLoading }: CommandKpiGridProps) {
  const renderIcon = (icon: CommandKpiMetric["icon"]) => {
    switch (icon) {
      case "users":
        return <Users className="h-4 w-4 text-[#C69749]" />;
      case "support":
        return <Headphones className="h-4 w-4 text-[#C69749]" />;
      case "sla":
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case "cv":
        return <FileCheck2 className="h-4 w-4 text-[#C69749]" />;
      case "resolved":
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case "audit":
        return <ShieldCheck className="h-4 w-4 text-[#C69749]" />;
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3.5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-2xl border border-white/80 bg-white/90 p-3.5"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3.5">
      {metrics.map((m) => (
        <Link
          key={m.id}
          href={m.href}
          className="group flex min-w-0 flex-col justify-between rounded-2xl border border-white/85 bg-white/95 p-3.5 shadow-2xs transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]/60 hover:shadow-md active:scale-99 sm:p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
              {m.label}
            </span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#F6F7F9] transition-colors group-hover:bg-[#041E42] group-hover:text-white">
              {renderIcon(m.icon)}
            </span>
          </div>

          <div className="mt-2">
            <p className={`truncate text-xl font-extrabold sm:text-2xl ${m.accentClass}`}>
              {m.value}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-500">
              {m.sublabel}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}