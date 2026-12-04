"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, ShieldBan, Target, X } from "lucide-react";
import { CandidateShell } from "@/components/shared/candidate-shell";
import { SideToast, type SideToastState } from "@/components/shared/side-toast";
import { candidateEngagementApi } from "@/lib/api/candidate-engagement";
import { extractApiErrorMessage } from "@/lib/api/client";

const VISIBILITY_MODES = [
  {
    value: "ACTIVE_LOOKING" as const,
    title: "Actively Looking",
    desc: "Highest search ranking for recruiters actively hiring for your skill set.",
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
      queryClient.invalidateQueries({ queryKey: ["candidate-engagement-summary"] });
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

      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
          <h1 className="text-xl font-extrabold text-[#041E42] sm:text-2xl">
            Profile Visibility &amp; Employer Privacy
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Control how hiring teams discover your profile and block specific company domains
          </p>
        </div>

        {visQuery.isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Visibility Mode Selector */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <h2 className="text-base font-extrabold text-[#041E42]">
                1. Search Visibility Status
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {VISIBILITY_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = visibilityMode === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() => setVisibilityMode(mode.value)}
                      className={`cursor-pointer rounded-2xl border p-4 text-left transition-all duration-150 ${
                        active
                          ? "border-[#041E42] bg-[#041E42] text-white shadow-sm"
                          : "border-slate-200 bg-[#F6F7F9]/80 text-[#041E42] hover:border-[#041E42]"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          active ? "text-[#C69749]" : "text-[#041E42]"
                        }`}
                      />
                      <p className="mt-2.5 text-sm font-extrabold">{mode.title}</p>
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

            {/* Blocked Company Domains */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <div className="flex items-start gap-2.5 sm:items-center">
                <ShieldBan className="mt-0.5 h-5 w-5 shrink-0 text-[#C69749] sm:mt-0" />
                <div>
                  <h2 className="text-base font-extrabold text-[#041E42]">
                    2. Blocked Employer Domains
                  </h2>
                  <p className="text-xs text-slate-500">
                    Recruiters registered under these domains cannot view your profile
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:max-w-lg sm:flex-row">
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
                  className="w-full cursor-pointer rounded-xl bg-[#041E42] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0A2E5C] sm:w-auto"
                >
                  Block Domain
                </button>
              </div>

              {blockedDomains.length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {blockedDomains.map((dom) => (
                    <span
                      key={dom}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white"
                    >
                      <span>{dom}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setBlockedDomains(
                            blockedDomains.filter((d) => d !== dom)
                          )
                        }
                        className="cursor-pointer text-white/80 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* Email Notification Toggles + Solid Save CTA */}
            <section className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-2xs sm:p-6">
              <h2 className="text-base font-extrabold text-[#041E42]">
                3. Email Notifications
              </h2>
              <div className="mt-3.5 space-y-3 text-xs font-bold text-[#041E42]">
                <label className="flex cursor-pointer items-start gap-2.5 sm:items-center">
                  <input
                    type="checkbox"
                    checked={dailyDigest}
                    onChange={(e) => setDailyDigest(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42] sm:mt-0"
                  />
                  <span>Send daily job alert &amp; profile match digests</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 sm:items-center">
                  <input
                    type="checkbox"
                    checked={statusEmails}
                    onChange={(e) => setStatusEmails(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#041E42] sm:mt-0"
                  />
                  <span>
                    Notify me immediately when a recruiter shortlists or schedules an interview
                  </span>
                </label>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  disabled={saveMutation.isPending}
                  onClick={() => saveMutation.mutate()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#041E42] px-6 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0A2E5C] sm:w-auto sm:text-sm"
                >
                  {saveMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>Save Privacy Settings</span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </CandidateShell>
  );
}