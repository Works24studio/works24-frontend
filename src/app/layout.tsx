import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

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
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#FAF9F6] text-[#041E42] antialiased selection:bg-[#C69749]/20 selection:text-[#041E42]">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}