"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { apiRequest } from "@/lib/api/client";
import {
  clearLocalDraft,
  loadLocalDraft,
  type StoredDraftEnvelope,
} from "@/lib/utils/draft-storage";
import { useAuthStore } from "@/store/auth-store";

interface CandidateProfileSnapshot {
  id: string;
  full_name: string;
  headline?: string | null;
  current_city?: string | null;
  profile_status: "DRAFT" | "ACTIVE";
  completeness_score: number;
  cv_filename?: string | null;
  updated_at?: string;
  missing_items?: Array<{ label: string; section_key?: string }>;
}

export default function CandidateDraftsPage() {
  const { platformUser } = useAuthStore();
  const [localDraft, setLocalDraft] =
    useState<StoredDraftEnvelope<Record<string, unknown>> | null>(null);
  const [toast, setToast] = useState<SideToastState | null>(null);

  useEffect(() => {
    const recovered = loadLocalDraft<Record<string, unknown>>(
      "candidate_profile",
      platformUser?.id,
      platformUser?.email
    );
    setLocalDraft(recovered);
  }, [platformUser?.id, platformUser?.email]);

  const profileQuery = useQuery({
    queryKey: ["candidate-drafts-profile", platformUser?.id],
    queryFn: () =>
      apiRequest<CandidateProfileSnapshot>("/platform/candidate/profile", {
        method: "GET",
      }),
    enabled: Boolean(platformUser),
  });

  const profile = profileQuery.data;
  const isProfileDraft = profile?.profile_status === "DRAFT";

  const handleDiscardLocalDraft = () => {
    clearLocalDraft("candidate_profile", platformUser?.id);
    setLocalDraft(null);
    setToast({
      type: "success",
      title: "Local Recovery Cleared",
      message: "Removed browser-cached draft snapshot.",
    });
  };

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="space-y-5">
        {/* Header */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749] bg-[#FBF7F0] px-3 py-0.5 text-xs font-semibold text-[#9A6F26]">
            <Edit3 className="h-3.5 w-3.5" />
            <span>Drafts &amp; Session Recovery</span>
          </span>
          <h1 className="mt-2 text-xl font-semibold text-[#041E42] sm:text-2xl">
            Saved Drafts
          </h1>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Your saved profile drafts and in-progress edits are automatically
            preserved even if your login session expires.
          </p>
        </section>

        {/* Session-Preserved Local Recovery Banner */}
        {localDraft && !localDraft.syncedToServer && (
          <section className="rounded-2xl border border-[#C69749] bg-[#FBF7F0] p-5 shadow-2xs">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6F26]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Preserved Across Session Expiration</span>
                </span>
                <h2 className="text-base font-semibold text-[#041E42]">
                  {localDraft.title || "Unsaved Profile Draft Recovered"}
                </h2>
                <p className="text-xs text-slate-600">
                  Auto-saved locally on{" "}
                  {new Date(localDraft.updatedAt).toLocaleString("en-IN")}. Resume
                  editing to sync and publish your changes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/candidate/profile"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C]"
                >
                  <span>Resume &amp; Sync Draft</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#C69749]" />
                </Link>

                <button
                  type="button"
                  onClick={handleDiscardLocalDraft}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  <span>Discard</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Server Profile Draft Card */}
        {profileQuery.isLoading ? (
          <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ) : (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <UserCog className="h-4 w-4 text-[#B28336]" />
                  <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                    Candidate Profile Draft
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      isProfileDraft
                        ? "border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {isProfileDraft ? "DRAFT SAVED" : "PUBLISHED ACTIVE"}
                  </span>
                </div>

                <p className="text-xs text-slate-600 sm:text-sm">
                  {profile?.full_name || platformUser?.email}
                  {profile?.headline ? ` · ${profile.headline}` : ""}
                  {profile?.current_city ? ` · ${profile.current_city}` : ""}
                </p>

                {profile?.updated_at && (
                  <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      Last saved:{" "}
                      {new Date(profile.updated_at).toLocaleString("en-IN")}
                    </span>
                  </p>
                )}
              </div>

              <Link
                href="/candidate/profile"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#041E42] px-4 text-xs font-semibold text-white hover:bg-[#0A2E5C] sm:text-sm"
              >
                <span>
                  {isProfileDraft ? "Continue Editing Draft" : "Edit Profile"}
                </span>
                <ArrowRight className="h-4 w-4 text-[#C69749]" />
              </Link>
            </div>

            {/* Completeness Progress Bar */}
            <div className="mt-4 rounded-xl border border-slate-100 bg-[#F6F7F9] p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#041E42]">Profile Completeness</span>
                <span className="text-[#9A6F26] tabular-nums">
                  {profile?.completeness_score ?? 0}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  style={{ width: `${profile?.completeness_score ?? 0}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    (profile?.completeness_score ?? 0) >= 100
                      ? "bg-emerald-600"
                      : "bg-[#C69749]"
                  }`}
                />
              </div>

              {(profile?.missing_items ?? []).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile!.missing_items!.map((item) => (
                    <span
                      key={item.label}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600"
                    >
                      + {item.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Resume & CV Sync Shortcut */}
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#041E42] text-[#C69749]">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#041E42]">
                {profile?.cv_filename
                  ? `Uploaded Resume: ${profile.cv_filename}`
                  : "Auto-Fill Profile from Resume"}
              </p>
              <p className="text-xs text-slate-500">
                Use Works24 Pulse to extract experience, education, and skills
                directly into your draft.
              </p>
            </div>
          </div>

          <Link
            href="/candidate/cv-tools"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 text-xs font-semibold text-[#9A6F26] hover:bg-[#C69749] hover:text-[#041E42]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Open CV Tools</span>
          </Link>
        </section>
      </div>
    </CandidateShell>
  );
}