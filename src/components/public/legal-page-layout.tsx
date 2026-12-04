"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Mail, MapPin, Phone, Printer, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { MasterFooter } from "@/components/shared/master-footer";

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalPageLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  sections: LegalSection[];
}

const LEGAL_NAV_TABS = [
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Children's Policy", href: "/children-policy" },
];

export function LegalPageLayout({
  badge,
  title,
  subtitle,
  effectiveDate,
  sections,
}: LegalPageLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="bg-w24-grid relative flex min-h-dvh w-full flex-col overflow-x-clip text-[#041E42]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,transparent_30%,#F6F7F9_90%)]"
      />

      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pt-5 pb-12 sm:px-6 lg:px-8 lg:pt-10 lg:pb-16">
        {/* Legal Page Switcher Bar */}
        <nav
          aria-label="Legal policies"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/90 bg-white/95 p-2 shadow-2xs backdrop-blur-md sm:flex sm:flex-wrap sm:items-center sm:gap-2"
        >
          {LEGAL_NAV_TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex items-center justify-center rounded-xl px-3 py-2.5 text-center text-xs font-extrabold transition-all duration-200 sm:justify-start sm:px-3.5 sm:py-2 sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-2xs"
                    : "text-slate-700 hover:bg-[#FBF7F0] hover:text-[#041E42]"
                }`}
              >
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Document Header Card */}
        <header className="mt-4 min-w-0 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm sm:mt-5 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#FBF7F0] px-3 py-1 text-[10px] font-extrabold tracking-wider text-[#9A6F26] uppercase sm:text-[11px]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#C69749]" />
                <span className="truncate">{badge}</span>
              </span>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#041E42] break-words sm:text-4xl">
                {title}
              </h1>

              <p className="mt-2.5 max-w-3xl text-xs leading-relaxed text-slate-600 break-words sm:text-base">
                {subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#041E42] transition hover:border-[#041E42] hover:bg-[#041E42] hover:text-white sm:w-auto sm:py-2 print:hidden"
            >
              <Printer className="h-3.5 w-3.5 text-[#C69749]" />
              <span>Print / Save PDF</span>
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2">
            <span className="break-words">
              <strong className="text-[#041E42]">Last Updated:</strong>{" "}
              {effectiveDate}
            </span>
            <span className="break-words">
              <strong className="text-[#041E42]">Platform Entity:</strong> VAM
              Capital Advisors Private Limited (Works24)
            </span>
            <span className="break-words">
              <strong className="text-[#041E42]">Jurisdiction:</strong> Noida,
              Uttar Pradesh, India
            </span>
          </div>
        </header>

        {/* Two-Column Content: Contents + Legal Clauses */}
        <div className="mt-5 grid min-w-0 grid-cols-1 gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-12">
          <aside className="min-w-0 lg:col-span-4 print:hidden">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs lg:sticky lg:top-24 lg:p-5">
              <div className="flex items-center gap-2 text-xs font-extrabold tracking-wider text-[#041E42] uppercase">
                <FileText className="h-4 w-4 shrink-0 text-[#C69749]" />
                <span>Contents</span>
              </div>
              <ol className="mt-3 space-y-1 text-xs">
                {sections.map((sec, idx) => (
                  <li key={sec.id}>
                    <a
                      href={`#${sec.id}`}
                      className="flex items-start gap-2 rounded-xl px-2.5 py-2 font-semibold text-slate-600 transition hover:bg-[#FBF7F0] hover:text-[#041E42] sm:py-1.5"
                    >
                      <span className="shrink-0 font-extrabold text-[#C69749]">
                        {idx + 1}.
                      </span>
                      <span className="min-w-0 break-words">{sec.heading}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          <article className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-8">
            {sections.map((sec, idx) => (
              <section
                key={sec.id}
                id={sec.id}
                className="min-w-0 scroll-mt-24 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-7"
              >
                <h2 className="text-base font-extrabold text-[#041E42] break-words sm:text-lg">
                  <span className="mr-2 text-[#C69749]">{idx + 1}.</span>
                  {sec.heading}
                </h2>

                <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-700 break-words sm:text-sm">
                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="mt-3.5 space-y-2 border-l-2 border-[#C69749]/60 pl-3.5 text-xs leading-relaxed text-slate-700 break-words sm:pl-4 sm:text-sm">
                    {sec.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* Grievance & Legal Contact Card */}
            <section className="min-w-0 rounded-3xl border border-[#E8D5B5] bg-[#FBF7F0] p-4 sm:p-7">
              <h2 className="text-base font-extrabold text-[#041E42] sm:text-lg">
                Grievance &amp; Legal Contact
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 break-words sm:text-sm">
                For questions, regulatory notices, data requests, or policy
                clarifications regarding Works24, please contact VAM Capital
                Advisors Private Limited:
              </p>
              <div className="mt-4 space-y-2.5 text-xs font-semibold text-[#041E42] sm:text-sm">
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#C69749]" />
                  <a
                    href="mailto:support@works24.in"
                    className="break-all underline-offset-4 hover:underline"
                  >
                    support@works24.in
                  </a>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#C69749]" />
                  <a
                    href="tel:+919599041555"
                    className="underline-offset-4 hover:underline"
                  >
                    +91 9599041555
                  </a>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C69749]" />
                  <span className="min-w-0 break-words">
                    Manaar Tower, B 28, Block B, Sector 132, Noida, Uttar
                    Pradesh - 201304, India
                  </span>
                </p>
              </div>
            </section>
          </article>
        </div>
      </main>

      <MasterFooter />
    </div>
  );
}