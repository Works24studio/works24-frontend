"use client";

import Link from "next/link";
import { ArrowRight, Building2, ShieldCheck } from "lucide-react";

export function PricingCtaBanner() {
  return (
    <section
      aria-labelledby="pricing-cta-heading"
      className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-3xl bg-[#041E42] p-6 text-white shadow-[0_18px_40px_-14px_rgba(4,30,66,0.28)] sm:p-10">
        {/* Subtle Architectural Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749]/60 bg-[#0A2E5C] px-3 py-1 text-xs font-medium text-[#E8D5B5]">
              <Building2 className="h-3.5 w-3.5 text-[#C69749]" />
              <span>High-Volume &amp; Recruitment Agencies</span>
            </span>

            <h2
              id="pricing-cta-heading"
              className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl"
            >
              Hiring across multiple teams or client mandates?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              Get custom job volume, multi-recruiter seats, confidential client masking, and dedicated onboarding support for your organization.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#C69749]" />
                <span>Verified Employer &amp; Agency Network</span>
              </span>
              <span>•</span>
              <span>GST Invoice Ready</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
            <Link
              href="/register/employer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#C69749] px-6 py-2.5 text-sm font-semibold text-[#041E42] shadow-[0_3px_0_0_#9A6F26] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#B28336] hover:text-white"
            >
              <span>Create Hiring Account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/platform/support"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#C69749] hover:bg-white/15"
            >
              Talk to Hiring Desk
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}