"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  Loader2,
  ShieldBan,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { DeleteAccountModal } from "@/components/shared/delete-account-modal";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { candidateEngagementApi } from "@/lib/api/candidate-engagement";
import { extractApiErrorMessage } from "@/lib/api/client";

const VISIBILITY_MODES = [
  {
    value: "ACTIVE_LOOKING" as const,
    title: "Actively Looking",
    desc: "Highest search visibility for recruiters actively hiring for your skill set.",
    icon: Target,
  },
  {
    value: "OPEN_TO_OFFERS" as const,
    title: "Open to Offers",
    desc: "Visible to verified employers and agencies without signaling urgent notice.",
    icon: Eye,
  },
  {
    value: "HIDDEN" as const,
    title: "Hidden from Search",
    desc: "Hide your profile from recruiter discovery while still applying directly to jobs.",
    icon: EyeOff,
  },
];

export default function CandidateVisibilityPage() {
  const queryClient = useQueryClient();
  const [hydrated, setHydrated] = useState(false);

  const [visibilityMode, setVisibilityMode] = useState<
    "ACTIVE_LOOKING" | "OPEN_TO_OFFERS" | "HIDDEN"
  >("ACTIVE_LOOKING");
  const [blockedDomains, setBlockedDomains] = useState<string[]>([]);
  const [domainInput, setDomainInput] = useState("");
  const [dailyDigest, setDailyDigest] = useState(true);
  const [statusEmails, setStatusEmails] = useState(true);
  const [toast, setToast] = useState<SideToastState | null>(null);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const visQuery = useQuery({
    queryKey: ["candidate-visibility"],
    queryFn: candidateEngagementApi.getVisibility,
  });

  useEffect(() => {
    if (!visQuery.data || hydrated) return;
    setVisibilityMode(visQuery.data.visibility_mode);
    setBlockedDomains(visQuery.data.blocked_company_domains ?? []);
    setDailyDigest(visQuery.data.daily_ai_digest_enabled);
    setStatusEmails(visQuery.data.application_status_emails_enabled);
    setHydrated(true);
  }, [visQuery.data, hydrated]);

  const saveMutation = useMutation({
    mutationFn: () =>
      candidateEngagementApi.updateVisibility({
        visibility_mode: visibilityMode,
        blocked_company_domains: blockedDomains,
        daily_ai_digest_enabled: dailyDigest,
        application_status_emails_enabled: statusEmails,
      }),
    onSuccess: (res) => {
      setBlockedDomains(res.blocked_company_domains);
      setToast({
        type: "success",
        title: "Privacy Saved",
        message: "Visibility and blocked domain preferences updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["candidate-visibility"] });
      queryClient.invalidateQueries({
        queryKey: ["candidate-engagement-summary"],
      });
    },
    onError: (err) =>
      setToast({
        type: "error",
        title: "Update Failed",
        message: extractApiErrorMessage(err),
      }),
  });

  const addBlockedDomain = () => {
    const cleaned = domainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0];
    if (cleaned && cleaned.includes(".") && !blockedDomains.includes(cleaned)) {
      setBlockedDomains([...blockedDomains, cleaned]);
    }
    setDomainInput("");
  };

  return (
    <CandidateShell>
      <SideToast toast={toast} onClose={() => setToast(null)} />

      <div className="animate-auth-enter space-y-5">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
          <h2 className="text-xl font-semibold text-[#041E42] sm:text-2xl">
            Profile Visibility &amp; Privacy
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Control how hiring teams discover your profile and block specific
            company domains
          </p>
        </div>

        {visQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
              <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
                1. Search Visibility Status
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {VISIBILITY_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = visibilityMode === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() => setVisibilityMode(mode.value)}
                      className={`cursor-pointer rounded-2xl border p-4 text-left transition-colors ${
                        active
                          ? "border-[#041E42] bg-[#041E42] text-white"
                          : "border-slate-200 bg-[#F6F7F9]/70 text-[#041E42] hover:border-[#C69749]"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          active ? "text-[#C69749]" : "text-[#9A6F26]"
                        }`}
                      />
                      <p className="mt-2.5 text-sm font-semibold">
                        {mode.title}
                      </p>
                      <p
                        className={`mt-1 text-xs leading-relaxed ${
                          active ? "text-slate-200" : "text-slate-600"
                        }`}
                      >
                        {mode.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
              <div className="flex items-start gap-2.5 sm:items-center">
                <ShieldBan className="mt-0.5 h-5 w-5 shrink-0 text-[#B28336] sm:mt-0" />
                <div>
                  <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
                    2. Blocked Employer Domains
                  </h3>
                  <p className="text-xs text-slate-500 sm:text-sm">
                    Recruiters registered under these domains cannot view your
                    profile
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2.5 sm:max-w-lg sm:flex-row">
                <input
                  type="text"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addBlockedDomain();
                    }
                  }}
                  placeholder="e.g., currentcompany.com"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#041E42]"
                />
                <button
                  type="button"
                  onClick={addBlockedDomain}
                  className="min-h-10 w-full cursor-pointer rounded-xl bg-[#041E42] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
                >
                  Block Domain
                </button>
              </div>

              {blockedDomains.length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {blockedDomains.map((dom) => (
                    <span
                      key={dom}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700"
                    >
                      <span>{dom}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBlockedDomains(
                            blockedDomains.filter((d) => d !== dom)
                          )
                        }
                        className="cursor-pointer text-red-500 hover:text-red-800"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
              <h3 className="text-base font-semibold text-[#041E42] sm:text-lg">
                3. Email Notifications
              </h3>
              <div className="mt-3.5 space-y-3 text-xs text-[#041E42] sm:text-sm">
                <label className="flex cursor-pointer items-start gap-2.5 sm:items-center">
                  <input
                    type="checkbox"
                    checked={dailyDigest}
                    onChange={(e) => setDailyDigest(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42] sm:mt-0"
                  />
                  <span>Send job alert and matched role digests</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 sm:items-center">
                  <input
                    type="checkbox"
                    checked={statusEmails}
                    onChange={(e) => setStatusEmails(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42] sm:mt-0"
                  />
                  <span>
                    Notify me immediately when a recruiter shortlists or
                    schedules an interview
                  </span>
                </label>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
                >
                  {saveMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Save Privacy Settings</span>
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-red-200/90 bg-white p-5 shadow-2xs sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-base font-semibold text-red-700 sm:text-lg">
                    4. Delete Account
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                    Permanently remove your Works24 candidate account, profile,
                    resume, and application history.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteAccountOpen(true)}
                  className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white sm:text-sm"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete My Account</span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      <DeleteAccountModal
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
      />
    </CandidateShell>
  );
}