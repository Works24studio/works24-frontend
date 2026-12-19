import { sendGAEvent } from "@next/third-parties/google";
import { hasConsentFor } from "@/lib/utils/cookie-consent";

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

type AnalyticsParams = Record<string, string | number | boolean | undefined>;

/**
 * Safely sends a GA4 custom event only when analytics consent is granted
 * and GA is initialized. Never pass PII (emails, phone numbers, names).
 */
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
  if (typeof window === "undefined") return;
  if (!GA_MEASUREMENT_ID || !hasConsentFor("analytics")) return;
  if (window.location.pathname.startsWith("/admin")) return;

  try {
    sendGAEvent("event", eventName, params ?? {});
  } catch {
    // Ignore analytics errors so user flows are never blocked
  }
}