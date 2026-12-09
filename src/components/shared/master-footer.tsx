"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

const JOB_LINKS = [
  { label: "All Jobs", href: "/jobs" },
  { label: "Remote Jobs", href: "/jobs?workplace_type=REMOTE" },
  { label: "Full-Time Jobs", href: "/jobs?employment_type=FULL_TIME" },
  { label: "Contract Jobs ", href: "/jobs?employment_type=CONTRACT" },
];

const LEGAL_LINKS = [
  { label: "About Us", href: "/about" },
   { label: "Pricing", href: "/pricing" },
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Use", href: "/terms" },
  { label: "Children Policy", href: "/children-policy" },
];

const SOCIAL_LINKS = [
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
    href: "https://x.com",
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
    href: "https://www.youtube.com",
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

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="relative z-10 w-full border-t border-white/10 bg-[#041E42] pb-[env(safe-area-inset-bottom)] text-white">
      <div className="mx-auto max-w-7xl px-4 pt-11 pb-8 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 gap-9 text-center sm:grid-cols-2 lg:grid-cols-12 lg:gap-8 lg:text-left">
          {/* 1. Brand Logo + Description + Social Icons */}
          <div className="flex flex-col items-center sm:col-span-2 lg:col-span-4 lg:items-start">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2.5 focus:outline-none lg:justify-start"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-white/20">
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

            <p className="mt-3.5 max-w-sm text-center text-xs leading-relaxed text-slate-300 sm:text-sm lg:text-left">
              Find jobs from verified employers and recruitment agencies across India.
            </p>

            <div
              className="mt-4 flex items-center justify-center gap-2.5 lg:justify-start"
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
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition-all duration-200 hover:-translate-y-0.5 ${item.hoverClass}`}
                >
                  {item.icon}
                </a>
              ))}
            </div>
          </div>

          {/* 2. Jobs Column */}
          <div className="flex flex-col items-center lg:col-span-2 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Jobs
            </h3>
            <ul className="mt-3 flex flex-col items-center space-y-2 text-xs sm:text-sm lg:items-start">
              {JOB_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-block py-0.5 text-slate-200 transition-colors hover:text-[#C69749]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Legal Column */}
          <div className="flex flex-col items-center lg:col-span-2 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Legal
            </h3>
            <ul className="mt-3 flex flex-col items-center space-y-2 text-xs sm:text-sm lg:items-start">
              {LEGAL_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-block py-0.5 text-slate-200 transition-colors hover:text-[#C69749]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. Contact Column */}
          <div className="flex flex-col items-center lg:col-span-4 lg:items-start">
            <h3 className="text-xs font-extrabold tracking-wider text-[#C69749] uppercase">
              Contact Us
            </h3>
            <div className="mt-3 flex max-w-xs flex-col items-center space-y-2.5 text-xs text-slate-200 sm:max-w-sm sm:text-sm lg:items-start">
              <a
                href="mailto:support@works24.in"
                className="inline-flex items-center justify-center gap-2 break-all font-semibold transition-colors hover:text-[#C69749] lg:justify-start"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#C69749]" />
                <span>support@works24.in</span>
              </a>

              <a
                href="tel:+919599041555"
                className="inline-flex items-center justify-center gap-2 font-semibold transition-colors hover:text-[#C69749] lg:justify-start"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#C69749]" />
                <span>9599041555</span>
              </a>

              <div className="flex flex-col items-center gap-1.5 lg:flex-row lg:items-start lg:gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#C69749] lg:mt-0.5" />
                <address className="not-italic leading-relaxed text-slate-300">
                  Manaar Tower, B 28, Block B, Sector 132, Noida, Uttar Pradesh
                  - 201304
                </address>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Parent Entity Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-center text-xs text-slate-300 sm:flex-row sm:text-left">
          <p>&copy; {year} Works24. All rights reserved.</p>
          <p>
            Owned by{" "}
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