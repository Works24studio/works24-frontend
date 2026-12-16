import type { Metadata } from "next";
import {
  LegalPageLayout,
  type LegalSection,
} from "@/components/public/legal-page-layout";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How Works24 uses essential and optional cookies, local storage, and preference controls in alignment with India's DPDP Act, 2023.",
};

const COOKIE_SECTIONS: LegalSection[] = [
  {
    id: "overview-and-scope",
    heading: "Overview & Scope",
    paragraphs: [
      "This Cookie Policy explains how VAM Capital Advisors Private Limited ('Works24', 'we', 'us', or 'our') uses cookies, browser local storage, and similar client-side technologies when you visit works24.in across our Public, Candidate, Employer/Agency, and Support portals.",
      "Our cookie governance is designed in alignment with the Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology Act, 2000. Non-essential cookies remain disabled by default until you explicitly opt in.",
    ],
  },
  {
    id: "what-are-cookies",
    heading: "What Are Cookies & Local Storage?",
    paragraphs: [
      "Cookies are small text files placed on your browser by websites you visit. Alongside first-party cookies (such as our consent preference cookie w24_consent, stored for up to 180 days), Works24 uses browser localStorage to keep your session state, active employer workspace routing, and unsaved form drafts fast and reliable across page reloads.",
    ],
  },
  {
    id: "cookie-categories",
    heading: "Categories of Cookies We Use",
    paragraphs: [
      "We organize all browser storage into four clear categories so you have granular control over your data:",
    ],
    bullets: [
      "Strictly Necessary (Always Active): Required for core platform security and operation, including isolated Candidate/Employer and Admin session tokens, active company workspace headers (X-Company-ID), OTP rate-limiting safeguards, saved profile drafts, and recording your cookie consent choice.",
      "Preferences & Functional (Optional — Opt-In): Remembers your preferred job search filters, workplace mode selections (On-Site, Hybrid, Remote), city preferences, and sidebar layout settings.",
      "Analytics & Performance (Optional — Opt-In): Helps us measure page load performance, job search relevance, and feature reliability using aggregated telemetry so we can improve platform speed.",
      "Marketing & Job Reach (Optional — Opt-In): Supports campaign attribution and relevant career opportunity outreach across partner platforms. Strictly blocked unless you opt in.",
    ],
  },
  {
    id: "managing-your-preferences",
    heading: "How to Manage or Withdraw Consent",
    paragraphs: [
      "You can update your cookie selections or withdraw consent for optional categories at any time without affecting your access to core job search or recruitment features:",
    ],
    bullets: [
      "Works24 Cookie Settings: Click 'Cookie Settings' in the footer of any page on works24.in to toggle Preferences, Analytics, or Marketing cookies on or off immediately.",
      "Browser Controls: You can also clear or block cookies through your browser's privacy settings. Note that blocking Strictly Necessary storage may prevent you from signing in or switching employer workspaces.",
      "Policy Version Updates: If we introduce new cookie categories or third-party processors, we increment our consent policy version and prompt you again to review your choices.",
    ],
  },
  {
    id: "grievance-and-contact",
    heading: "Contact & Privacy Queries",
    paragraphs: [
      "If you have questions about how Works24 uses cookies or processes personal data, write to our team at support@works24.in or contact VAM Capital Advisors Private Limited at Manaar Tower, B 28, Block B, Sector 132, Noida, Uttar Pradesh - 201304.",
    ],
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPageLayout
      badge="Cookie Governance"
      title="Cookie Policy"
      subtitle="Transparent details on how Works24 uses strictly necessary storage and opt-in cookies, and how you can manage your preferences anytime."
      effectiveDate="December 16, 2026"
      sections={COOKIE_SECTIONS}
    />
  );
}