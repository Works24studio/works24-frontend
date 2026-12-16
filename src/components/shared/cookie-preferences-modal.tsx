"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Lock, ShieldCheck, X } from "lucide-react";
import { useCookieConsent } from "@/components/shared/cookie-consent-provider";

interface CategoryMeta {
  key: "functional" | "analytics" | "marketing";
  title: string;
  description: string;
}

const OPTIONAL_CATEGORIES: CategoryMeta[] = [
  {
    key: "functional",
    title: "Preferences & Functional",
    description:
      "Remembers your preferred job filters, work mode selections, and workspace layout settings.",
  },
  {
    key: "analytics",
    title: "Analytics & Performance",
    description:
      "Helps us measure page speed, search relevance, and feature reliability using aggregated telemetry.",
  },
  {
    key: "marketing",
    title: "Marketing & Job Reach",
    description:
      "Supports campaign attribution and relevant career opportunity outreach across partner platforms.",
  },
];

export function CookiePreferencesModal() {
  const {
    consent,
    isModalOpen,
    acceptAll,
    rejectNonEssential,
    savePreferences,
    closePreferences,
  } = useCookieConsent();

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState({
    functional: consent.functional,
    analytics: consent.analytics,
    marketing: consent.marketing,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isModalOpen) {
      setVisible(false);
      return;
    }

    setDraft({
      functional: consent.functional,
      analytics: consent.analytics,
      marketing: consent.marketing,
    });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setVisible(true));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePreferences();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isModalOpen, consent, closePreferences]);

  if (!mounted || !isModalOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="w24-cookie-modal-title"
      onClick={closePreferences}
      className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#041E42]/65 p-0 backdrop-blur-xs transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-6 scale-95 opacity-0"
        }`}
      >
        {/* Header */}
        <div className="relative bg-[#041E42] px-6 py-5 text-white">
          <button
            type="button"
            onClick={closePreferences}
            aria-label="Close cookie preferences"
            className="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#E5C17B] uppercase">
            <ShieldCheck className="h-4 w-4 text-[#C69749]" />
            <span>DPDP Act 2023 Aligned</span>
          </div>
          <h2
            id="w24-cookie-modal-title"
            className="mt-1 text-lg font-semibold text-white"
          >
            Manage Cookie Preferences
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Choose which optional cookies Works24 may use. You can update your
            selection anytime from the footer.
          </p>
        </div>

        {/* Scrollable Category List */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
          {/* Strictly Necessary (Locked ON) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#041E42]">
                    Strictly Necessary
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#041E42]/10 px-2 py-0.5 text-[10px] font-semibold text-[#041E42]">
                    <Lock className="h-2.5 w-2.5" />
                    Always Active
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Required for login authentication, OTP security, active
                  employer workspace routing, and saving your cookie consent
                  choice.
                </p>
              </div>
            </div>
          </div>

          {/* Optional Categories */}
          {OPTIONAL_CATEGORIES.map((cat) => {
            const enabled = draft[cat.key];
            return (
              <div
                key={cat.key}
                className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-[#C69749]/60"
              >
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#041E42]">
                    {cat.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {cat.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Toggle ${cat.title}`}
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, [cat.key]: !prev[cat.key] }))
                  }
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                    enabled ? "bg-[#041E42]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
                      enabled ? "translate-x-6 bg-[#C69749]" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            );
          })}

          <p className="pt-1 text-[11px] leading-relaxed text-slate-500">
            Learn more about how VAM Capital Advisors Pvt Ltd safeguards your
            data in our{" "}
            <Link
              href="/privacy-policy"
              onClick={closePreferences}
              className="font-semibold text-[#9A6F26] underline underline-offset-2 hover:text-[#041E42]"
            >
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/terms"
              onClick={closePreferences}
              className="font-semibold text-[#9A6F26] underline underline-offset-2 hover:text-[#041E42]"
            >
              Terms of Use
            </Link>
            .
          </p>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={rejectNonEssential}
            className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#041E42] transition-colors hover:bg-slate-100"
          >
            Essential Only
          </button>

          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => savePreferences(draft)}
              className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
            >
              Save Preferences
            </button>
            <button
              type="button"
              onClick={acceptAll}
              className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl bg-[#041E42] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}