"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@next/third-parties/google";
import { useCookieConsent } from "@/components/shared/cookie-consent-provider";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

export function ConsentAwareAnalytics() {
  const pathname = usePathname();
  const { hydrated, consent } = useCookieConsent();

  const isAdminRoute = pathname?.startsWith("/admin") ?? false;
  const shouldTrack = Boolean(
    GA_MEASUREMENT_ID && hydrated && consent.analytics && !isAdminRoute
  );

  // Immediately suppress further hits if the user revokes analytics consent mid-session
  useEffect(() => {
    if (!GA_MEASUREMENT_ID || typeof window === "undefined") return;
    const disableKey = `ga-disable-${GA_MEASUREMENT_ID}` as keyof Window;
    (window as unknown as Record<string, boolean>)[disableKey] = !shouldTrack;
  }, [shouldTrack]);

  if (!shouldTrack || !GA_MEASUREMENT_ID) {
    return null;
  }

  return <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />;
}