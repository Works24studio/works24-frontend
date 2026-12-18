"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  Clock,
  MapPin,
  PlusCircle,
  Settings2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { ProfileProgressRing } from "@/components/shared/profile-progress-ring";
import {
  computeEmployerCompletionPct,
  getProgressTone,
} from "@/lib/utils/profile-progress";
import type { HiringProfileResponse } from "@/types/employer";

interface EmployerWelcomeHeaderProps {
  profile?: HiringProfileResponse;
  representativeName?: string | null;
  isFirstVisit?: boolean;
  onOpenPostJob: () => void;
}

function getOrgInitials(name?: string | null): string {
  if (!name || !name.trim()) return "W24";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployerWelcomeHeader({
  profile,
  representativeName,
  isFirstVisit = false,
  onOpenPostJob,
}: EmployerWelcomeHeaderProps) {
  const isAgency = profile?.account_type === "RECRUITMENT_AGENCY";
  const orgName = profile?.organisation_name || "Your Hiring Workspace";
  const displayRep =
    profile?.representative_name || representativeName || "Hiring Lead";
  const greetingPrefix = isFirstVisit ? "Good to see you" : "Welcome back";
  const verifyStatus = profile?.verification_status ?? "PENDING";
  const isVerified = verifyStatus === "VERIFIED";

  const completionPct = computeEmployerCompletionPct(profile);
  const progressTone = getProgressTone(completionPct);

  return (
    <section
      style={{ perspective: "1200px" }}
      className="animate-auth-enter rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_0_0_rgba(4,30,66,0.07)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#C69749]/80 hover:shadow-[0_16px_30px_-12px_rgba(4,30,66,0.14)] sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Organization Identity + Synced Progress Ring + Greeting */}
        <div className="flex min-w-0 items-start gap-4 sm:items-center">
          <Link
            href="/employer/profile"
            aria-label="Manage Hiring Profile"
            className="shrink-0 transition-transform duration-200 hover:scale-105"
          >
            <ProfileProgressRing
              percentage={completionPct}
              photoUrl={profile?.logo_url}
              initials={getOrgInitials(orgName)}
              altText={orgName}
              size={72}
              strokeWidth={5}
              imageClassName="rounded-full border border-slate-100 bg-white object-cover"
              initialsClassName="flex items-center justify-center rounded-full bg-[#041E42] text-base font-semibold text-[#C69749]"
            />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#041E42] px-2.5 py-0.5 text-[11px] font-medium text-[#C69749]">
                {isAgency ? (
                  <Users className="h-3 w-3" />
                ) : (
                  <Building2 className="h-3 w-3" />
                )}
                <span>
                  {isAgency ? "Recruitment Agency" : "Direct Employer"}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  isVerified
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : verifyStatus === "REJECTED"
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                }`}
              >
                {isVerified ? (
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                ) : verifyStatus === "REJECTED" ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-[#B28336]" />
                )}
                <span>
                  {isVerified
                    ? "Verified Organisation"
                    : verifyStatus === "REJECTED"
                      ? "Action Needed on Verification"
                      : "Verification Pending"}
                </span>
              </span>

              {completionPct > 0 && (
                <Link
                  href="/employer/profile"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${progressTone.pillClass}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${progressTone.dotClass}`}
                  />
                  <span>{completionPct}% Complete</span>
                </Link>
              )}
            </div>

            <h2 className="mt-1.5 truncate text-xl font-semibold text-[#041E42] sm:text-2xl">
              {greetingPrefix}, {displayRep}
            </h2>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 sm:text-sm">
              <span className="font-medium text-[#041E42]">{orgName}</span>
              {profile?.city && (
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-[#B28336]" />
                  <span>{profile.city}</span>
                </span>
              )}
              {profile?.industries && profile.industries.length > 0 && (
                <span className="text-slate-500">
                  · {profile.industries.slice(0, 2).join(", ")}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Primary & Secondary Action Buttons */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:shrink-0 lg:items-center">
          <Link
            href="/employer/profile"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#C69749] bg-white px-4 text-xs font-medium text-[#9A6F26] shadow-[0_2px_0_0_rgba(198,151,73,0.3)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#041E42] active:translate-y-0 sm:text-sm"
          >
            <Settings2 className="h-4 w-4 text-[#B28336]" />
            <span>Hiring Profile</span>
          </Link>

          <button
            type="button"
            onClick={onOpenPostJob}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#041E42] px-5 text-xs font-medium text-white shadow-[0_3px_0_0_#021126] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#0A2E5C] active:translate-y-0.5 sm:text-sm"
          >
            <PlusCircle className="h-4 w-4 text-[#C69749]" />
            <span>
              {profile?.next_cta_label ||
                (isAgency ? "Post a Client Vacancy" : "Post a New Job")}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}