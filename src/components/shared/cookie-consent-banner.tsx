"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Cookie, SlidersHorizontal } from "lucide-react";
import { useCookieConsent } from "@/components/shared/cookie-consent-provider";

export function CookieConsentBanner() {
  const {
    hydrated,
    hasDecided,
    isModalOpen,
    acceptAll,
    rejectNonEssential,
    openPreferences,
  } = useCookieConsent();

  const [mounted, setMounted] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setIsAdminRoute(window.location.pathname.startsWith("/admin"));
    }
  }, []);

  if (!mounted || !hydrated || hasDecided || isModalOpen || isAdminRoute) {
    return null;
  }

  return createPortal(
    <aside
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-[95] w-full border-t-2 border-[#C69749] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_rgba(4,30,66,0.18)]"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-8">
        {/* Left: Message & Policy Links */}
        <div className="flex items-start gap-3.5 lg:items-center">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/40 lg:mt-0">
            <Cookie className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#041E42]">
              Your Privacy &amp; Cookie Choices
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
              Works24 uses strictly necessary cookies to keep your session and
              workspace secure, and optional cookies to improve job discovery
              and platform performance. Review our{" "}
              <Link
                href="/cookie-policy"
                className="font-semibold text-[#9A6F26] underline underline-offset-2 hover:text-[#041E42]"
              >
                Cookie Policy
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="font-semibold text-[#9A6F26] underline underline-offset-2 hover:text-[#041E42]"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Right: Equal-Weight Action Controls */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0">
          <button
            type="button"
            onClick={openPreferences}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-4 py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42] sm:whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Manage Preferences</span>
          </button>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              onClick={rejectNonEssential}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#041E42] transition-colors hover:bg-slate-50 sm:whitespace-nowrap"
            >
              Essential Only
            </button>

            <button
              type="button"
              onClick={acceptAll}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl bg-[#041E42] px-5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0A2E5C] sm:whitespace-nowrap"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </aside>,
    document.body
  );
}