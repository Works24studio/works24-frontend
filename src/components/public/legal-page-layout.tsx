"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, FileText, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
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
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "GST Policy", href: "/gst-policy" },
] as const;

export function LegalPageLayout({
  badge,
  title,
  subtitle,
  effectiveDate,
  sections,
}: LegalPageLayoutProps) {
  const pathname = usePathname();
  const [activeSectionId, setActiveSectionId] = useState<string>(
    sections[0]?.id ?? ""
  );
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  useEffect(() => {
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSectionId(entry.target.id);
          }
        }
      },
      { rootMargin: "-18% 0px -70% 0px", threshold: 0 }
    );

    for (const sec of sections) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sections]);

  return (
    <div className="bg-w24-grid relative flex min-h-dvh w-full flex-col overflow-x-clip text-[#041E42]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,transparent_30%,#F6F7F9_90%)]"
      />

      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1280px] min-w-0 flex-1 px-4 pt-4 pb-14 sm:px-6 lg:px-8 lg:pt-8 lg:pb-20">
        {/* Policy Switcher */}
        <nav
          aria-label="Legal policies"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_2px_0_0_rgba(4,30,66,0.04)] sm:inline-flex sm:flex-wrap sm:items-center sm:gap-1.5"
        >
          {LEGAL_NAV_TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex items-center justify-center rounded-xl px-3.5 py-2.5 text-center text-xs font-semibold transition-[color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:py-2 sm:text-sm ${
                  active
                    ? "bg-[#041E42] text-white shadow-[0_2px_0_0_#021126]"
                    : "text-slate-600 hover:bg-[#FBF7F0] hover:text-[#041E42]"
                }`}
              >
                <span className="truncate">{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Document Header */}
        <header className="mt-4 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.05)] sm:mt-5 sm:rounded-3xl sm:p-8">
          <div className="min-w-0">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#C69749]/60 bg-[#FBF7F0] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#9A6F26] uppercase">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#B28336]" />
              <span className="truncate">{badge}</span>
            </span>

            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#041E42] break-words sm:text-4xl">
              {title}
            </h1>

            <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600 break-words sm:text-base">
              {subtitle}
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3 sm:gap-4">
            <div className="rounded-xl bg-[#F6F7F9] px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Last Updated
              </dt>
              <dd className="mt-0.5 font-semibold text-[#041E42]">
                {effectiveDate}
              </dd>
            </div>

            <div className="rounded-xl bg-[#F6F7F9] px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Platform Entity
              </dt>
              <dd className="mt-0.5 font-semibold text-[#041E42] break-words">
                VAM Capital Advisors Pvt. Ltd. (Works24)
              </dd>
            </div>

            <div className="rounded-xl bg-[#F6F7F9] px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-slate-500">
                Jurisdiction
              </dt>
              <dd className="mt-0.5 font-semibold text-[#041E42]">
                Noida, Uttar Pradesh, India
              </dd>
            </div>
          </dl>
        </header>

        {/* Mobile Collapsible Table of Contents */}
        {sections.length > 0 && (
          <div className="mt-4 lg:hidden">
            <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <button
                type="button"
                onClick={() => setMobileTocOpen((prev) => !prev)}
                aria-expanded={mobileTocOpen}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left text-xs font-semibold tracking-wider text-[#041E42] uppercase"
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-[#B28336]" />
                  <span>Jump to Section ({sections.length})</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                    mobileTocOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {mobileTocOpen && (
                <ol className="space-y-1 border-t border-slate-100 px-3 py-2.5 text-xs">
                  {sections.map((sec, idx) => {
                    const isActive = activeSectionId === sec.id;
                    return (
                      <li key={sec.id}>
                        <a
                          href={`#${sec.id}`}
                          onClick={() => {
                            setActiveSectionId(sec.id);
                            setMobileTocOpen(false);
                          }}
                          className={`flex items-start gap-2 rounded-xl px-2.5 py-2 font-medium transition-colors ${
                            isActive
                              ? "bg-[#FBF7F0] font-semibold text-[#9A6F26]"
                              : "text-slate-600 hover:bg-[#F6F7F9] hover:text-[#041E42]"
                          }`}
                        >
                          <span className="shrink-0 font-semibold text-[#B28336]">
                            {idx + 1}.
                          </span>
                          <span className="min-w-0 break-words">
                            {sec.heading}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </div>
        )}

        {/* Adaptive Two-Column Body: Sticky Contents + Clauses */}
        <div className="mt-5 grid min-w-0 grid-cols-1 gap-6 lg:mt-6 lg:grid-cols-12 lg:items-start">
          <aside className="hidden min-w-0 lg:sticky lg:top-24 lg:col-span-4 lg:block">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_3px_0_0_rgba(4,30,66,0.04)]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#041E42] uppercase">
                  <FileText className="h-4 w-4 shrink-0 text-[#B28336]" />
                  <span>Contents</span>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  {sections.length} sections
                </span>
              </div>

              <ol className="mt-3 max-h-[calc(100dvh-14rem)] space-y-1 overflow-y-auto pr-1 text-xs">
                {sections.map((sec, idx) => {
                  const isActive = activeSectionId === sec.id;
                  return (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        onClick={() => setActiveSectionId(sec.id)}
                        className={`flex items-start gap-2.5 rounded-xl px-3 py-2 transition-[color,background-color] duration-150 ${
                          isActive
                            ? "bg-[#041E42] font-semibold text-white"
                            : "font-medium text-slate-600 hover:bg-[#FBF7F0] hover:text-[#041E42]"
                        }`}
                      >
                        <span
                          className={`shrink-0 font-semibold tabular-nums ${
                            isActive ? "text-[#C69749]" : "text-[#B28336]"
                          }`}
                        >
                          {idx + 1}.
                        </span>
                        <span className="min-w-0 leading-snug break-words">
                          {sec.heading}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>

          <article className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-8">
            {sections.map((sec, idx) => (
              <section
                key={sec.id}
                id={sec.id}
                className="min-w-0 scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_0_0_rgba(4,30,66,0.03)] sm:rounded-3xl sm:p-7"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-lg bg-[#FBF7F0] px-1.5 text-xs font-semibold text-[#9A6F26] tabular-nums">
                    {idx + 1}
                  </span>
                  <h2 className="text-base font-semibold tracking-tight text-[#041E42] break-words sm:text-lg">
                    {sec.heading}
                  </h2>
                </div>

                <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-slate-700 break-words sm:text-[15px]">
                  {sec.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="mt-4 space-y-2 border-l-2 border-[#C69749]/70 pl-4 text-sm leading-relaxed text-slate-700 break-words sm:text-[15px]">
                    {sec.bullets.map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}

            {/* Grievance & Legal Contact */}
            <section className="min-w-0 rounded-2xl border border-[#C69749]/60 bg-[#FBF7F0] p-5 sm:rounded-3xl sm:p-7">
              <h2 className="text-base font-semibold text-[#041E42] sm:text-lg">
                Grievance &amp; Legal Contact
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 break-words">
                For policy questions, regulatory notices, or data requests
                regarding Works24, contact VAM Capital Advisors Private Limited:
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 text-sm font-medium text-[#041E42] sm:grid-cols-2">
                <a
                  href="mailto:support@works24.in"
                  className="flex items-center gap-2.5 rounded-xl border border-[#C69749]/40 bg-white px-3.5 py-2.5 transition-colors hover:border-[#C69749]"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#B28336]" />
                  <span className="truncate">support@works24.in</span>
                </a>

                <a
                  href="tel:+919599041555"
                  className="flex items-center gap-2.5 rounded-xl border border-[#C69749]/40 bg-white px-3.5 py-2.5 transition-colors hover:border-[#C69749]"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#B28336]" />
                  <span>+91 9599041555</span>
                </a>

                <div className="flex items-start gap-2.5 rounded-xl border border-[#C69749]/40 bg-white px-3.5 py-2.5 sm:col-span-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B28336]" />
                  <span className="min-w-0 break-words">
                    Manaar Tower, B 28, Block B, Sector 132, Noida, Uttar
                    Pradesh - 201304, India
                  </span>
                </div>
              </div>
            </section>
          </article>
        </div>
      </main>

      <MasterFooter />
    </div>
  );
}