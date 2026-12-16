"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, SlidersHorizontal } from "lucide-react";
import { useCookieConsent } from "@/components/shared/cookie-consent-provider";

export function CookieConsentBanner() {
  const pathname = usePathname();
  const {
    hydrated,
    hasDecided,
    isModalOpen,
    acceptAll,
    rejectNonEssential,
    openPreferences,
  } = useCookieConsent();

  // Never show before hydration, after a decision, while modal is open, or in Admin CRM
  if (!hydrated || hasDecided || isModalOpen) return null;
  if (pathname?.startsWith("/admin")) return null;

  // Lift above mobile bottom nav bar on authenticated portals
  const hasMobileBottomNav =
    pathname?.startsWith("/candidate") || pathname?.startsWith("/employer");

  return (
    <aside
      role="region"
      aria-label="Cookie consent"
      className={`fixed inset-x-3 z-[90] sm:inset-x-auto sm:right-5 sm:max-w-md ${
        hasMobileBottomNav ? "bottom-20 lg:bottom-5" : "bottom-4 sm:bottom-5"
      }`}
    >
      <div className="overflow-hidden rounded-2xl border border-[#C69749]/45 bg-white shadow-[0_18px_45px_rgba(4,30,66,0.18)]">
        {/* Top Navy Accent */}
        <div className="h-1 w-full bg-gradient-to-r from-[#041E42] via-[#C69749] to-[#041E42]" />

        <div className="p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FBF7F0] text-[#9A6F26] ring-1 ring-[#C69749]/35">
              <Cookie className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#041E42]">
                Your Privacy &amp; Cookie Choices
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Works24 uses essential cookies to keep your account secure and
                optional cookies to improve job discovery and performance. Read
                our{" "}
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

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={acceptAll}
              className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-xl bg-[#041E42] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0A2E5C]"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={rejectNonEssential}
              className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#041E42] transition-colors hover:bg-slate-50"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={openPreferences}
              className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#C69749] bg-[#FBF7F0] px-3.5 py-2 text-xs font-semibold text-[#9A6F26] transition-colors hover:bg-[#C69749] hover:text-[#041E42]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Manage Preferences</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}