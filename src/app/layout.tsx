import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Rubik, JetBrains_Mono } from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import { CookieConsentProvider } from "@/components/shared/cookie-consent-provider";
import "./globals.css";
import { SystemAnnouncementBanner } from "@/components/shared/system-announcement-banner";
import { ConsentAwareAnalytics } from "@/components/shared/consent-aware-analytics";

const rubik = Rubik({
  subsets: ["latin"],
  variable: "--font-rubik",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  preload: true,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
  preload: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#041E42",
};

export const metadata: Metadata = {
  title: {
    default: "Works24 | Verified Careers, Freelance Sprints & Direct Roles Across India",
    template: "%s | Works24",
  },
  description:
    "Discover verified full-time careers, freelance sprints, and direct hiring roles across India with AI skill-gap intelligence on Works24.",
  metadataBase: new URL("https://works24.in"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${rubik.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-dvh bg-[#F6F7F9] font-sans text-[#041E42] antialiased selection:bg-[#C69749]/15 selection:text-[#041E42]">
        <QueryProvider>
          <CookieConsentProvider>
            <Suspense fallback={null}>
              <SystemAnnouncementBanner />
            </Suspense>
            {children}
            <Suspense fallback={null}>
              <ConsentAwareAnalytics />
            </Suspense>
            </CookieConsentProvider>
        </QueryProvider>
      </body>
    </html>
  );
}