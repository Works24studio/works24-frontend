"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles, X } from "lucide-react";
import { useAuthStore } from "@/store/auth-store";

export type BillingCycle = "MONTHLY" | "ANNUAL";

export type PlanTierId = "free" | "starter" | "growth" | "pro";

export interface PlanFeatureItem {
  label: string;
  included: boolean;
}

export interface PricingTier {
  id: PlanTierId;
  name: string;
  eyebrow: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  monthlySubtitle: string;
  annualSubtitle: string;
  monthlyPosts: number;
  annualPosts: number;
  ctaLabel: string;
  popular?: boolean;
  ctaVariant: "outline" | "gold" | "navy";
  features: PlanFeatureItem[];
}

const ALL_PLAN_FEATURES: Record<
  PlanTierId,
  Array<{ label: string; included: boolean }>
> = {
  free: [
    { label: "1 job posting per month", included: true },
    { label: "3-day validity per job", included: true },
    { label: "Up to 25 incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: false },
    { label: "Candidate shortlisting", included: false },
    { label: "Application management", included: false },
    { label: "Full 100-Point AI Match Score", included: false },
    { label: "100 Direct WhatsApp & Call unlocks", included: false },
    { label: "Priority search placement", included: false },
    { label: "Instant candidate alerts", included: false },
    { label: "300 CV Database contact unlocks", included: false },
    { label: "AI Auto-Invite top 50 candidates/job", included: false },
    { label: "Verified Employer badge", included: false },
    { label: "Up to 3 HR logins & CSV export", included: false },
  ],
  starter: [
    { label: "5 job postings per month", included: true },
    { label: "7-day validity per job", included: true },
    { label: "Unlimited incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: true },
    { label: "Candidate shortlisting", included: true },
    { label: "Application management", included: true },
    { label: "Full 100-Point AI Match Score", included: false },
    { label: "100 Direct WhatsApp & Call unlocks", included: false },
    { label: "Priority search placement", included: false },
    { label: "Instant candidate alerts", included: false },
    { label: "300 CV Database contact unlocks", included: false },
    { label: "AI Auto-Invite top 50 candidates/job", included: false },
    { label: "Verified Employer badge", included: false },
    { label: "Up to 3 HR logins & CSV export", included: false },
  ],
  growth: [
    { label: "15 job postings per month", included: true },
    { label: "15-day validity per job", included: true },
    { label: "Unlimited incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: true },
    { label: "Candidate shortlisting", included: true },
    { label: "Application management", included: true },
    { label: "Full 100-Point AI Match Score", included: true },
    { label: "100 Direct WhatsApp & Call unlocks", included: true },
    { label: "Priority search placement", included: true },
    { label: "Instant candidate alerts", included: true },
    { label: "300 CV Database contact unlocks", included: false },
    { label: "AI Auto-Invite top 50 candidates/job", included: false },
    { label: "Verified Employer badge", included: false },
    { label: "Up to 3 HR logins & CSV export", included: false },
  ],
  pro: [
    { label: "40 job postings per month", included: true },
    { label: "30-day validity per job", included: true },
    { label: "Unlimited incoming applications", included: true },
    { label: "Employer dashboard access", included: true },
    { label: "Company profile", included: true },
    { label: "Email notifications", included: true },
    { label: "No long-term commitment", included: true },
    { label: "Basic AI candidate matching", included: true },
    { label: "Candidate shortlisting", included: true },
    { label: "Application management", included: true },
    { label: "Full 100-Point AI Match Score", included: true },
    { label: "100 Direct WhatsApp & Call unlocks", included: true },
    { label: "Priority search placement", included: true },
    { label: "Instant candidate alerts", included: true },
    { label: "300 CV Database contact unlocks", included: true },
    { label: "AI Auto-Invite top 50 candidates/job", included: true },
    { label: "Verified Employer badge", included: true },
    { label: "Up to 3 HR logins & CSV export", included: true },
  ],
};

const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 0,
    annualMonthlyPriceInr: 0,
    monthlySubtitle: "Free forever • 1 job",
    annualSubtitle: "Free forever • 1 job",
    monthlyPosts: 1,
    annualPosts: 1,
    ctaLabel: "Start Free",
    ctaVariant: "outline",
    features: ALL_PLAN_FEATURES.free,
  },
  {
    id: "starter",
    name: "Starter",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 499,
    annualMonthlyPriceInr: 374,
    monthlySubtitle: "₹99.80 effective cost per job",
    annualSubtitle: "₹74.80 effective cost per job",
    monthlyPosts: 5,
    annualPosts: 5,
    ctaLabel: "Select Starter",
    ctaVariant: "outline",
    features: ALL_PLAN_FEATURES.starter,
  },
  {
    id: "growth",
    name: "Growth",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 1299,
    annualMonthlyPriceInr: 974,
    monthlySubtitle: "₹86.60 effective cost per job",
    annualSubtitle: "₹64.93 effective cost per job",
    monthlyPosts: 15,
    annualPosts: 15,
    ctaLabel: "Select Growth",
    popular: true,
    ctaVariant: "gold",
    features: ALL_PLAN_FEATURES.growth,
  },
  {
    id: "pro",
    name: "Pro",
    eyebrow: "WORKS24 EMPLOYER PLAN",
    monthlyPriceInr: 2999,
    annualMonthlyPriceInr: 2249,
    monthlySubtitle: "₹74.98 effective cost per job",
    annualSubtitle: "₹56.23 effective cost per job",
    monthlyPosts: 40,
    annualPosts: 40,
    ctaLabel: "Select Pro",
    ctaVariant: "navy",
    features: ALL_PLAN_FEATURES.pro,
  },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function PricingPlansSection() {
  const router = useRouter();
  const { platformUser } = useAuthStore();

  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY");
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const lowestPaidCost = useMemo(() => {
    const paidRates = PRICING_TIERS.filter((t) => t.monthlyPriceInr > 0).map(
      (tier) => {
        const price =
          billingCycle === "ANNUAL"
            ? tier.annualMonthlyPriceInr
            : tier.monthlyPriceInr;
        const posts =
          billingCycle === "ANNUAL" ? tier.annualPosts : tier.monthlyPosts;
        return posts > 0 ? price / posts : price;
      }
    );
    return Math.min(...paidRates).toFixed(2);
  }, [billingCycle]);

  const handleSelectPlan = (tier: PricingTier) => {
    setSelectedPlanId(tier.id);
    const hasEmployer = Boolean(platformUser?.companies?.length);
    const query = `?plan=${tier.id}&billing=${billingCycle.toLowerCase()}`;

    if (platformUser && hasEmployer) {
      router.push(`/employer/jobs/new${query}`);
      return;
    }

    router.push(`/register/employer${query}`);
  };

  return (
    <section
      id="plans"
      aria-labelledby="pricing-hero-heading"
      className="mx-auto w-full max-w-[1380px] px-4 pt-6 pb-14 sm:px-6 sm:pt-10 sm:pb-16 lg:px-8"
    >
      {/* Hero Title & Subtitle */}
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C69749]/70 bg-[#FBF7F0] px-3.5 py-1 text-xs font-semibold tracking-wider text-[#9A6F26] uppercase">
          <span>Works24 Employer Plans</span>
        </span>

        <h1
          id="pricing-hero-heading"
          className="mt-3 text-3xl font-semibold tracking-tight text-[#041E42] sm:text-5xl"
        >
          Simple Hiring Plans
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Start free with 1 job post or scale with paid plans from{" "}
          <span className="font-semibold text-[#9A6F26] tabular-nums">
            ₹{lowestPaidCost}
          </span>{" "}
          effective cost per job.
        </p>

        {/* Monthly / Annual Toggle Switch */}
        <div className="mt-6 inline-flex items-center rounded-full border border-slate-200/90 bg-[#F6F7F9] p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            aria-pressed={billingCycle === "MONTHLY"}
            className={`cursor-pointer rounded-full px-5 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-sm ${
              billingCycle === "MONTHLY"
                ? "bg-[#041E42] text-white shadow-xs"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            Monthly
          </button>

          <button
            type="button"
            onClick={() => setBillingCycle("ANNUAL")}
            aria-pressed={billingCycle === "ANNUAL"}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-5 sm:text-sm ${
              billingCycle === "ANNUAL"
                ? "bg-[#041E42] text-white shadow-xs"
                : "text-slate-600 hover:text-[#041E42]"
            }`}
          >
            <span>Annual</span>
            <span className="rounded-full border border-[#C69749]/70 bg-[#FBF7F0] px-2 py-0.5 text-[11px] font-semibold text-[#9A6F26]">
              Save 25%
            </span>
          </button>
        </div>
      </div>

      {/* 4-Column Pricing Cards Grid */}
      <div className="mt-10 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {PRICING_TIERS.map((tier) => {
          const isPopular = Boolean(tier.popular);
          const isSelected = selectedPlanId === tier.id;
          const displayPrice =
            billingCycle === "ANNUAL"
              ? tier.annualMonthlyPriceInr
              : tier.monthlyPriceInr;
          const subtitleText =
            billingCycle === "ANNUAL"
              ? tier.annualSubtitle
              : tier.monthlySubtitle;

          return (
            <article
              key={tier.id}
              className={`relative flex h-full flex-col justify-between rounded-3xl bg-white p-5 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 sm:p-6 ${
                isPopular
                  ? "border-2 border-[#C69749] shadow-[0_14px_34px_-12px_rgba(4,30,66,0.16)]"
                  : "border border-slate-200/90 shadow-[0_6px_24px_-12px_rgba(4,30,66,0.08)] hover:border-[#C69749]"
              } ${isSelected ? "ring-2 ring-[#041E42]/20" : ""}`}
            >
              {isPopular && (
                <div className="absolute -top-3.5 right-5 inline-flex items-center gap-1 rounded-full bg-[#041E42] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#C69749] uppercase shadow-xs">
                  <Sparkles className="h-3 w-3" />
                  <span>Popular</span>
                </div>
              )}

              <div>
                <p
                  className={`text-[11px] font-semibold tracking-wider uppercase ${
                    isPopular ? "text-[#9A6F26]" : "text-slate-500"
                  }`}
                >
                  {tier.eyebrow}
                </p>

                <h2 className="mt-1.5 text-2xl font-semibold text-[#041E42]">
                  {tier.name}
                </h2>

                <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-4xl font-semibold tracking-tight text-[#041E42]">
                    {formatInr(displayPrice)}
                  </span>
                  <span className="text-sm font-medium text-slate-500">
                    / month
                  </span>
                </div>

                <div className="mt-2.5">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tabular-nums ${
                      isPopular
                        ? "border border-[#C69749] bg-[#FBF7F0] text-[#9A6F26]"
                        : "border border-slate-200 bg-[#F6F7F9] text-[#041E42]"
                    }`}
                  >
                    {subtitleText}
                  </span>
                </div>

                <hr className="my-4 border-slate-100" />

                {/* Green Check for Included, Red X for Not Included */}
                <ul className="space-y-2.5 text-xs sm:text-[13px]">
                  {tier.features.map((feat) => (
                    <li
                      key={`${tier.id}-${feat.label}`}
                      className="flex items-start gap-2.5 leading-snug"
                    >
                      {feat.included ? (
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                          <Check className="h-2.5 w-2.5 stroke-[2.75]" />
                        </span>
                      ) : (
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                          <X className="h-2.5 w-2.5 stroke-[2.75]" />
                        </span>
                      )}
                      <span
                        className={
                          feat.included
                            ? "font-medium text-slate-700"
                            : "text-slate-400"
                        }
                      >
                        {feat.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                <button
                  type="button"
                  onClick={() => handleSelectPlan(tier)}
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] ${
                    tier.ctaVariant === "gold"
                      ? "bg-[#C69749] text-[#041E42] shadow-[0_3px_0_0_#9A6F26] hover:-translate-y-0.5 hover:bg-[#B28336] hover:text-white"
                      : tier.ctaVariant === "navy"
                        ? "bg-[#041E42] text-white shadow-[0_3px_0_0_#021126] hover:-translate-y-0.5 hover:bg-[#0A2E5C]"
                        : "border border-[#C69749] bg-white text-[#041E42] hover:-translate-y-0.5 hover:bg-[#FBF7F0] hover:text-[#9A6F26]"
                  }`}
                >
                  {tier.ctaLabel}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}