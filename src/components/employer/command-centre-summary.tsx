"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { HiringProfileResponse } from "@/types/employer";

interface CommandCentreSummaryProps {
  profile?: HiringProfileResponse;
  publishedJobsCount: number;
  pendingJobsCount: number;
  totalApplicantsCount: number;
  onOpenPostJob: () => void;
}

export function CommandCentreSummary({
  profile,
  publishedJobsCount,
  pendingJobsCount,
  totalApplicantsCount,
  onOpenPostJob,
}: CommandCentreSummaryProps) {
  const isAgency = profile?.account_type === "RECRUITMENT_AGENCY";
  const isActiveProfile = profile?.profile_status === "ACTIVE";
  const isEmailVerified = Boolean(profile?.work_email_verified);
  const isAuthorized = Boolean(profile?.is_authorized);

  const checklist = [
    {
      label: "Hiring profile active",
      done: isActiveProfile,
      href: "/employer/profile",
    },
    {
      label: "Work email verified",
      done: isEmailVerified,
      href: "/employer/profile",
    },
    {
      label: "Hiring authorisation confirmed",
      done: isAuthorized,
      href: "/employer/profile",
    },
    {
      label: "At least one live role published",
      done: publishedJobsCount > 0,
      href: "/employer/jobs",
    },
  ];

  return (
    <aside className="animate-auth-enter space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[#B28336]" />
          <h3 className="text-base font-semibold text-[#041E42]">
            Command Centre Summary
          </h3>
        </div>
        <span className="rounded-full border border-[#C69749] bg-[#FBF7F0] px-2.5 py-0.5 text-[11px] font-medium text-[#9A6F26]">
          Live Status
        </span>
      </div>

      {/* Readiness Checklist */}
      <div className="space-y-2">
        {checklist.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-[#F6F7F9]/70 px-3.5 py-2.5 text-xs transition-colors hover:border-[#C69749] hover:bg-white sm:text-sm"
          >
            <span className="font-medium text-[#041E42]">{item.label}</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                item.done
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-[#FBF7F0] text-[#9A6F26]"
              }`}
            >
              {item.done && <CheckCircle2 className="h-3 w-3 text-emerald-600" />}
              <span>{item.done ? "Ready" : "Pending"}</span>
            </span>
          </Link>
        ))}
      </div>

      {/* Operational Snapshot */}
      <div className="rounded-2xl border border-[#C69749]/60 bg-[#FBF7F0]/60 p-4 text-xs sm:text-sm">
        <p className="font-semibold text-[#041E42]">
          {pendingJobsCount > 0
            ? `${pendingJobsCount} job post${pendingJobsCount === 1 ? "" : "s"} currently under review`
            : "All submitted roles are processed"}
        </p>
        <p className="mt-1 text-slate-600">
          {totalApplicantsCount} candidate application
          {totalApplicantsCount === 1 ? "" : "s"} recorded across your active
          vacancies.
        </p>
      </div>

      {/* Quick Shortcuts */}
      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={onOpenPostJob}
          className="flex min-h-10 w-full cursor-pointer items-center justify-between rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:text-sm"
        >
          <span>{isAgency ? "Post Client Vacancy" : "Post New Vacancy"}</span>
          <ArrowRight className="h-4 w-4 text-[#C69749]" />
        </button>

        {isAgency && (
          <Link
            href="/employer/clients"
            className="flex min-h-10 w-full items-center justify-between rounded-xl border border-[#C69749] bg-white px-4 py-2.5 text-xs font-medium text-[#9A6F26] transition-colors hover:bg-[#FBF7F0] sm:text-sm"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#B28336]" />
              <span>Manage Agency Clients</span>
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}

        <Link
          href="/employer/team"
          className="flex min-h-10 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-[#041E42] transition-colors hover:border-[#C69749] sm:text-sm"
        >
          <span className="inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-[#B28336]" />
            <span>Manage Hiring Team</span>
          </span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>
    </aside>
  );
}