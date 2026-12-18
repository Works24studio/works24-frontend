"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { useCookieConsent } from "@/components/shared/cookie-consent-provider";

const JOB_SEEKER_LINKS = [
  { label: "Browse All Jobs", href: "/jobs" },
  { label: "Remote Opportunities", href: "/jobs?workplace_type=REMOTE" },
  { label: "Full-Time Roles", href: "/jobs?employment_type=FULL_TIME" },
  { label: "Contract & Freelance", href: "/jobs?employment_type=CONTRACT" },
  { label: "Design Your CV", href: "/candidate/cv-builder" },
  { label: "Create Candidate Profile", href: "/register/candidate" },
];

const EMPLOYER_LINKS = [
  { label: "Post a Job Opening", href: "/register/employer" },
  { label: "Employer Sign In", href: "/login?role=employer" },
  { label: "Pricing Plans", href: "/pricing" },
  { label: "Recruitment Agencies", href: "/register/employer" },
];

const LEGAL_LINKS = [
  { label: "About Works24", href: "/about" },
  { label: "Pricing & Plans", href: "/pricing" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "GST & Billing Policy", href: "/gst-policy" },
  { label: "Terms of Use", href: "/terms" },
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Children Policy", href: "/children-policy" },
];

const SOCIAL_LINKS = [
  {
    name: "WhatsApp",
    href: "https://wa.me/919599041555",
    hoverClass: "hover:bg-[#25D366] hover:text-white hover:border-[#25D366]",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67ZM9.13 7.53C8.91 7.53 8.55 7.61 8.25 7.94C7.95 8.27 7.09 9.07 7.09 10.7C7.09 12.33 8.28 13.9 8.44 14.12C8.61 14.34 10.74 17.78 14.11 19.12C16.92 20.23 17.49 20.01 18.1 19.95C18.71 19.89 20.06 19.15 20.34 18.37C20.62 17.6 20.62 16.93 20.53 16.79C20.45 16.65 20.23 16.57 19.9 16.4C19.57 16.23 17.95 15.43 17.65 15.32C17.35 15.21 17.13 15.16 16.91 15.49C16.69 15.82 16.06 16.57 15.86 16.79C15.67 17.01 15.47 17.04 15.14 16.87C14.81 16.7 13.75 16.36 12.49 15.24C11.51 14.36 10.85 13.28 10.66 12.95C10.47 12.62 10.64 12.44 10.8 12.28C10.95 12.13 11.13 11.89 11.3 11.7C11.47 11.5 11.52 11.36 11.63 11.14C11.74 10.92 11.69 10.73 11.6 10.56C11.52 10.39 10.86 8.76 10.58 8.09C10.31 7.45 10.03 7.54 9.83 7.53H9.13Z" />
      </svg>
    ),
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/showcase/works24.in",
    hoverClass: "hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2]",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19ZM8.34 17.34V10.67H6.12V17.34H8.34ZM7.23 9.75C8.01 9.75 8.5 9.23 8.5 8.58C8.49 7.91 8.01 7.41 7.25 7.41C6.49 7.41 6 7.91 6 8.58C6 9.23 6.47 9.75 7.22 9.75H7.23ZM17.88 17.34V13.64C17.88 11.66 16.82 10.74 15.41 10.74C14.27 10.74 13.76 11.37 13.48 11.81V10.67H11.26C11.29 11.27 11.26 17.34 11.26 17.34H13.48V13.62C13.48 13.42 13.5 13.22 13.56 13.08C13.72 12.68 14.08 12.27 14.69 12.27C15.48 12.27 15.8 12.87 15.8 13.75V17.34H17.88Z" />
      </svg>
    ),
  },
  {
    name: "X",
    href: "https://x.com/works24in",
    hoverClass: "hover:bg-black hover:text-white hover:border-white/40",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/works24.in/",
    hoverClass: "hover:bg-[#E4405F] hover:text-white hover:border-[#E4405F]",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@Works24-in",
    hoverClass: "hover:bg-[#FF0000] hover:text-white hover:border-[#FF0000]",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

export function MasterFooter() {
  const [year, setYear] = useState<number>(2026);
  const { openPreferences } = useCookieConsent();

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="relative z-10 w-full border-t-2 border-[#C69749]/40 bg-[#041E42] pb-[env(safe-area-inset-bottom)] text-white">
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-5 sm:px-6 lg:px-8 lg:pt-10">
        {/* Compact Highlight Callout Strip */}
        <div className="mb-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-bold text-white">
              Hiring across industries or exploring your next career move?
            </p>
            <p className="mt-0.5 text-xs text-slate-300">
              Transparent plans, verified organizations, and instant CV
              intelligence on Works24.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C69749] bg-[#C69749] px-3.5 py-1.5 text-xs font-extrabold text-[#041E42] transition-transform hover:-translate-y-0.5"
            >
              <span>Explore Pricing Plans</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/15"
            >
              <span>Browse Jobs</span>
            </Link>
          </div>
        </div>

        {/* Main 5-Column Responsive Grid */}
        <div className="grid grid-cols-1 gap-6 text-center sm:grid-cols-2 lg:grid-cols-12 lg:gap-6 lg:text-left">
          {/* Brand & Socials */}
          <div className="flex flex-col items-center sm:col-span-2 lg:col-span-4 lg:items-start">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2.5 focus:outline-none lg:justify-start"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-md ring-1 ring-white/20">
                <img
                  src="/images/logo.png"
                  alt="Works24 logo"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Works<span className="text-[#C69749]">24</span>
              </span>
            </Link>

            <p className="mt-2.5 max-w-sm text-center text-xs leading-relaxed text-slate-300 lg:text-left">
              India&apos;s universal hiring and career readiness platform
              connecting verified employers, recruitment agencies, and
              professionals across every industry.
            </p>

            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#C69749]/40 bg-[#C69749]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#E5B869]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Verified Hiring Network</span>
            </div>

            <div
              className="mt-3.5 flex items-center justify-center gap-2 lg:justify-start"
              aria-label="Social media links"
            >
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  title={item.name}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-all duration-200 hover:-translate-y-0.5 ${item.hoverClass}`}
                >
                  {item.icon}
                </a>
              ))}
            </div>
          </div>

          {/* For Job Seekers */}
          <div className="flex flex-col items-center lg:col-span-2 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Job Seekers
            </h3>
            <ul className="mt-2.5 flex flex-col items-center space-y-1.5 text-xs lg:items-start">
              {JOB_SEEKER_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-block text-slate-200 transition-colors hover:text-[#C69749]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Employers */}
          <div className="flex flex-col items-center lg:col-span-2 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Employers
            </h3>
            <ul className="mt-2.5 flex flex-col items-center space-y-1.5 text-xs lg:items-start">
              {EMPLOYER_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-block text-slate-200 transition-colors hover:text-[#C69749]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="flex flex-col items-center lg:col-span-2 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Company &amp; Legal
            </h3>
            <ul className="mt-2.5 flex flex-col items-center space-y-1.5 text-xs lg:items-start">
              {LEGAL_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-block text-slate-200 transition-colors hover:text-[#C69749]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openPreferences}
                  className="inline-block cursor-pointer text-slate-200 transition-colors hover:text-[#C69749]"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & Registered Office */}
          <div className="flex flex-col items-center sm:col-span-2 lg:col-span-2 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Contact Us
            </h3>
            <div className="mt-2.5 flex max-w-xs flex-col items-center space-y-2 text-xs text-slate-200 lg:items-start">
              <a
                href="mailto:support@works24.in"
                className="inline-flex items-center justify-center gap-2 break-all font-semibold transition-colors hover:text-[#C69749] lg:justify-start"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                <span>support@works24.in</span>
              </a>

              <a
                href="tel:+919599041555"
                className="inline-flex items-center justify-center gap-2 font-semibold transition-colors hover:text-[#C69749] lg:justify-start"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                <span>+91 95990 41555</span>
              </a>

              <div className="flex flex-col items-center gap-1 lg:flex-row lg:items-start lg:gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C69749] lg:mt-0.5" />
                <address className="not-italic leading-relaxed text-slate-300">
                  Manaar Tower, B 28, Block B, Sector 132, Noida, Uttar Pradesh
                  - 201304
                </address>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Parent Entity Bar */}
        <div className="mt-7 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-4 text-center text-xs text-slate-300 sm:flex-row sm:text-left">
          <p>&copy; {year} Works24.in. All rights reserved.</p>
          <p>
            Owned &amp; Operated by{" "}
            <a
              href="https://vamcapital.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#C69749] underline-offset-4 hover:underline"
            >
              VAM CAPITAL ADVISORS PVT LTD
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}